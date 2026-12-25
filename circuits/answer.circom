pragma circom 2.2.0;
include "circomlib/circuits/bitify.circom";
include "circomlib/circuits/comparators.circom";
include "poseidon.circom";

// Climbs a tree of hashes from a leaf to its root.
template Climb(depth) {
    signal input leaf;
    signal input siblings[depth];
    signal input position; // the leaf's place in the tree, as a number
    signal output root;

    component bits = Num2Bits(depth);
    bits.in <== position;
    component hash[depth];
    signal node[depth + 1];
    signal swap[depth];
    node[0] <== leaf;
    for (var i = 0; i < depth; i++) {
        swap[i] <== bits.out[i] * (siblings[i] - node[i]);
        hash[i] = Poseidon(2);
        hash[i].in[0] <== node[i] + swap[i];
        hash[i].in[1] <== siblings[i] - swap[i];
        node[i + 1] <== hash[i].out;
    }
    root <== node[depth];
}

// Splits one number into equal parts of `size` bits, lowest part first.
template Unpack(parts, size) {
    signal input in;
    signal output out[parts];
    component bits = Num2Bits(parts * size);
    bits.in <== in;
    for (var p = 0; p < parts; p++) {
        var sum = 0;
        for (var b = 0; b < size; b++) sum += bits.out[p * size + b] * (1 << b);
        out[p] <== sum;
    }
}

