import { LandParcel, SIZE_UNITS } from "../models/LandParcel.js";
import { User } from "../models/User.js";
import { sha256OfFile } from "../middleware/upload.js";

const UNIT_SET = new Set(SIZE_UNITS);

function toLower(addr) { return String(addr).toLowerCase(); }

function badRequest(msg) {
  return Object.assign(new Error(msg), { status: 400 });
}

function notFound(msg) {
  return Object.assign(new Error(msg), { status: 404 });
}

export const TitleService = {
  /** Land owner submits a draft title application + supporting document. */
  async createDraft({ ownerWallet, body, file }) {
    if (!file) throw badRequest("Supporting document is required");
    if (!body?.titleNumber) throw badRequest("titleNumber is required");
    if (!body?.size) throw badRequest("size is required");
    if (!UNIT_SET.has(body.sizeUnit)) throw badRequest(`sizeUnit must be one of ${[...UNIT_SET].join(", ")}`);

    const exists = await LandParcel.findOne({ where: { titleNumber: body.titleNumber } });
    if (exists) throw badRequest(`titleNumber "${body.titleNumber}" is already submitted or minted`);

    const cid = `local:${sha256OfFile(file.path)}`;

    const parcel = await LandParcel.create({
      titleNumber: body.titleNumber,
      ownerWallet: toLower(ownerWallet),
      size: body.size,
      sizeUnit: body.sizeUnit,
      latitude: body.latitude || null,
      longitude: body.longitude || null,
      altitude: body.altitude || null,
      village: body.village || null,
      parish: body.parish || null,
      subcounty: body.subcounty || null,
      county: body.county || null,
      district: body.district || "Wakiso",
      block: body.block || null,
      plot: body.plot || null,
      documentCid: cid,
      documentFilename: file.originalname,
      documentLocalPath: file.path,
      documentMimeType: file.mimetype,
      documentSizeBytes: file.size,
      status: "DRAFT",
    });
    return parcel;
  },

  async listMine(ownerWallet) {
    return LandParcel.findAll({
      where: { ownerWallet: toLower(ownerWallet) },
      order: [["created_at", "DESC"]],
    });
  },

  async listPending() {
    return LandParcel.findAll({
      where: { status: "DRAFT" },
      order: [["created_at", "ASC"]],
    });
  },

  async getById(id) {
    const parcel = await LandParcel.findByPk(id);
    if (!parcel) throw notFound("Title not found");
    return parcel;
  },

  /** Gov official rejects a draft with an optional reason. */
  async reject({ id, reviewedByWallet, reason }) {
    const parcel = await this.getById(id);
    if (parcel.status !== "DRAFT") throw badRequest(`Cannot reject a ${parcel.status} title`);
    parcel.status = "REJECTED";
    parcel.rejectionReason = reason ?? null;
    parcel.reviewedByWallet = toLower(reviewedByWallet);
    parcel.reviewedAt = new Date();
    await parcel.save();
    return parcel;
  },

  /** Frontend reports a successful on-chain mint receipt back to us. */
  async markMinted({ id, reviewedByWallet, tokenId, txHash, blockNumber }) {
    const parcel = await this.getById(id);
    if (parcel.status === "MINTED") return parcel; // idempotent
    if (parcel.status !== "DRAFT") throw badRequest(`Cannot mint a ${parcel.status} title`);
    if (!tokenId) throw badRequest("tokenId is required");
    if (!txHash || !/^0x[a-fA-F0-9]{64}$/.test(txHash)) throw badRequest("Invalid txHash");

    parcel.status = "MINTED";
    parcel.tokenId = tokenId;
    parcel.mintTxHash = txHash;
    parcel.mintBlockNumber = blockNumber ?? null;
    parcel.mintedAt = new Date();
    parcel.reviewedByWallet = toLower(reviewedByWallet);
    parcel.reviewedAt = new Date();
    await parcel.save();
    return parcel;
  },
};
