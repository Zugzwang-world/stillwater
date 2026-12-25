// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";
import {IDisputeResolver, IKlerosCore, IEvidenceModule} from "../interfaces/IKleros.sol";

/// Holds the payment for an order until both sides agree, or until Kleros rules.
contract Deal {
    using SafeERC20 for IERC20;
    using Strings for uint256;
    using Strings for address;

    enum State {
        None,
        Paid,
        InCourt,
        Settled
    }

    /// What the shop promises. Posted before anyone orders, and never edited afterwards.
    struct Terms {
        address shop;
        uint96 price; // USDC, 6 decimals
        string title; // "Linen shirt, size M"
        string pledge; // what the shop says it will deliver, in words a juror can check
        string question; // asked so that "yes" means the shop kept its promise
    }

    struct Order {
        address buyer;
        State state;
        uint8 buyerAccepted; // the ruling this side accepted, plus one; 0 means none
        uint8 shopAccepted;
        uint96 amount;
        uint256 termsId;
        uint256 disputeId; // the case number at Kleros
        uint256 localId; // the same case inside Kleros' resolver
    }

    // The answers jurors choose from. 0 is always on a Kleros ballot.
    uint256 public constant REFUSED = 0;
    uint256 public constant SHOP_KEPT_PROMISE = 1;
    uint256 public constant SHOP_BROKE_PROMISE = 2;

    uint8 private constant APPEAL_PERIOD = 3;

    IERC20 public immutable usdc;
    IDisputeResolver public immutable resolver;
    IKlerosCore public immutable core;
    IEvidenceModule public immutable evidence;
    bytes public courtData; // court, jurors, dispute kit
    string public policyURI; // the rules jurors follow

    Terms[] private _terms;
    Order[] private _orders;

    event TermsPosted(uint256 indexed termsId, address indexed shop, string title);
    event OrderPaid(uint256 indexed orderId, uint256 indexed termsId, address indexed buyer, uint256 amount);
    event CaseOpened(uint256 indexed orderId, uint256 indexed disputeId, address openedBy, uint256 fee);
    event RulingAccepted(uint256 indexed orderId, address by, uint256 ruling);
    event Settled(uint256 indexed orderId, uint256 toBuyer, uint256 toShop, string reason);

    error NotAllowed();
    error WrongState();
    error UnsafeText();
    error FeeTooLow(uint256 needed);
    error NoRulingYet();
    error RefundFailed();

    constructor(
        IERC20 usdc_,
        IDisputeResolver resolver_,
        IEvidenceModule evidence_,
        uint256 courtId,
        uint256 jurors,
        string memory policyURI_
    ) {
        usdc = usdc_;
        resolver = resolver_;
        core = IKlerosCore(resolver_.arbitrator());
        evidence = evidence_;
        courtData = abi.encode(courtId, jurors, uint256(1)); // 1 is the classic dispute kit
        policyURI = policyURI_;
    }

    // ---------------------------------------------------------------- the order

    function postTerms(uint96 price, string calldata title, string calldata pledge, string calldata question)
        external
        returns (uint256 termsId)
    {
        _requirePlainText(title);
        _requirePlainText(pledge);
        _requirePlainText(question);
        termsId = _terms.length;
        _terms.push(Terms(msg.sender, price, title, pledge, question));
        emit TermsPosted(termsId, msg.sender, title);
    }

    function pay(uint256 termsId) external returns (uint256 orderId) {
        Terms storage t = _terms[termsId];
        orderId = _orders.length;
        Order storage o = _orders.push();
        o.buyer = msg.sender;
        o.state = State.Paid;
        o.amount = t.price;
        o.termsId = termsId;
        usdc.safeTransferFrom(msg.sender, address(this), t.price);
        emit OrderPaid(orderId, termsId, msg.sender, t.price);
    }

    // ---------------------------------------------------------------- the court

    /// What Kleros charges right now to hear a case.
    function caseFee() public view returns (uint256) {
        return core.arbitrationCost(courtData);
    }

    /// Either side can take an order to Kleros. Whoever opens the case pays the fee.
    function openCase(uint256 orderId) external payable returns (uint256 disputeId) {
        Order storage o = _orders[orderId];
        if (o.state != State.Paid) revert WrongState();
        if (msg.sender != o.buyer && msg.sender != _terms[o.termsId].shop) revert NotAllowed();

        // Exactly the fee: Kleros would spend anything above it on extra jurors.
        uint256 fee = caseFee();
        if (msg.value < fee) revert FeeTooLow(fee);

        o.state = State.InCourt;
        disputeId = resolver.createDisputeForTemplate{value: fee}(courtData, caseText(orderId), "", 2);
        uint256 localId = resolver.arbitratorDisputeIDToLocalID(disputeId);
        o.disputeId = disputeId;
        o.localId = localId;
        evidence.submitEvidence(localId, contractRecord(orderId));
        emit CaseOpened(orderId, disputeId, msg.sender, fee);

        if (msg.value > fee) {
            (bool ok,) = msg.sender.call{value: msg.value - fee}("");
            if (!ok) revert RefundFailed();
        }
    }

    /// The jurors have voted, and Kleros now leaves time for an appeal. A side that loses by the
    /// ruling can accept it, and the money moves at once. If the jurors refused to rule, both
    /// sides give up half, so both have to accept.
    function acceptRuling(uint256 orderId) external {
        Order storage o = _orders[orderId];
        if (o.state != State.InCourt) revert WrongState();
        (,, uint8 period,,) = core.disputes(o.disputeId);
        if (period != APPEAL_PERIOD) revert NoRulingYet();
        (uint256 ruling,,) = core.currentRuling(o.disputeId);

        // A side that already wins has nothing to accept.
        if (msg.sender == o.buyer && ruling != SHOP_BROKE_PROMISE) {
            o.buyerAccepted = uint8(ruling) + 1;
        } else if (msg.sender == _terms[o.termsId].shop && ruling != SHOP_KEPT_PROMISE) {
            o.shopAccepted = uint8(ruling) + 1;
        } else {
            revert NotAllowed();
        }
        emit RulingAccepted(orderId, msg.sender, ruling);

        if (ruling != REFUSED || o.buyerAccepted == o.shopAccepted) {
            _payByRuling(orderId, ruling, "ruling accepted");
        }
    }

    /// Pays by the final ruling. Anyone can call it, and it moves Kleros' own last steps along,
    /// so the money never waits for somebody else's bot.
    function settleByRuling(uint256 orderId) external {
        Order storage o = _orders[orderId];
        if (o.state != State.InCourt) revert WrongState();
        (, bool isRuled, uint256 ruling,) = resolver.disputes(o.localId);
        if (!isRuled) {
            try core.passPeriod(o.disputeId) {} catch {}
            try core.executeRuling(o.disputeId) {} catch {}
            (, isRuled, ruling,) = resolver.disputes(o.localId);
            if (!isRuled) revert NoRulingYet();
        }
        _payByRuling(orderId, ruling, "final ruling");
    }

    function _payByRuling(uint256 orderId, uint256 ruling, string memory reason) private {
        uint256 amount = _orders[orderId].amount;
        if (ruling == SHOP_KEPT_PROMISE) _payOut(orderId, 0, amount, reason);
        else if (ruling == SHOP_BROKE_PROMISE) _payOut(orderId, amount, 0, reason);
        else _payOut(orderId, amount - amount / 2, amount / 2, reason);
    }

    function _payOut(uint256 orderId, uint256 toBuyer, uint256 toShop, string memory reason) private {
        Order storage o = _orders[orderId];
        o.state = State.Settled;
        if (toBuyer > 0) usdc.safeTransfer(o.buyer, toBuyer);
        if (toShop > 0) usdc.safeTransfer(_terms[o.termsId].shop, toShop);
        emit Settled(orderId, toBuyer, toShop, reason);
    }

    // ---------------------------------------------------------------- what jurors read

    /// The case as Kleros shows it. The contract writes it, so neither side can slant it.
    function caseText(uint256 orderId) public view returns (string memory) {
        Order storage o = _orders[orderId];
        Terms storage t = _terms[o.termsId];
        string memory description = string.concat(
            "The buyer paid ",
            _usdcText(o.amount),
            " USDC for: ",
            t.title,
            ". The shop posted this promise before the order: ",
            t.pledge,
            " The contract holds the payment. The buyer's own measurements are private, and this case does not need them."
        );
        string memory answers = string.concat(
            '[{"id":"0x01","title":"Yes","description":"The shop kept its posted promise. The shop is paid."},',
            '{"id":"0x02","title":"No","description":"The shop did not keep its posted promise. The buyer is refunded."}]'
        );
        return string.concat(
            '{"title":"Stillwater order ',
            orderId.toString(),
            ": ",
            t.title,
            '","description":"',
            description,
            '","question":"',
            t.question,
            '","answers":',
            answers,
            ',"policyURI":"',
            policyURI,
            '","arbitratorChainID":"42161","arbitratorAddress":"',
            address(core).toHexString(),
            '","category":"Commerce","lang":"en_US","version":"1.0"}'
        );
    }

    /// The first piece of evidence in every case: what the contract itself recorded.
    function contractRecord(uint256 orderId) public view returns (string memory) {
        Order storage o = _orders[orderId];
        return string.concat(
            '{"name":"What the contract recorded","description":"Order ',
            orderId.toString(),
            " at contract ",
            address(this).toHexString(),
            ". Buyer ",
            o.buyer.toHexString(),
            ", shop ",
            _terms[o.termsId].shop.toHexString(),
            ", ",
            _usdcText(o.amount),
            ' USDC held."}'
        );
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

    /// Shop text ends up in front of jurors, some of them AI. Quotes, backslashes, braces and line
    /// breaks could rewrite the case around it, so they are refused.
    function _requirePlainText(string calldata text) private pure {
        bytes calldata b = bytes(text);
        for (uint256 i = 0; i < b.length; i++) {
            bytes1 c = b[i];
            if (c < 0x20 || c == '"' || c == "\\" || c == "{" || c == "}") revert UnsafeText();
        }
    }

    function _usdcText(uint256 amount) private pure returns (string memory) {
        uint256 cents = (amount % 1e6) / 1e4;
        return string.concat((amount / 1e6).toString(), cents < 10 ? ".0" : ".", cents.toString());
    }
}
