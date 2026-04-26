import { Op } from "sequelize";
import { LandParcel } from "../models/LandParcel.js";

const PUBLIC_FIELDS = [
  "titleNumber", "tokenId", "ownerWallet",
  "size", "sizeUnit",
  "latitude", "longitude", "altitude",
  "village", "parish", "subcounty", "county", "district", "block", "plot",
  "documentCid",
  "mintTxHash", "mintBlockNumber", "mintedAt",
];

const lower = (v) => String(v).toLowerCase();

// Public registry browsing — only MINTED parcels are exposed; drafts and
// rejected applications stay private.
export const SearchService = {
  async searchTitles({ titleNumber, owner, village, district, limit = 25, offset = 0 } = {}) {
    const where = { status: "MINTED" };

    if (titleNumber) where.titleNumber = { [Op.like]: `%${titleNumber}%` };
    if (owner)       where.ownerWallet = lower(owner);
    if (village)     where.village = { [Op.like]: `%${village}%` };
    if (district)    where.district = { [Op.like]: `%${district}%` };

    const cap = Math.min(Math.max(Number(limit) || 25, 1), 100);
    const off = Math.max(Number(offset) || 0, 0);

    const { rows, count } = await LandParcel.findAndCountAll({
      where,
      attributes: PUBLIC_FIELDS,
      order: [["minted_at", "DESC"]],
      limit: cap,
      offset: off,
    });
    return { total: count, limit: cap, offset: off, results: rows };
  },
};