// One answer from a vault to one shop.
//
// It proves all of this at once, and shows only the five public numbers:
//   1. The facts and the rules are the ones sealed in an entry on the shared list. It does not say which entry.
//   2. The owner's rules page for THIS shop allows a proof about every fact the shop asks for.
//   3. The shop asks exactly the question the owner allowed. Asking again with other limits gets nothing,
//      so this shop cannot close in on a number with many small questions.
//   4. Every fact asked for lies inside the shop's range, ends included.
//   5. The one-time tag belongs to this owner and this order, so the answer cannot be used again.
template Answer(FACTS, ASKS, PAGES_DEPTH, LIST_DEPTH) {
    // Public
    signal input list;     // root of the shared list
    signal input shop;     // the shop's address
    signal input question; // ASKS times (fact number: 4 bits, low: 20 bits, high: 20 bits), packed
    signal input order;    // the order this answer is for
    signal output tag;     // one-time tag

    // Private: the vault
    signal input secret;
    signal input facts;    // FACTS values of 20 bits, packed. 0 means "not filled in"
    signal input switches; // FACTS switches of 2 bits, packed: 0 never, 1 prove, 2 share
    signal input lows;     // FACTS values of 20 bits, packed: the question allowed for each fact
    signal input highs;
    signal input page;     // where this shop's rules page is
    signal input pageSiblings[PAGES_DEPTH];
    signal input entry;    // where the vault's entry is on the shared list
    signal input entrySiblings[LIST_DEPTH];

    // 1. From this shop's rules page up to the shared list. Facts and rules are sealed separately,
    //    so an issuer can vouch for the facts and the owner can still change her rules alone.
    component pageHash = Poseidon(4);
    pageHash.in[0] <== shop;
    pageHash.in[1] <== switches;
    pageHash.in[2] <== lows;
    pageHash.in[3] <== highs;
    component rules = Climb(PAGES_DEPTH);
    rules.leaf <== pageHash.out;
    rules.position <== page;
    rules.siblings <== pageSiblings;

    component factsSeal = Poseidon(3);
    factsSeal.in[0] <== 1;
    factsSeal.in[1] <== secret;
    factsSeal.in[2] <== facts;
    component rulesSeal = Poseidon(3);
    rulesSeal.in[0] <== 2;
    rulesSeal.in[1] <== secret;
    rulesSeal.in[2] <== rules.root;
    component entryHash = Poseidon(2);
    entryHash.in[0] <== factsSeal.out;
    entryHash.in[1] <== rulesSeal.out;
    component members = Climb(LIST_DEPTH);
    members.leaf <== entryHash.out;
    members.position <== entry;
    members.siblings <== entrySiblings;
    members.root === list;

    component factValues = Unpack(FACTS, 20);
    factValues.in <== facts;
    component switchBits = Num2Bits(FACTS * 2);
    switchBits.in <== switches;
    component ruleLows = Unpack(FACTS, 20);
    ruleLows.in <== lows;
    component ruleHighs = Unpack(FACTS, 20);
    ruleHighs.in <== highs;

    component asks = Num2Bits(ASKS * 44);
    asks.in <== question;

    signal number[ASKS];
    signal low[ASKS];
    signal high[ASKS];
    signal used[ASKS];
    component none[ASKS];
    component is[ASKS][FACTS];
    signal value[ASKS][FACTS + 1];
    signal proves[ASKS][FACTS + 1];
    signal shares[ASKS][FACTS + 1];
    signal ruleLow[ASKS][FACTS + 1];
    signal ruleHigh[ASKS][FACTS + 1];
    component empty[ASKS];
    component aboveLow[ASKS];
    component belowHigh[ASKS];

    for (var a = 0; a < ASKS; a++) {
        var n = 0; var l = 0; var h = 0;
        for (var b = 0; b < 4; b++) n += asks.out[a * 44 + b] * (1 << b);
        for (var b = 0; b < 20; b++) l += asks.out[a * 44 + 4 + b] * (1 << b);
        for (var b = 0; b < 20; b++) h += asks.out[a * 44 + 24 + b] * (1 << b);
        number[a] <== n;
        low[a] <== l;
        high[a] <== h;
        none[a] = IsZero();
        none[a].in <== number[a];
        used[a] <== 1 - none[a].out;

        // Pick the fact, its switch and its allowed question. Fact numbers start at 1.
        value[a][0] <== 0;
        proves[a][0] <== 0;
        shares[a][0] <== 0;
        ruleLow[a][0] <== 0;
        ruleHigh[a][0] <== 0;
        for (var f = 0; f < FACTS; f++) {
            is[a][f] = IsEqual();
            is[a][f].in[0] <== number[a];
            is[a][f].in[1] <== f + 1;
            value[a][f + 1] <== value[a][f] + is[a][f].out * factValues.out[f];
            proves[a][f + 1] <== proves[a][f] + is[a][f].out * switchBits.out[2 * f];
            shares[a][f + 1] <== shares[a][f] + is[a][f].out * switchBits.out[2 * f + 1];
            ruleLow[a][f + 1] <== ruleLow[a][f] + is[a][f].out * ruleLows.out[f];
            ruleHigh[a][f + 1] <== ruleHigh[a][f] + is[a][f].out * ruleHighs.out[f];
        }

        // 2. Exactly one of "prove" and "share" is on. With "never", or no rule, this fails.
        used[a] * (proves[a][FACTS] + shares[a][FACTS] - 1) === 0;

        // A fact that was never filled in proves nothing.
        empty[a] = IsZero();
        empty[a].in <== value[a][FACTS];
        used[a] * empty[a].out === 0;

        // 3. On "prove", the shop's limits are the ones in the rule, to the millimetre.
        proves[a][FACTS] * (low[a] - ruleLow[a][FACTS]) === 0;
        proves[a][FACTS] * (high[a] - ruleHigh[a][FACTS]) === 0;

        // 4. low <= value <= high.
        aboveLow[a] = LessEqThan(20);
        aboveLow[a].in[0] <== low[a];
        aboveLow[a].in[1] <== value[a][FACTS];
        used[a] * (1 - aboveLow[a].out) === 0;
        belowHigh[a] = LessEqThan(20);
        belowHigh[a].in[0] <== value[a][FACTS];
        belowHigh[a].in[1] <== high[a];
        used[a] * (1 - belowHigh[a].out) === 0;
    }

    // 5. The tag.
    component tagHash = Poseidon(2);
    tagHash.in[0] <== secret;
    tagHash.in[1] <== order;
    tag <== tagHash.out;
}

component main {public [list, shop, question, order]} = Answer(12, 4, 5, 10);
