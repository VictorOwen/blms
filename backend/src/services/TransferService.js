import { Op } from "sequelize";
import { Transaction } from "../models/Transaction.js";
import { LandParcel } from "../models/LandParcel.js";
import { OwnershipHistory } from "../models/OwnershipHistory.js";
import { contracts, getProvider } from "../config/chain.js";

// Mirror of TransferContract.Status: None=0, Initiated=1, Executed=2, Cancelled=3
const STATUS_BY_CODE = { 0: null, 1: "INITIATED", 2: "EXECUTED", 3: "CANCELLED" };

const lower = (a) => String(a).toLowerCase();
const badRequest = (m) => Object.assign(new Error(m), { status: 400 });
const notFound   = (m) => Object.assign(new Error(m), { status: 404 });

async function readChainTransfer(transferId) {
  const t = await contracts.transfer.getTransfer(transferId);
  return {
    tokenId: t.tokenId.toString(),
    seller: lower(t.seller),
    buyer: lower(t.buyer),
    priceWei: t.priceWei.toString(),
    buyerApproved: t.buyerApproved,
    govApproved: t.govApproved,
    status: STATUS_BY_CODE[Number(t.status)] ?? "INITIATED",
    createdAt: Number(t.createdAt),
    executedAt: Number(t.executedAt),
  };
}

async function getReceipt(txHash) {
  if (!txHash) return null;
  try {
    return await getProvider().getTransactionReceipt(txHash);
  } catch { return null; }
}

async function applyChainState(row, chain) {
  row.status = chain.status;
  row.buyerApproved = chain.buyerApproved;
  row.govApproved = chain.govApproved;
  if (chain.status === "EXECUTED" && !row.executedAt) {
    row.executedAt = chain.executedAt ? new Date(chain.executedAt * 1000) : new Date();
  }
  await row.save();

  if (chain.status === "EXECUTED") {
    // Move ownership in our mirror so MyTitles + lists stay consistent.
    const parcel = await LandParcel.findOne({ where: { tokenId: row.tokenId } });
    if (parcel && parcel.ownerWallet !== row.buyerWallet) {
      parcel.ownerWallet = row.buyerWallet;
      await parcel.save();
    }
    // Append a SALE entry to our off-chain history if missing.
    const existing = await OwnershipHistory.findOne({
      where: { tokenId: row.tokenId, ownerWallet: row.buyerWallet, reason: "SALE" },
    });
    if (!existing) {
      await OwnershipHistory.create({
        tokenId: row.tokenId,
        ownerWallet: row.buyerWallet,
        reason: "SALE",
        recordedAt: row.executedAt ?? new Date(),
        txHash: row.executedTxHash,
      });
    }
  }
}

export const TransferService = {
  /** Record a freshly-initiated transfer reported by the FE after the on-chain tx. */
  async recordInitiated({ transferId, txHash }) {
    if (!transferId) throw badRequest("transferId required");
    const existing = await Transaction.findOne({ where: { transferId } });
    if (existing) return existing; // idempotent

    const chain = await readChainTransfer(transferId);
    const receipt = await getReceipt(txHash);

    return Transaction.create({
      transferId,
      tokenId: chain.tokenId,
      sellerWallet: chain.seller,
      buyerWallet: chain.buyer,
      priceWei: chain.priceWei,
      status: chain.status,
      buyerApproved: chain.buyerApproved,
      govApproved: chain.govApproved,
      initiatedTxHash: txHash ?? null,
      initiatedAt: chain.createdAt ? new Date(chain.createdAt * 1000) : new Date(),
      executedAt: chain.executedAt ? new Date(chain.executedAt * 1000) : null,
    });
  },

  /** Re-read the on-chain transfer and update the mirror. FE calls after each user action. */
  async syncFromChain({ id, txHash }) {
    const row = await Transaction.findByPk(id);
    if (!row) throw notFound("Transfer not found");
    const chain = await readChainTransfer(row.transferId);

    if (chain.status === "EXECUTED" && txHash && !row.executedTxHash) {
      row.executedTxHash = txHash;
    }
    await applyChainState(row, chain);
    return row;
  },

  async listMine(wallet) {
    const w = lower(wallet);
    return Transaction.findAll({
      where: { [Op.or]: [{ sellerWallet: w }, { buyerWallet: w }] },
      order: [["created_at", "DESC"]],
    });
  },

  async listPendingForGov() {
    return Transaction.findAll({
      where: { status: "INITIATED", govApproved: false },
      order: [["created_at", "ASC"]],
    });
  },

  async getById(id) {
    const row = await Transaction.findByPk(id);
    if (!row) throw notFound("Transfer not found");
    return row;
  },
};
