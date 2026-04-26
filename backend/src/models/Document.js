import { DataTypes } from "sequelize";
import { sequelize } from "../config/db.js";

export const Document = sequelize.define("Document", {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  cid: { type: DataTypes.STRING(100), allowNull: false, unique: true },
  fileName: { type: DataTypes.STRING(255), allowNull: false },
  mimeType: { type: DataTypes.STRING(120) },
  sizeBytes: { type: DataTypes.BIGINT },
  uploadedByWallet: { type: DataTypes.STRING(42) },
  parcelId: { type: DataTypes.UUID }, // FK → land_parcels, nullable for pre-mint uploads
}, {
  tableName: "documents",
  indexes: [{ fields: ["cid"] }, { fields: ["parcel_id"] }],
});
