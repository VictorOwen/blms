// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {ITitleRegistry} from "./interfaces/ITitleRegistry.sol";

/// @title  SubdivisionContract — multi-party approval workflow for splitting
///         a parent parcel into a smaller residual + a new sub-parcel NFT.
/// @notice Mirrors TransferContract's approve/execute pattern. Execution
///         calls TitleRegistry.subdivideTitle which reduces the parent's size
///         and mints a fresh NFT for the buyer. Subdivision is *not* a sale
///         of the original token — the seller keeps it (just smaller).
contract SubdivisionContract is AccessControl {
    bytes32 public constant GOV_OFFICIAL_ROLE = keccak256("GOV_OFFICIAL_ROLE");

    enum Status { None, Initiated, Executed, Cancelled }

    struct InitiatePayload {
        uint256 parentTokenId;
        uint256 parentNewSize;
        address buyer;
        uint256 priceWei;
        string  newTitleNumber;
        uint256 newSize;
        uint8   newSizeUnit;     // matches ITitleRegistry.SizeUnit (0=SQM, 1=HECT, 2=ACR)
        int256  newLatitude;
        int256  newLongitude;
        int256  newAltitude;
        string  newVillage;
        string  newDocCid;
    }

    struct Subdivision {
        uint256 parentTokenId;
        uint256 parentNewSize;
        address seller;
        address buyer;
        uint256 priceWei;
        string  newTitleNumber;
        uint256 newSize;
        uint8   newSizeUnit;
        int256  newLatitude;
        int256  newLongitude;
        int256  newAltitude;
        string  newVillage;
        string  newDocCid;
        bool    buyerApproved;
        bool    govApproved;
        Status  status;
        uint256 createdAt;
        uint256 executedAt;
        uint256 newTokenId; // populated on execute
    }

    ITitleRegistry public immutable registry;

    uint256 private _nextId;
    mapping(uint256 => Subdivision) private _items;
    mapping(uint256 => uint256) private _activeOfToken; // parent tokenId → subdivisionId

    event SubdivisionInitiated(uint256 indexed id, uint256 indexed parentTokenId, address seller, address buyer);
    event SubdivisionApproved (uint256 indexed id, address indexed approver, bytes32 role);
    event SubdivisionExecuted (uint256 indexed id, uint256 indexed parentTokenId, uint256 indexed newTokenId);
    event SubdivisionCancelled(uint256 indexed id, address indexed canceller, bytes32 reason);

    error UnknownSubdivision(uint256 id);
    error NotSeller();
    error NotBuyer();
    error NotInitiated();
    error AlreadyActive(uint256 parentTokenId, uint256 existingId);
    error NotApproved();
    error AlreadyApproved();
    error SellerNoLongerOwner();
    error CannotSellToSelf();
    error InvalidResidualSize();

    constructor(address registryAddress, address admin) {
        registry = ITitleRegistry(registryAddress);
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(GOV_OFFICIAL_ROLE, admin);
    }

    function initiateSubdivision(InitiatePayload calldata p) external returns (uint256 id) {
        if (registry.ownerOf(p.parentTokenId) != msg.sender) revert NotSeller();
        if (p.buyer == msg.sender) revert CannotSellToSelf();
        uint256 active = _activeOfToken[p.parentTokenId];
        if (active != 0 && _items[active].status == Status.Initiated) {
            revert AlreadyActive(p.parentTokenId, active);
        }
        // Sanity: the registry will revert if residual >= parent.size, but we
        // also reject zero-residual here for clarity.
        if (p.parentNewSize == 0) revert InvalidResidualSize();

        id = ++_nextId;
        _items[id] = Subdivision({
            parentTokenId: p.parentTokenId,
            parentNewSize: p.parentNewSize,
            seller: msg.sender,
            buyer: p.buyer,
            priceWei: p.priceWei,
            newTitleNumber: p.newTitleNumber,
            newSize: p.newSize,
            newSizeUnit: p.newSizeUnit,
            newLatitude: p.newLatitude,
            newLongitude: p.newLongitude,
            newAltitude: p.newAltitude,
            newVillage: p.newVillage,
            newDocCid: p.newDocCid,
            buyerApproved: false,
            govApproved: false,
            status: Status.Initiated,
            createdAt: block.timestamp,
            executedAt: 0,
            newTokenId: 0
        });
        _activeOfToken[p.parentTokenId] = id;

        emit SubdivisionInitiated(id, p.parentTokenId, msg.sender, p.buyer);
    }

    function approveAsBuyer(uint256 id) external {
        Subdivision storage s = _mustBeInitiated(id);
        if (msg.sender != s.buyer) revert NotBuyer();
        if (s.buyerApproved) revert AlreadyApproved();
        s.buyerApproved = true;
        emit SubdivisionApproved(id, msg.sender, bytes32("BUYER"));
    }

    function approveAsGovOfficial(uint256 id) external onlyRole(GOV_OFFICIAL_ROLE) {
        Subdivision storage s = _mustBeInitiated(id);
        if (s.govApproved) revert AlreadyApproved();
        s.govApproved = true;
        emit SubdivisionApproved(id, msg.sender, GOV_OFFICIAL_ROLE);
    }

    function executeSubdivision(uint256 id) external {
        Subdivision storage s = _mustBeInitiated(id);
        if (!s.buyerApproved || !s.govApproved) revert NotApproved();
        if (registry.ownerOf(s.parentTokenId) != s.seller) revert SellerNoLongerOwner();

        uint256 newTokenId = registry.subdivideTitle(ITitleRegistry.SubdivisionParams({
            parentTokenId: s.parentTokenId,
            parentNewSize: s.parentNewSize,
            to: s.buyer,
            newTitleNumber: s.newTitleNumber,
            newSize: s.newSize,
            newSizeUnit: ITitleRegistry.SizeUnit(s.newSizeUnit),
            newLatitude: s.newLatitude,
            newLongitude: s.newLongitude,
            newAltitude: s.newAltitude,
            newVillage: s.newVillage,
            newDocCid: s.newDocCid
        }));

        s.status = Status.Executed;
        s.executedAt = block.timestamp;
        s.newTokenId = newTokenId;
        _activeOfToken[s.parentTokenId] = 0;

        emit SubdivisionExecuted(id, s.parentTokenId, newTokenId);
    }

    function cancelSubdivision(uint256 id, bytes32 reason) external {
        Subdivision storage s = _mustBeInitiated(id);
        bool isSeller = msg.sender == s.seller;
        bool isBuyer  = msg.sender == s.buyer;
        bool isGov    = hasRole(GOV_OFFICIAL_ROLE, msg.sender);
        if (!isSeller && !isBuyer && !isGov) revert NotSeller();

        s.status = Status.Cancelled;
        _activeOfToken[s.parentTokenId] = 0;
        emit SubdivisionCancelled(id, msg.sender, reason);
    }

    // ----------------------------------------------------------------- views

    function getSubdivision(uint256 id) external view returns (Subdivision memory) {
        Subdivision memory s = _items[id];
        if (s.status == Status.None) revert UnknownSubdivision(id);
        return s;
    }

    function activeSubdivisionOf(uint256 parentTokenId) external view returns (uint256) {
        uint256 id = _activeOfToken[parentTokenId];
        if (id == 0 || _items[id].status != Status.Initiated) return 0;
        return id;
    }

    function totalSubdivisions() external view returns (uint256) { return _nextId; }

    // -------------------------------------------------------------- internals

    function _mustBeInitiated(uint256 id) internal view returns (Subdivision storage) {
        Subdivision storage s = _items[id];
        if (s.status == Status.None) revert UnknownSubdivision(id);
        if (s.status != Status.Initiated) revert NotInitiated();
        return s;
    }
}
