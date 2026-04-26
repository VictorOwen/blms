// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ITitleRegistry} from "./interfaces/ITitleRegistry.sol";

/// @title  VerificationContract — read-only public verification surface.
/// @notice Aggregates calls into TitleRegistry so the public verification page
///         can fetch title metadata + current owner + ownership history in a
///         single round-trip. No state, no auth — anyone can call.
contract VerificationContract {
    ITitleRegistry public immutable registry;

    struct VerifiedTitle {
        uint256 tokenId;
        bool    exists;
        address currentOwner;
        ITitleRegistry.Title title;
        ITitleRegistry.OwnershipEntry[] history;
    }

    constructor(address registryAddress) {
        registry = ITitleRegistry(registryAddress);
    }

    /// @notice Quick boolean check a public viewer can use before fetching
    ///         the full record. Cheap and side-effect-free.
    function verifyTitleNumber(string calldata titleNumber)
        external
        view
        returns (bool exists, address currentOwner)
    {
        if (!registry.titleNumberExists(titleNumber)) return (false, address(0));
        (uint256 tokenId, ) = registry.getTitleByNumber(titleNumber);
        return (true, registry.ownerOf(tokenId));
    }

    /// @notice Full read: title struct + current owner + complete history.
    function getVerifiedTitleByNumber(string calldata titleNumber)
        external
        view
        returns (VerifiedTitle memory result)
    {
        if (!registry.titleNumberExists(titleNumber)) {
            return result; // exists=false, all-zero
        }
        (uint256 tokenId, ITitleRegistry.Title memory title) = registry.getTitleByNumber(titleNumber);
        result.tokenId = tokenId;
        result.exists = true;
        result.currentOwner = registry.ownerOf(tokenId);
        result.title = title;
        result.history = registry.ownershipHistory(tokenId);
    }

    function getVerifiedTitleById(uint256 tokenId)
        external
        view
        returns (VerifiedTitle memory result)
    {
        result.tokenId = tokenId;
        result.title = registry.getTitle(tokenId); // reverts if unknown
        result.exists = true;
        result.currentOwner = registry.ownerOf(tokenId);
        result.history = registry.ownershipHistory(tokenId);
    }

    function totalTitles() external view returns (uint256) { return registry.totalTitles(); }
}
