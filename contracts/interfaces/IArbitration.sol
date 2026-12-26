// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// The parts of Kleros' court on Gnosis (KlerosLiquid, 0x9C1dA9A04925bDfDedf0f6421bC7EEa8305F9002)
/// that we use. The first two functions are the ERC-792 standard.
interface ICourt {
    function createDispute(uint256 choices, bytes calldata extraData) external payable returns (uint256 disputeId);

    function arbitrationCost(bytes calldata extraData) external view returns (uint256);

    function currentRuling(uint256 disputeId) external view returns (uint256 ruling);

    /// period: 0 evidence, 1 sealed votes, 2 opening, 3 appeal, 4 execution
    function disputes(uint256 disputeId)
        external
        view
        returns (
            uint96 courtId,
            address arbitrated,
            uint256 choices,
            uint8 period,
            uint256 lastPeriodChange,
            uint256 drawsInRound,
            uint256 commitsInRound,
            bool ruled
        );
}

/// ERC-1497: the events from which Kleros shows a case to its jurors. Every address in them is a
/// file on IPFS.
interface IEvidence {
    event MetaEvidence(uint256 indexed _metaEvidenceID, string _evidence);
    event Evidence(address indexed _arbitrator, uint256 indexed _evidenceGroupID, address indexed _party, string _evidence);
    event Dispute(address indexed _arbitrator, uint256 indexed _disputeID, uint256 _metaEvidenceID, uint256 _evidenceGroupID);
    event Ruling(address indexed _arbitrator, uint256 indexed _disputeID, uint256 _ruling);
}

/// Wrapped xDAI, for a wallet that cannot take plain xDAI.
interface IWrapped {
    function deposit() external payable;
    function transfer(address to, uint256 value) external returns (bool);
}
