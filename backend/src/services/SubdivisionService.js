import { Op } from "sequelize";
import { SubdivisionRequest } from "../models/SubdivisionRequest.js";
import { LandParcel } from "../models/LandParcel.js";
import { OwnershipHistory } from "../models/OwnershipHistory.js";
import { contracts, getProvider } from "../config/chain.js";

const SIZE_UNITS = ["SQM", "HECTARES", "ACRES"];
const STATUS_BY_CODE = { 0: null, 1: "INITIATED", 2: "EXECUTED", 3: "CANCELLED" };

const lower = (a) => String(a).toLowerCase();
const badRequest = (m) => Object.assign(new Error(m), { status: 400 });
const notFound   = (m) => Object.assign(new Error(m), { status: 404 });

async function readChainSubdivision(subdivisionId) {
  const s = await contracts.subdivision.getSubdivision(subdivisionId);
  return {
    parentTokenId: s.parentTokenId.toString(),
    parentNewSize: s.parentNewSize.toString(),
    seller: lower(s.seller),
    buyer: lower(s.buyer),
    priceWei: s.priceWei.toString(),
    newTitleNumber: s.newTitleNumber,
    newSize: s.newSize.toString(),
    newSizeUnit: SIZE_UNITS[Number(s.newSizeUnit)] ?? "SQM",
    newLatitude: s.newLatitude.toString(),
    newLongitude: s.newLongitude.toString(),
    newAltitude: s.newAltitude.toString(),
    newVillage: s.newVillage,
    newDocCid: s.newDocCid,
    buyerApproved: s.buyerApproved,
    govApproved: s.govApproved,
    status: STATUS_BY_CODE[Number(s.status)] ?? "INITIATED",
    createdAt: Number(s.createdAt),
    executedAt: Number(s.executedAt),
    newTokenId: s.newTokenId.toString(),
  };
}

async function getReceipt(txHash) {
  if (!txHash) return null;
  try { return await getProvider().getTransactionReceipt(txHash); } catch { return null; }
}

function scaledToDecimal(scaled) {
  // contract uses 1e6 scale on lat/lng/alt
  if (scaled === "0") return null;
  const n = Number(scaled) / 1_000_000;
  return Number.isFinite(n) ? n : null;
}

async function applyChainState(row, chain) {
  row.status = chain.status;
  row.buyerApproved = chain.buyerApproved;
  row.govApproved = chain.govApproved;
  if (chain.status === "EXECUTED" && !row.executedAt) {
    row.executedAt = chain.executedAt ? new Date(chain.executedAt * 1000) : new Date();
    row.newTokenId = chain.newTokenId !== "0" ? chain.newTokenId : null;
  }
  await row.save();

  if (chain.status === "EXECUTED" && row.newTokenId) {
    // Mirror: shrink the parent in our DB.
    const parent = await LandParcel.findOne({ where: { tokenId: row.parentTokenId } });
    if (parent) {
      parent.size = row.parentNewSize;
      await parent.save();
      await OwnershipHistory.create({
        tokenId: row.parentTokenId,
        ownerWallet: parent.ownerWallet,
        reason: "SUBDIVISION_OUT",
        recordedAt: row.executedAt ?? new Date(),
        txHash: row.executedTxHash,
      });
    }

    // Mirror: create the new sub-parcel parcel row (status MINTED).
    const exists = await LandParcel.findOne({ where: { tokenId: row.newTokenId } });
    if (!exists) {
      await LandParcel.create({
        titleNumber: row.newTitleNumber,
        tokenId: row.newTokenId,
        ownerWallet: row.buyerWallet,
        size: row.newSize,
        sizeUnit: row.newSizeUnit,
        latitude: row.newLatitude,
        longitude: row.newLongitude,
        altitude: row.newAltitude,
        village: row.newVillage,
        district: parent?.district ?? "Wakiso",
        documentCid: row.newDocCid,
        status: "MINTED",
        mintTxHash: row.executedTxHash,
        mintedAt: row.executedAt ?? new Date(),
      });
      await OwnershipHistory.create({
        tokenId: row.newTokenId,
        ownerWallet: row.buyerWallet,
        reason: "SUBDIVISION_IN",
        recordedAt: row.executedAt ?? new Date(),
        txHash: row.executedTxHash,
      });
    }
  }
}

export const SubdivisionService = {
  async recordInitiated({ subdivisionId, txHash }) {
    if (!subdivisionId) throw badRequest("subdivisionId required");
    const existing = await SubdivisionRequest.findOne({ where: { subdivisionId } });
    if (existing) return existing;

    const chain = await readChainSubdivision(subdivisionId);
    return SubdivisionRequest.create({
      subdivisionId,
      parentTokenId: chain.parentTokenId,
      parentNewSize: chain.parentNewSize,
      sellerWallet: chain.seller,
      buyerWallet: chain.buyer,
      priceWei: chain.priceWei,
      newTitleNumber: chain.newTitleNumber,
      newSize: chain.newSize,
      newSizeUnit: chain.newSizeUnit,
      newLatitude: scaledToDecimal(chain.newLatitude),
      newLongitude: scaledToDecimal(chain.newLongitude),
      newAltitude: scaledToDecimal(chain.newAltitude),
      newVillage: chain.newVillage,
      newDocCid: chain.newDocCid,
      status: chain.status,
      buyerApproved: chain.buyerApproved,
      govApproved: chain.govApproved,
      initiatedTxHash: txHash ?? null,
      initiatedAt: chain.createdAt ? new Date(chain.createdAt * 1000) : new Date(),
    });
  },

  async syncFromChain({ id, txHash }) {
    const row = await SubdivisionRequest.findByPk(id);
    if (!row) throw notFound("Subdivision not found");
    const chain = await readChainSubdivision(row.subdivisionId);
    if (chain.status === "EXECUTED" && txHash && !row.executedTxHash) {
      row.executedTxHash = txHash;
    }
    await applyChainState(row, chain);
    return row;
  },

  async listMine(wallet) {
    const w = lower(wallet);
    return SubdivisionRequest.findAll({
      where: { [Op.or]: [{ sellerWallet: w }, { buyerWallet: w }] },
      order: [["created_at", "DESC"]],
    });
  },

  async listPendingForGov() {
    return SubdivisionRequest.findAll({
      where: { status: "INITIATED", govApproved: false },
      order: [["created_at", "ASC"]],
    });
  },

  async getById(id) {
    const row = await SubdivisionRequest.findByPk(id);
    if (!row) throw notFound("Subdivision not found");
    return row;
  },
};
