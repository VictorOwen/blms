// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {ITitleRegistry} from "./interfaces/ITitleRegistry.sol";

/// @title  TransferContract — multi-party approval workflow for land sales.
/// @notice The current owner initiates a transfer; the buyer and a government
///         official must both approve before `executeTransfer` can be called.
///         Execution moves the NFT via TitleRegistry.recordedTransfer with a
///         "SALE" reason tag so the audit trail remains canonical.
///
///         Subdivision is *not* in this contract — it lands in Sprint 3 and
///         will live in a sibling contract that mints a new sub-parcel NFT.
contract TransferContract is AccessControl {
    bytes32 public constant GOV_OFFICIAL_ROLE = keccak256("GOV_OFFICIAL_ROLE");
    bytes32 private constant SALE_REASON       = bytes32("SALE");

    enum Status { None, Initiated, Executed, Cancelled }

    struct Transfer {
        uint256 tokenId;
        address seller;
        address buyer;
        uint256 priceWei;
        bool    buyerApproved;
        bool    govApproved;
        Status  status;
        uint256 createdAt;
        uint256 executedAt;
    }

    ITitleRegistry public immutable registry;

    uint256 private _nextTransferId;
    mapping(uint256 => Transfer) private _transfers;
    mapping(uint256 => uint256)  private _activeTransferOfToken; // tokenId → transferId, 0 if none

    event TransferInitiated(uint256 indexed transferId, uint256 indexed tokenId, address seller, address buyer, uint256 priceWei);
    event TransferApproved (uint256 indexed transferId, address indexed approver, bytes32 role);
    event TransferExecuted (uint256 indexed transferId, uint256 indexed tokenId, address seller, address buyer);
    event TransferCancelled(uint256 indexed transferId, address indexed canceller, bytes32 reason);

    error UnknownTransfer(uint256 transferId);
    error NotSeller();
    error NotBuyer();
    error NotInitiated();
    error AlreadyActive(uint256 tokenId, uint256 existingTransferId);
    error NotApproved();
    error AlreadyApproved();
    error SellerNoLongerOwner();
    error CannotSellToSelf();

    constructor(address registryAddress, address admin) {
        registry = ITitleRegistry(registryAddress);
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(GOV_OFFICIAL_ROLE, admin);
    }

    // -------------------------------------------------------------- lifecycle

    function initiateTransfer(uint256 tokenId, address buyer, uint256 priceWei)
        external
        returns (uint256 transferId)
    {
        if (registry.ownerOf(tokenId) != msg.sender) revert NotSeller();
        if (buyer == msg.sender) revert CannotSellToSelf();
        uint256 active = _activeTransferOfToken[tokenId];
        if (active != 0 && _transfers[active].status == Status.Initiated) {
            revert AlreadyActive(tokenId, active);
        }

        transferId = ++_nextTransferId;
        _transfers[transferId] = Transfer({
            tokenId: tokenId,
            seller: msg.sender,
            buyer: buyer,
            priceWei: priceWei,
            buyerApproved: false,
            govApproved: false,
            status: Status.Initiated,
            createdAt: block.timestamp,
            executedAt: 0
        });
        _activeTransferOfToken[tokenId] = transferId;

        emit TransferInitiated(transferId, tokenId, msg.sender, buyer, priceWei);
    }

    function approveAsBuyer(uint256 transferId) external {
        Transfer storage t = _mustBeInitiated(transferId);
        if (msg.sender != t.buyer) revert NotBuyer();
        if (t.buyerApproved) revert AlreadyApproved();
        t.buyerApproved = true;
        emit TransferApproved(transferId, msg.sender, bytes32("BUYER"));
    }

    function approveAsGovOfficial(uint256 transferId) external onlyRole(GOV_OFFICIAL_ROLE) {
        Transfer storage t = _mustBeInitiated(transferId);
        if (t.govApproved) revert AlreadyApproved();
        t.govApproved = true;
        emit TransferApproved(transferId, msg.sender, GOV_OFFICIAL_ROLE);
    }

    /// @notice Anyone can poke execute once both sides have approved. The
    ///         seller must still own the token at execution time — otherwise
    ///         we revert (covers the case where the title moved via another
    ///         path between initiation and execution).
    function executeTransfer(uint256 transferId) external {
        Transfer storage t = _mustBeInitiated(transferId);
        if (!t.buyerApproved || !t.govApproved) revert NotApproved();
        if (registry.ownerOf(t.tokenId) != t.seller) revert SellerNoLongerOwner();

        t.status = Status.Executed;
        t.executedAt = block.timestamp;
        _activeTransferOfToken[t.tokenId] = 0;

        registry.recordedTransfer(t.tokenId, t.seller, t.buyer, SALE_REASON);

        emit TransferExecuted(transferId, t.tokenId, t.seller, t.buyer);
    }

    /// @notice Either party (or a gov official) can cancel an Initiated transfer.
    function cancelTransfer(uint256 transferId, bytes32 reason) external {
        Transfer storage t = _mustBeInitiated(transferId);
        bool isSeller   = msg.sender == t.seller;
        bool isBuyer    = msg.sender == t.buyer;
        bool isGov      = hasRole(GOV_OFFICIAL_ROLE, msg.sender);
        if (!isSeller && !isBuyer && !isGov) revert NotSeller();

        t.status = Status.Cancelled;
        _activeTransferOfToken[t.tokenId] = 0;
        emit TransferCancelled(transferId, msg.sender, reason);
    }

    // ----------------------------------------------------------------- views

    function getTransfer(uint256 transferId) external view returns (Transfer memory) {
        Transfer memory t = _transfers[transferId];
        if (t.status == Status.None) revert UnknownTransfer(transferId);
        return t;
    }

    function activeTransferOf(uint256 tokenId) external view returns (uint256) {
        uint256 id = _activeTransferOfToken[tokenId];
        if (id == 0 || _transfers[id].status != Status.Initiated) return 0;
        return id;
    }

    function totalTransfers() external view returns (uint256) { return _nextTransferId; }

    // -------------------------------------------------------------- internals

    function _mustBeInitiated(uint256 transferId) internal view returns (Transfer storage) {
        Transfer storage t = _transfers[transferId];
        if (t.status == Status.None) revert UnknownTransfer(transferId);
        if (t.status != Status.Initiated) revert NotInitiated();
        return t;
    }
}
