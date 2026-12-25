// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {MessageHashUtils} from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";
import {Poseidon} from "./Poseidon.sol";

/// The shared list of sealed vaults. Each entry is one hash made of two seals, one over a vault's
/// facts and one over its owner's rules, so the list shows how many vaults there are and nothing
/// about what is inside.
///
/// When an owner changes a switch, every proof made before that moment stops working. Newcomers
/// joining take nothing back, so their arrival leaves proofs alone.
contract SharedList {
    uint256 public constant DEPTH = 10; // room for 1,024 vaults

    /// Vouches for facts before they can be sealed here. Zero on a list where people vouch for themselves.
    address public immutable issuer;
    mapping(uint256 factsSeal => bool) public vouched;

    uint256 public root;
    uint256 public size;
    uint256 public era = 1; // goes up with every change
    mapping(uint256 root => uint256) public eraOf;
    mapping(uint256 entry => address) public keyOf; // the key made inside the vault, not a wallet
    mapping(uint256 entry => uint256) public changes;
    mapping(uint256 level => mapping(uint256 index => uint256)) private _node;
    uint256[DEPTH] private _blank; // what an empty branch hashes to, per level

    event Sealed(uint256 indexed entry, uint256 factsSeal, uint256 rulesSeal, uint256 root);
    event Vouched(uint256 factsSeal);

    error ListFull();
    error NotAHash();
    error WrongKey();
    error NotVouched();

    constructor(address issuer_) {
        issuer = issuer_;
        uint256 h = 0;
        for (uint256 level = 0; level < DEPTH; level++) {
            _blank[level] = h;
            h = Poseidon.hash(h, h);
        }
        root = h;
    }

    /// Whether a proof against this root still counts.
    function accepts(uint256 root_) external view returns (bool) {
        return eraOf[root_] == era;
    }

    /// The issuer has checked these facts, for example a birthday against an ID card.
    function vouch(uint256 factsSeal) external {
        if (msg.sender != issuer) revert NotVouched();
        vouched[factsSeal] = true;
        emit Vouched(factsSeal);
    }

    /// Adds a vault. Anyone may send this for the owner, so her wallet does not have to appear.
    function join(uint256 factsSeal, uint256 rulesSeal, address key) external returns (uint256 entry) {
        entry = size;
        if (entry >= 1 << DEPTH) revert ListFull();
        size = entry + 1;
        keyOf[entry] = key;
        _write(entry, factsSeal, rulesSeal);
    }

    /// Replaces an entry after the owner changed a fact or a switch. Signed by the vault's own key.
    function change(uint256 entry, uint256 factsSeal, uint256 rulesSeal, bytes calldata signature) external {
        bytes32 message = changeMessage(entry, factsSeal, rulesSeal);
        if (ECDSA.recover(MessageHashUtils.toEthSignedMessageHash(message), signature) != keyOf[entry]) {
            revert WrongKey();
        }
        changes[entry]++;
        era++;
        _write(entry, factsSeal, rulesSeal);
    }

    function changeMessage(uint256 entry, uint256 factsSeal, uint256 rulesSeal) public view returns (bytes32) {
        return keccak256(abi.encode(block.chainid, address(this), entry, changes[entry], factsSeal, rulesSeal));
    }

    /// The neighbours a vault needs to prove that its entry is on the list.
    function siblings(uint256 entry) external view returns (uint256[DEPTH] memory path) {
        for (uint256 level = 0; level < DEPTH; level++) {
            path[level] = _read(level, entry ^ 1);
            entry >>= 1;
        }
    }

    function _write(uint256 entry, uint256 factsSeal, uint256 rulesSeal) private {
        if (factsSeal >= Poseidon.P || rulesSeal >= Poseidon.P) revert NotAHash();
        if (issuer != address(0) && !vouched[factsSeal]) revert NotVouched();
        uint256 index = entry;
        uint256 h = Poseidon.hash(factsSeal, rulesSeal);
        for (uint256 level = 0; level < DEPTH; level++) {
            _node[level][index] = h;
            uint256 sibling = _read(level, index ^ 1);
            h = index & 1 == 0 ? Poseidon.hash(h, sibling) : Poseidon.hash(sibling, h);
            index >>= 1;
        }
        root = h;
        eraOf[h] = era;
        emit Sealed(entry, factsSeal, rulesSeal, h);
    }

    function _read(uint256 level, uint256 index) private view returns (uint256) {
        uint256 h = _node[level][index];
        return h == 0 ? _blank[level] : h;
    }
}
