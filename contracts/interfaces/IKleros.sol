// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// The parts of Kleros V2 on Arbitrum One that we use, as deployed (KlerosCore version 0.10.0).

/// Files cases for contracts that Kleros has not whitelisted one by one, ours included.
/// Kleros sends its ruling here, so our contract reads it from here.
interface IDisputeResolver {
    function arbitrator() external view returns (address);

    function createDisputeForTemplate(
        bytes calldata extraData,
        string calldata template,
        string calldata dataMappings,
        uint256 numberOfRulingOptions
    ) external payable returns (uint256 disputeId);

    function arbitratorDisputeIDToLocalID(uint256 disputeId) external view returns (uint256 localId);

    function disputes(uint256 localId)
        external
        view
        returns (bytes memory extraData, bool isRuled, uint256 ruling, uint256 numberOfRulingOptions);
}

interface IKlerosCore {
    function arbitrationCost(bytes calldata extraData) external view returns (uint256);

    /// period: 0 evidence, 1 commit, 2 vote, 3 appeal, 4 execution
    function disputes(uint256 disputeId)
        external
        view
        returns (uint96 courtId, address arbitrated, uint8 period, bool ruled, uint256 lastPeriodChange);

    function currentRuling(uint256 disputeId) external view returns (uint256 ruling, bool tied, bool overridden);

    function passPeriod(uint256 disputeId) external;

    function executeRuling(uint256 disputeId) external;
}

interface IEvidenceModule {
    /// The group is the resolver's local ID for the case, not the Kleros case number.
    function submitEvidence(uint256 group, string calldata evidence) external;
}
