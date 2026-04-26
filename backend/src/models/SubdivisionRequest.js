import { DataTypes } from "sequelize";
import { sequelize } from "../config/db.js";
import { SIZE_UNITS } from "./LandParcel.js";

export const SUBDIV_STATUS = ["INITIATED", "EXECUTED", "CANCELLED"];

// Off-chain mirror of SubdivisionContract.Subdivision.
export const SubdivisionRequest = sequelize.define("SubdivisionRequest", {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  subdivisionId: { type: DataTypes.BIGINT, allowNull: false, unique: true },

  parentTokenId: { type: DataTypes.BIGINT, allowNull: false },
  parentNewSize: { type: DataTypes.DECIMAL(20, 4), allowNull: false },

  sellerWallet: { type: DataTypes.STRING(42), allowNull: false },
  buyerWallet: { type: DataTypes.STRING(42), allowNull: false },
  priceWei: { type: DataTypes.DECIMAL(40, 0), defaultValue: "0" },

  newTitleNumber: { type: DataTypes.STRING(50), allowNull: false },
  newSize: { type: DataTypes.DECIMAL(20, 4), allowNull: false },
  newSizeUnit: { type: DataTypes.ENUM(...SIZE_UNITS), allowNull: false, defaultValue: "SQM" },
  newLatitude: { type: DataTypes.DECIMAL(12, 6) },
  newLongitude: { type: DataTypes.DECIMAL(12, 6) },
  newAltitude: { type: DataTypes.DECIMAL(10, 2) },
  newVillage: { type: DataTypes.STRING(100) },
  newDocCid: { type: DataTypes.STRING(120) },

  status: { type: DataTypes.ENUM(...SUBDIV_STATUS), defaultValue: "INITIATED" },
  buyerApproved: { type: DataTypes.BOOLEAN, defaultValue: false },
  govApproved: { type: DataTypes.BOOLEAN, defaultValue: false },

  newTokenId: { type: DataTypes.BIGINT },

  initiatedTxHash: { type: DataTypes.STRING(66) },
  executedTxHash: { type: DataTypes.STRING(66) },
  initiatedAt: { type: DataTypes.DATE },
  executedAt: { type: DataTypes.DATE },
}, {
  tableName: "subdivision_requests",
  indexes: [
    { fields: ["subdivision_id"] },
    { fields: ["parent_token_id"] },
    { fields: ["seller_wallet"] },
    { fields: ["buyer_wallet"] },
    { fields: ["status"] },
  ],
});
