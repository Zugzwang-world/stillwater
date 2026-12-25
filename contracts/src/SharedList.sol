// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {MessageHashUtils} from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";
import {Poseidon} from "./Poseidon.sol";

/// The shared list of sealed vaults. Each entry is one hash over a vault's facts, its owner's rules
/// and a secret, so the list shows how many vaults there are and nothing about what is inside.
///
/// Only the newest root counts. When an owner changes a switch, her entry changes, the root changes,
/// and every proof made under the old rule stops working in that same moment.
contract SharedList {
    uint256 public constant DEPTH = 10; // room for 1,024 vaults

    uint256 public root;
    uint256 public size;
    mapping(uint256 entry => address) public keyOf; // the key made inside the vault, not a wallet
    mapping(uint256 entry => uint256) public changes;
    mapping(uint256 level => mapping(uint256 index => uint256)) private _node;
    uint256[DEPTH] private _blank; // what an empty branch hashes to, per level

    event Sealed(uint256 indexed entry, uint256 leaf, uint256 root);

    error ListFull();
    error NotAHash();
    error WrongKey();

    constructor() {
        uint256 h = 0;
        for (uint256 level = 0; level < DEPTH; level++) {
            _blank[level] = h;
            h = Poseidon.hash(h, h);
        }
        root = h;
    }

    /// Adds a vault. Anyone may send this for the owner, so her wallet does not have to appear.
    function join(uint256 leaf, address key) external returns (uint256 entry) {
        entry = size;
        if (entry >= 1 << DEPTH) revert ListFull();
        size = entry + 1;
        keyOf[entry] = key;
        _write(entry, leaf);
    }

    /// Replaces an entry after the owner changed a fact or a switch. Signed by the vault's own key.
    function change(uint256 entry, uint256 leaf, bytes calldata signature) external {
        bytes32 message = changeMessage(entry, leaf);
        if (ECDSA.recover(MessageHashUtils.toEthSignedMessageHash(message), signature) != keyOf[entry]) {
            revert WrongKey();
        }
        changes[entry]++;
        _write(entry, leaf);
    }

    function changeMessage(uint256 entry, uint256 leaf) public view returns (bytes32) {
        return keccak256(abi.encode(block.chainid, address(this), entry, changes[entry], leaf));
    }

    /// The neighbours a vault needs to prove that its entry is on the list.
    function siblings(uint256 entry) external view returns (uint256[DEPTH] memory path) {
        for (uint256 level = 0; level < DEPTH; level++) {
            path[level] = _read(level, entry ^ 1);
            entry >>= 1;
        }
    }

    function _write(uint256 entry, uint256 leaf) private {
        if (leaf == 0 || leaf >= Poseidon.P) revert NotAHash();
        uint256 index = entry;
        uint256 h = leaf;
        for (uint256 level = 0; level < DEPTH; level++) {
            _node[level][index] = h;
            uint256 sibling = _read(level, index ^ 1);
            h = index & 1 == 0 ? Poseidon.hash(h, sibling) : Poseidon.hash(sibling, h);
            index >>= 1;
        }
        root = h;
        emit Sealed(entry, leaf, h);
    }

    function _read(uint256 level, uint256 index) private view returns (uint256) {
        uint256 h = _node[level][index];
        return h == 0 ? _blank[level] : h;
    }
}
