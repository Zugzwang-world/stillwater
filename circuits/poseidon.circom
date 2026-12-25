pragma circom 2.2.0;
include "poseidon_constants.circom";

template Pow5() {
    signal input in;
    signal output out;
    signal two <== in * in;
    signal four <== two * two;
    out <== four * in;
}

// The Poseidon hash with its published rounds: 4 full, then the partial ones, then 4 full.
template Poseidon(inputs) {
    signal input in[inputs];
    signal output out;

    var t = inputs + 1;
    var partial = POSEIDON_PARTIAL_ROUNDS(t);
    var rounds = 8 + partial;
    var C[t * rounds];
    var M[t][t];
    if (t == 3) { C = POSEIDON_C3(); M = POSEIDON_M3(); }
    if (t == 4) { C = POSEIDON_C4(); M = POSEIDON_M4(); }
    if (t == 5) { C = POSEIDON_C5(); M = POSEIDON_M5(); }

    signal state[rounds + 1][t];
    component box[rounds][t];
    state[0][0] <== 0;
    for (var i = 0; i < inputs; i++) state[0][i + 1] <== in[i];

    for (var r = 0; r < rounds; r++) {
        var full = r < 4 || r >= 4 + partial;
        var after[t];
        for (var i = 0; i < t; i++) {
            if (full || i == 0) {
                box[r][i] = Pow5();
                box[r][i].in <== state[r][i] + C[r * t + i];
                after[i] = box[r][i].out;
            } else {
                after[i] = state[r][i] + C[r * t + i];
            }
        }
        for (var i = 0; i < t; i++) {
            var sum = 0;
            for (var j = 0; j < t; j++) sum += M[i][j] * after[j];
            state[r + 1][i] <== sum;
        }
    }
    out <== state[rounds][0];
}
