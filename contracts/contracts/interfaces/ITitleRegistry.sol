// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @notice Minimal interface that downstream contracts (TransferContract,
///         VerificationContract) consume from TitleRegistry. Keeping this
///         deliberately small reduces coupling.
interface ITitleRegistry {
    enum SizeUnit { SQM, HECTARES, ACRES }

    struct Title {
        string  titleNumber;
        uint256 size;
        SizeUnit sizeUnit;
        int256  latitude;
        int256  longitude;
        int256  altitude;
        string  village;
        string  documentCid;
        address registeredBy;
        uint256 registeredAt;
    }

    struct OwnershipEntry {
        address owner;
        uint256 timestamp;
        bytes32 reason;
    }

    struct SubdivisionParams {
        uint256 parentTokenId;
        uint256 parentNewSize;
        address to;
        string  newTitleNumber;
        uint256 newSize;
        SizeUnit newSizeUnit;
        int256  newLatitude;
        int256  newLongitude;
        int256  newAltitude;
        string  newVillage;
        string  newDocCid;
    }

    function ownerOf(uint256 tokenId) external view returns (address);
    function getTitle(uint256 tokenId) external view returns (Title memory);
    function getTitleByNumber(string calldata titleNumber)
        external
        view
        returns (uint256 tokenId, Title memory title);
    function ownershipHistory(uint256 tokenId) external view returns (OwnershipEntry[] memory);
    function totalTitles() external view returns (uint256);
    function titleNumberExists(string calldata titleNumber) external view returns (bool);
    function recordedTransfer(uint256 tokenId, address from, address to, bytes32 reason) external;
    function subdivideTitle(SubdivisionParams calldata p) external returns (uint256 newTokenId);
}
