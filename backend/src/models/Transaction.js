import { DataTypes } from "sequelize";
import { sequelize } from "../config/db.js";

export const TX_STATUS = ["INITIATED", "EXECUTED", "CANCELLED"];

// Off-chain mirror of TransferContract state.
export const Transaction = sequelize.define("Transaction", {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  transferId: { type: DataTypes.BIGINT, allowNull: false, unique: true },
  tokenId: { type: DataTypes.BIGINT, allowNull: false },

  sellerWallet: { type: DataTypes.STRING(42), allowNull: false },
  buyerWallet: { type: DataTypes.STRING(42), allowNull: false },
  priceWei: { type: DataTypes.DECIMAL(40, 0), defaultValue: "0" },

  status: { type: DataTypes.ENUM(...TX_STATUS), defaultValue: "INITIATED" },
  buyerApproved: { type: DataTypes.BOOLEAN, defaultValue: false },
  govApproved: { type: DataTypes.BOOLEAN, defaultValue: false },

  initiatedTxHash: { type: DataTypes.STRING(66) },
  executedTxHash: { type: DataTypes.STRING(66) },
  initiatedAt: { type: DataTypes.DATE },
  executedAt: { type: DataTypes.DATE },
}, {
  tableName: "transactions",
  indexes: [
    { fields: ["transfer_id"] },
    { fields: ["token_id"] },
    { fields: ["seller_wallet"] },
    { fields: ["buyer_wallet"] },
    { fields: ["status"] },
  ],
});
