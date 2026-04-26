// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC721URIStorage} from "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";

/// @title  TitleRegistry — NFT-based land titles for the BLMS project.
/// @notice Each registered parcel is minted as a unique ERC-721 token. Minting
///         is restricted to the Government Official role; transfers are
///         delegated to the TransferContract (Sprint 2). Coordinates are stored
///         as integers scaled by COORD_SCALE (1e6 = 6 decimal places, ≈10 cm).
contract TitleRegistry is ERC721URIStorage, AccessControl {
    bytes32 public constant GOV_OFFICIAL_ROLE = keccak256("GOV_OFFICIAL_ROLE");
    bytes32 public constant TRANSFER_CONTRACT_ROLE = keccak256("TRANSFER_CONTRACT_ROLE");
    bytes32 public constant SUBDIVISION_CONTRACT_ROLE = keccak256("SUBDIVISION_CONTRACT_ROLE");

    int256 public constant COORD_SCALE = 1_000_000;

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

    uint256 private _nextTokenId;
    mapping(uint256 => Title) private _titles;
    mapping(string  => uint256) private _titleNumberToId;
    mapping(string  => bool)    private _titleNumberUsed;
    mapping(uint256 => OwnershipEntry[]) private _history;

    event TitleMinted(
        uint256 indexed tokenId,
        string  titleNumber,
        address indexed owner,
        address indexed registeredBy
    );
    event OwnershipRecorded(uint256 indexed tokenId, address indexed owner, bytes32 reason);

    error TitleNumberAlreadyUsed(string titleNumber);
    error UnknownTitleNumber(string titleNumber);
    error UnknownTokenId(uint256 tokenId);
    error InvalidSubdivisionSize(uint256 parentSize, uint256 newSize);

    constructor(address admin) ERC721("BLMS Land Title", "BLMS-LT") {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(GOV_OFFICIAL_ROLE, admin);
    }

    // ---------------------------------------------------------------- minting

    /// @notice Mint a new land title NFT. Restricted to gov officials.
    /// @param  to            owner-of-record (land owner's wallet)
    /// @param  titleNumber   human-readable unique identifier
    /// @param  size          parcel size in `sizeUnit`
    /// @param  sizeUnit      0 = SQM, 1 = HECTARES, 2 = ACRES
    /// @param  latitude      latitude  × COORD_SCALE
    /// @param  longitude     longitude × COORD_SCALE
    /// @param  altitude      metres    × COORD_SCALE
    /// @param  village       village/locality (within Wakiso)
    /// @param  documentCid   IPFS CID for the title-deed document bundle
    /// @return tokenId       freshly minted NFT id
    function mintTitle(
        address to,
        string  calldata titleNumber,
        uint256 size,
        SizeUnit sizeUnit,
        int256  latitude,
        int256  longitude,
        int256  altitude,
        string  calldata village,
        string  calldata documentCid
    ) external onlyRole(GOV_OFFICIAL_ROLE) returns (uint256 tokenId) {
        if (_titleNumberUsed[titleNumber]) revert TitleNumberAlreadyUsed(titleNumber);

        tokenId = ++_nextTokenId;

        _titles[tokenId] = Title({
            titleNumber: titleNumber,
            size: size,
            sizeUnit: sizeUnit,
            latitude: latitude,
            longitude: longitude,
            altitude: altitude,
            village: village,
            documentCid: documentCid,
            registeredBy: msg.sender,
            registeredAt: block.timestamp
        });
        _titleNumberToId[titleNumber] = tokenId;
        _titleNumberUsed[titleNumber] = true;

        _safeMint(to, tokenId);
        _setTokenURI(tokenId, _ipfsUri(documentCid));
        _appendHistory(tokenId, to, "MINT");

        emit TitleMinted(tokenId, titleNumber, to, msg.sender);
    }

    // -------------------------------------------------------------- transfers

    /// @notice Authorised transfer hook used by the TransferContract once
    ///         multi-party approval has succeeded. Records the reason on-chain
    ///         so the audit trail distinguishes sales, subdivisions, etc.
    function recordedTransfer(uint256 tokenId, address from, address to, bytes32 reason)
        external
        onlyRole(TRANSFER_CONTRACT_ROLE)
    {
        if (!_exists(tokenId)) revert UnknownTokenId(tokenId);
        _safeTransfer(from, to, tokenId, "");
        _appendHistory(tokenId, to, reason);
    }

    struct SubdivisionParams {
        uint256 parentTokenId;
        uint256 parentNewSize;     // residual size of parent after carve-out
        address to;                // sub-parcel buyer
        string  newTitleNumber;
        uint256 newSize;
        SizeUnit newSizeUnit;
        int256  newLatitude;
        int256  newLongitude;
        int256  newAltitude;
        string  newVillage;
        string  newDocCid;
    }

    /// @notice Authorised subdivision hook used by the SubdivisionContract.
    ///         Reduces the parent token's size and mints a brand-new NFT for
    ///         the sub-parcel buyer. Both tokens get history entries.
    function subdivideTitle(SubdivisionParams calldata p)
        external
        onlyRole(SUBDIVISION_CONTRACT_ROLE)
        returns (uint256 newTokenId)
    {
        if (!_exists(p.parentTokenId)) revert UnknownTokenId(p.parentTokenId);
        if (_titleNumberUsed[p.newTitleNumber]) revert TitleNumberAlreadyUsed(p.newTitleNumber);

        Title storage parent = _titles[p.parentTokenId];
        if (p.parentNewSize == 0 || p.parentNewSize >= parent.size) {
            revert InvalidSubdivisionSize(parent.size, p.parentNewSize);
        }
        parent.size = p.parentNewSize;
        _appendHistory(p.parentTokenId, _ownerOf(p.parentTokenId), "SUBDIVISION_OUT");

        newTokenId = ++_nextTokenId;
        _titles[newTokenId] = Title({
            titleNumber: p.newTitleNumber,
            size: p.newSize,
            sizeUnit: p.newSizeUnit,
            latitude: p.newLatitude,
            longitude: p.newLongitude,
            altitude: p.newAltitude,
            village: p.newVillage,
            documentCid: p.newDocCid,
            registeredBy: msg.sender,
            registeredAt: block.timestamp
        });
        _titleNumberToId[p.newTitleNumber] = newTokenId;
        _titleNumberUsed[p.newTitleNumber] = true;

        _safeMint(p.to, newTokenId);
        _setTokenURI(newTokenId, _ipfsUri(p.newDocCid));
        _appendHistory(newTokenId, p.to, "SUBDIVISION_IN");

        emit TitleMinted(newTokenId, p.newTitleNumber, p.to, msg.sender);
    }

    // ----------------------------------------------------------------- views

    function getTitle(uint256 tokenId) external view returns (Title memory) {
        if (!_exists(tokenId)) revert UnknownTokenId(tokenId);
        return _titles[tokenId];
    }

    function getTitleByNumber(string calldata titleNumber)
        external
        view
        returns (uint256 tokenId, Title memory title)
    {
        if (!_titleNumberUsed[titleNumber]) revert UnknownTitleNumber(titleNumber);
        tokenId = _titleNumberToId[titleNumber];
        title = _titles[tokenId];
    }

    function ownershipHistory(uint256 tokenId) external view returns (OwnershipEntry[] memory) {
        if (!_exists(tokenId)) revert UnknownTokenId(tokenId);
        return _history[tokenId];
    }

    function totalTitles() external view returns (uint256) { return _nextTokenId; }

    function titleNumberExists(string calldata titleNumber) external view returns (bool) {
        return _titleNumberUsed[titleNumber];
    }

    // -------------------------------------------------------------- internals

    function _appendHistory(uint256 tokenId, address owner, bytes32 reason) internal {
        _history[tokenId].push(OwnershipEntry({
            owner: owner,
            timestamp: block.timestamp,
            reason: reason
        }));
        emit OwnershipRecorded(tokenId, owner, reason);
    }

    function _exists(uint256 tokenId) internal view returns (bool) {
        return _ownerOf(tokenId) != address(0);
    }

    function _ipfsUri(string memory cid) internal pure returns (string memory) {
        return bytes(cid).length == 0 ? "" : string.concat("ipfs://", cid);
    }

    // ERC721URIStorage + AccessControl both override supportsInterface.
    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721URIStorage, AccessControl)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
