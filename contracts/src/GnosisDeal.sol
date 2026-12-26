// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";
import {ICourt, IEvidence, IWrapped} from "../interfaces/IArbitration.sol";
import {SharedList} from "./SharedList.sol";
import {Groth16Verifier} from "./Verifier.sol";

/// The same deal as in Deal.sol, for Kleros' AI court on Gnosis. It holds the payment in xDAI until
/// the buyer is content, the shop's own record settles it, or the court rules.
///
/// The shop has something to lose: with the parcel it locks a deposit as large as the court's fee.
/// A buyer who is right gets her money back and the deposit, so being right costs her nothing. A shop
/// that is right gets the payment and its deposit back.
///
/// Only the contract that opened a case may appeal it, and this one never does. So the jury's
/// answer is final once the votes are open.
contract GnosisDeal is IEvidence {
    using Strings for uint256;
    using Strings for address;

    enum State {
        None,
        Paid,
        Packed,
        InCourt,
        Settled
    }

    /// "Is this fact between low and high?" The vault answers with a proof, never with the number.
    struct Ask {
        uint8 fact; // the fact's number in the vault, from 1; 0 leaves the line empty
        uint32 low;
        uint32 high;
    }

    /// What a shop posts for one item.
    struct Offer {
        uint96 price; // xDAI, 18 decimals
        string title; // "Linen shirt, size M"
        string caseFile; // /ipfs/...: the promise, the chart and the jurors' question, fixed before any order
        Ask[4] asks; // what it asks the buyer's vault
        SharedList list; // whose word it takes for the facts
    }

    /// The same, as kept here. Never edited after posting.
    struct Terms {
        address shop;
        uint96 price;
        string title;
        string caseFile;
        uint256 asks; // packed; 0 if the shop asks nothing
        SharedList list;
    }

    struct Proof {
        uint256 root; // the list the vault proved against
        uint256[4] a;
        uint256[8] b;
        uint256[4] c;
    }

    struct Order {
        address buyer;
        State state;
        uint64 deadline; // for packing first, then for a complaint
        uint96 amount; // what the buyer paid
        uint96 deposit; // what the shop locked when it packed
        uint256 termsId;
        uint256 proven; // the asks the buyer's vault answered yes to, packed; 0 if none
        uint256 disputeId; // the case number at Kleros
    }

    // The answers jurors choose from. The case file lists them in this order. 0 is on every ballot,
    // and it is also a tie, or a jury that did not vote.
    uint256 public constant REFUSED = 0;
    uint256 public constant SHOP_KEPT_PROMISE = 1;
    uint256 public constant SHOP_BROKE_PROMISE = 2;

    uint8 private constant VOTES_OPEN = 3; // the period after the vote
    uint256 private constant ONE_ASK = (1 << 44) - 1;
    IWrapped private constant WXDAI = IWrapped(0xe91D153E0b41518A2Ce8Dd3D7944Fa863463a97d);

    ICourt public immutable court;
    Groth16Verifier public immutable verifier;
    uint64 public immutable packWithin; // seconds the shop has to pack
    uint64 public immutable complainWithin; // seconds the buyer has after that
    bytes public courtData; // court and number of jurors

    Terms[] private _terms;
    Order[] private _orders;
    mapping(uint256 tag => bool) public tagUsed;
    mapping(uint256 disputeId => uint256 orderId) public externalIDtoLocalID; // the name Kleros' own page looks for

    event TermsPosted(uint256 indexed termsId, address indexed shop, string title);
    event OrderPaid(uint256 indexed orderId, uint256 indexed termsId, address indexed buyer, uint256 amount);
    event ItemPacked(uint256 indexed orderId, uint256 packedTermsId, uint256 deposit);
    event CaseOpened(uint256 indexed orderId, uint256 indexed disputeId, address openedBy, uint256 fee);
    event Settled(uint256 indexed orderId, uint256 toBuyer, uint256 toShop, string reason);

    error NotAllowed();
    error WrongState();
    error WrongPayment(uint256 needed);
    error TooEarly();
    error TooLate();
    error BadAsk();
    error ProofNeeded();
    error AnswerAlreadyUsed();
    error OldProof();
    error ProofRefused();
    error NoRulingYet();

    constructor(ICourt court_, Groth16Verifier verifier_, uint256 courtId, uint256 jurors, uint64 packWithin_, uint64 complainWithin_) {
        court = court_;
        verifier = verifier_;
        courtData = abi.encode(courtId, jurors);
        packWithin = packWithin_;
        complainWithin = complainWithin_;
        _terms.push(); // so that offers and orders are counted from 1, as people do
        _orders.push();
    }

    // ---------------------------------------------------------------- the order

    /// The shop fixes its promise and its questions here, before any buyer's assistant hears of it.
    function postTerms(Offer calldata offer) external returns (uint256 termsId) {
        uint256 packed;
        for (uint256 i = 0; i < 4; i++) {
            Ask calldata q = offer.asks[i];
            if (q.fact == 0) continue;
            // A range one value wide would put that value on chain for everybody.
            if (q.fact > 12 || q.low >= q.high || q.high >= 1 << 20) revert BadAsk();
            packed |= (uint256(q.fact) | uint256(q.low) << 4 | uint256(q.high) << 24) << (44 * i);
        }
        termsId = _terms.length;
        _terms.push(Terms(msg.sender, offer.price, offer.title, offer.caseFile, packed, offer.list));
        emit TermsPosted(termsId, msg.sender, offer.title);
        emit MetaEvidence(termsId, offer.caseFile);
    }

    /// Pays for an order whose shop asks nothing.
    function pay(uint256 termsId) external payable returns (uint256 orderId) {
        if (_terms[termsId].asks != 0) revert ProofNeeded();
        return _pay(termsId, 0);
    }

    /// Pays for an order and answers the shop's questions, both or neither.
    /// `keep` has one bit per question: the buyer chooses which measurements count for her.
    function payWithProof(uint256 termsId, uint8 keep, uint256 number, uint256 tag, Proof calldata proof)
        external
        payable
        returns (uint256 orderId)
    {
        uint256 question = questionFor(termsId, keep);
        if (question == 0) revert ProofNeeded();
        if (tagUsed[tag]) revert AnswerAlreadyUsed();
        Terms storage t = _terms[termsId];
        if (!t.list.accepts(proof.root)) revert OldProof();
        uint256 ref = orderRef(termsId, keep, msg.sender, number);
        uint256[5] memory shown = [tag, proof.root, uint256(uint160(t.shop)), question, ref];
        if (!verifier.verifyProof(proof.a, proof.b, proof.c, shown)) revert ProofRefused();
        tagUsed[tag] = true;
        return _pay(termsId, question);
    }

    /// The shop's posted questions, without the ones the buyer leaves out.
    function questionFor(uint256 termsId, uint8 keep) public view returns (uint256 question) {
        uint256 asks = _terms[termsId].asks;
        for (uint256 i = 0; i < 4; i++) {
            if (keep & (1 << i) != 0) question |= asks & (ONE_ASK << (44 * i));
        }
    }

    /// Ties an answer to one buyer and one order on this contract. `number` lets her order again.
    function orderRef(uint256 termsId, uint8 keep, address buyer, uint256 number) public view returns (uint256) {
        return uint256(keccak256(abi.encode(block.chainid, address(this), termsId, keep, buyer, number))) >> 3;
    }

    function _pay(uint256 termsId, uint256 proven) private returns (uint256 orderId) {
        Terms storage t = _terms[termsId];
        if (t.shop == address(0)) revert WrongState();
        if (msg.value != t.price) revert WrongPayment(t.price);
        orderId = _orders.length;
        _orders.push(Order(msg.sender, State.Paid, uint64(block.timestamp) + packWithin, t.price, 0, termsId, proven, 0));
        emit OrderPaid(orderId, termsId, msg.sender, t.price);
    }

    /// The shop's own packing record: which of its posted items went into the parcel. With it the shop
    /// locks its deposit. If that is not the item she paid for, the refund needs no jury.
    function pack(uint256 orderId, uint256 packedTermsId) external payable {
        Order storage o = _orders[orderId];
        if (msg.sender != _terms[o.termsId].shop) revert NotAllowed();
        if (o.state != State.Paid) revert WrongState();
        uint256 deposit = caseFee();
        if (msg.value != deposit) revert WrongPayment(deposit);
        o.state = State.Packed;
        o.deposit = uint96(deposit);
        o.deadline = uint64(block.timestamp) + complainWithin;
        emit ItemPacked(orderId, packedTermsId, deposit);
        if (packedTermsId != o.termsId) _payOut(orderId, o.amount, 0, "the shop's own record shows another item");
    }

    /// "It arrived." The buyer lets the shop have the money, at any point before it is settled.
    function confirmArrival(uint256 orderId) external {
        Order storage o = _open(orderId);
        if (msg.sender != o.buyer) revert NotAllowed();
        _payOut(orderId, 0, 0, "the buyer confirmed");
    }

    /// The shop gives the money back, at any point before it is settled. If the buyer has already paid
    /// the court, the deposit goes to her too.
    function refund(uint256 orderId) external {
        Order storage o = _open(orderId);
        if (msg.sender != _terms[o.termsId].shop) revert NotAllowed();
        _payOut(orderId, o.amount, o.state == State.InCourt ? o.deposit : 0, "the shop refunded");
    }

    /// Silence settles too: nothing packed in time pays the buyer back, no complaint in time pays the
    /// shop. Anyone can call this.
    function settleByTime(uint256 orderId) external {
        Order storage o = _orders[orderId];
        if (o.state != State.Paid && o.state != State.Packed) revert WrongState();
        if (block.timestamp <= o.deadline) revert TooEarly();
        if (o.state == State.Paid) _payOut(orderId, o.amount, 0, "the shop never packed");
        else _payOut(orderId, 0, 0, "no complaint in time");
    }

    // ---------------------------------------------------------------- the court

    /// What Kleros charges right now to hear a case.
    function caseFee() public view returns (uint256) {
        return court.arbitrationCost(courtData);
    }

    /// The buyer can take a packed order to Kleros, with a first piece of evidence. She pays the fee,
    /// and exactly the fee: Kleros would spend anything above it on extra jurors. If she is right, the
    /// shop's deposit makes up for it. The shop needs no case of its own, because silence pays it.
    function openCase(uint256 orderId, string calldata evidence) external payable returns (uint256 disputeId) {
        Order storage o = _orders[orderId];
        if (o.state != State.Packed) revert WrongState();
        if (block.timestamp > o.deadline) revert TooLate();
        if (msg.sender != o.buyer) revert NotAllowed();
        uint256 fee = caseFee();
        if (msg.value != fee) revert WrongPayment(fee);

        o.state = State.InCourt;
        disputeId = court.createDispute{value: fee}(2, courtData);
        o.disputeId = disputeId;
        externalIDtoLocalID[disputeId] = orderId;
        emit Dispute(address(court), disputeId, o.termsId, orderId);
        emit CaseOpened(orderId, disputeId, msg.sender, fee);
        if (bytes(evidence).length > 0) emit Evidence(address(court), orderId, msg.sender, evidence);
    }

    /// Adds a file to the case. Only the two sides can, and the event names the one that did.
    function addEvidence(uint256 orderId, string calldata evidence) external {
        Order storage o = _orders[orderId];
        if (o.state != State.InCourt) revert WrongState();
        _requireSide(o);
        emit Evidence(address(court), orderId, msg.sender, evidence);
    }

    /// Kleros brings its ruling here at the end of its own last period, and the money moves.
    /// If somebody settled by the same ruling before, there is nothing left to pay.
    function rule(uint256 disputeId, uint256 ruling) external {
        if (msg.sender != address(court)) revert NotAllowed();
        emit Ruling(address(court), disputeId, ruling);
        uint256 orderId = externalIDtoLocalID[disputeId];
        if (_orders[orderId].state == State.InCourt) _payByRuling(orderId, ruling);
    }

    /// Pays by the ruling as soon as the votes are open. Anyone can call it, so the money never waits
    /// for somebody else's bot.
    function settleByRuling(uint256 orderId) external {
        Order storage o = _orders[orderId];
        if (o.state != State.InCourt) revert WrongState();
        (,,, uint8 period,,,,) = court.disputes(o.disputeId);
        if (period < VOTES_OPEN) revert NoRulingYet();
        _payByRuling(orderId, court.currentRuling(o.disputeId));
    }

    function _payByRuling(uint256 orderId, uint256 ruling) private {
        (uint256 amount, uint256 deposit) = (_orders[orderId].amount, _orders[orderId].deposit);
        if (ruling == SHOP_KEPT_PROMISE) _payOut(orderId, 0, 0, "Kleros ruled for the shop");
        else if (ruling == SHOP_BROKE_PROMISE) _payOut(orderId, amount, deposit, "Kleros ruled for the buyer");
        else _payOut(orderId, amount - amount / 2, deposit - deposit / 2, "Kleros picked no side");
    }

    /// The buyer gets her part of the payment and of the deposit, and the shop gets the rest of both.
    function _payOut(uint256 orderId, uint256 ofPayment, uint256 ofDeposit, string memory reason) private {
        Order storage o = _orders[orderId];
        o.state = State.Settled;
        uint256 toBuyer = ofPayment + ofDeposit;
        uint256 toShop = uint256(o.amount) + o.deposit - toBuyer;
        emit Settled(orderId, toBuyer, toShop, reason);
        _send(o.buyer, toBuyer);
        _send(_terms[o.termsId].shop, toShop);
    }

    /// Little gas goes along, so the receiver cannot do anything with the call. A wallet that needs
    /// more gets wrapped xDAI, and nobody can block a payout.
    function _send(address to, uint256 value) private {
        if (value == 0) return;
        (bool ok,) = to.call{value: value, gas: 2300}("");
        if (ok) return;
        WXDAI.deposit{value: value}();
        WXDAI.transfer(to, value);
    }

    function _open(uint256 orderId) private view returns (Order storage o) {
        o = _orders[orderId];
        if (o.state == State.None || o.state == State.Settled) revert WrongState();
    }

    function _requireSide(Order storage o) private view {
        if (msg.sender != o.buyer && msg.sender != _terms[o.termsId].shop) revert NotAllowed();
    }

    // ---------------------------------------------------------------- what anybody can read

    /// What this contract itself knows about an order, in words for the jurors. The proof is in it,
    /// and no measurement of the buyer.
    function contractRecord(uint256 orderId) external view returns (string memory) {
        Order storage o = _orders[orderId];
        return string.concat(
            "Order ",
            orderId.toString(),
            " at contract ",
            address(this).toHexString(),
            ". Buyer ",
            o.buyer.toHexString(),
            ", shop ",
            _terms[o.termsId].shop.toHexString(),
            ". The contract holds the buyer's ",
            _moneyText(o.amount),
            " xDAI and the shop's deposit of ",
            _moneyText(o.deposit),
            " xDAI. ",
            _provenText(o.proven)
        );
    }

    function _provenText(uint256 proven) private pure returns (string memory text) {
        if (proven == 0) return "The shop asked the buyer for no private facts.";
        for (uint256 i = 0; i < 4; i++) {
            uint256 q = (proven >> (44 * i)) & ONE_ASK;
            if (q == 0) continue;
            text = string.concat(
                text,
                bytes(text).length == 0 ? "" : ", ",
                _factName(q & 15),
                " between ",
                ((q >> 4) & 0xfffff).toString(),
                " and ",
                (q >> 24).toString()
            );
        }
        return string.concat(
            "Before paying, the buyer proved that she fits the shop's own limits, without showing a number: ",
            text,
            ". The contract checked that proof. This says nothing about the item that was delivered."
        );
    }

    function _factName(uint256 fact) private pure returns (string memory) {
        if (fact == 1) return "chest in mm";
        if (fact == 2) return "waist in mm";
        if (fact == 3) return "shoulders in mm";
        if (fact == 4) return "sleeve in mm";
        if (fact == 5) return "hips in mm";
        if (fact == 6) return "height in mm";
        if (fact == 7) return "foot length in mm";
        if (fact == 8) return "birthday in days since 1900";
        return string.concat("private fact ", fact.toString());
    }

    function _moneyText(uint256 amount) private pure returns (string memory) {
        uint256 cents = (amount % 1e18) / 1e16;
        return string.concat((amount / 1e18).toString(), cents < 10 ? ".0" : ".", cents.toString());
    }

    function terms(uint256 termsId) external view returns (Terms memory) {
        return _terms[termsId];
    }

    function order(uint256 orderId) external view returns (Order memory) {
        return _orders[orderId];
    }

    function counts() external view returns (uint256 termsCount, uint256 orderCount) {
        return (_terms.length, _orders.length);
    }
}
