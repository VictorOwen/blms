import { DataTypes } from "sequelize";
import { sequelize } from "../config/db.js";

// Capture-only per project scope (resolution is out of scope, see SDD §1.6).
export const Dispute = sequelize.define("Dispute", {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  parcelId: { type: DataTypes.UUID, allowNull: false },
  raisedByWallet: { type: DataTypes.STRING(42), allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: false },
  status: { type: DataTypes.ENUM("OPEN", "ACKNOWLEDGED"), defaultValue: "OPEN" },
}, {
  tableName: "disputes",
});
