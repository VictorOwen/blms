import { DataTypes } from "sequelize";
import { sequelize } from "../config/db.js";

export const OwnershipHistory = sequelize.define("OwnershipHistory", {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  tokenId: { type: DataTypes.BIGINT, allowNull: false },
  ownerWallet: { type: DataTypes.STRING(42), allowNull: false },
  reason: { type: DataTypes.STRING(32), allowNull: false }, // MINT | SALE | SUBDIVISION
  recordedAt: { type: DataTypes.DATE, allowNull: false },
  txHash: { type: DataTypes.STRING(66) },
  blockNumber: { type: DataTypes.BIGINT },
}, {
  tableName: "ownership_history",
  indexes: [
    { fields: ["token_id"] },
    { fields: ["owner_wallet"] },
  ],
});
