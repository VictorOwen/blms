import { DataTypes } from "sequelize";
import { sequelize } from "../config/db.js";

export const ROLES = Object.freeze({
  LAND_OWNER: "LAND_OWNER",
  GOV_OFFICIAL: "GOV_OFFICIAL",
});

export const User = sequelize.define("User", {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  walletAddress: {
    type: DataTypes.STRING(42),
    unique: true,
    allowNull: false,
    validate: { is: /^0x[a-f0-9]{40}$/ },
    set(v) { this.setDataValue("walletAddress", String(v).toLowerCase()); },
  },
  role: {
    type: DataTypes.ENUM(...Object.values(ROLES)),
    allowNull: false,
    defaultValue: ROLES.LAND_OWNER,
  },
  firstName: { type: DataTypes.STRING(60) },
  lastName: { type: DataTypes.STRING(60) },
  email: { type: DataTypes.STRING(120), validate: { isEmail: true } },
  nin: { type: DataTypes.STRING(20) },

  // SIWE-lite challenge nonce + expiry
  nonce: { type: DataTypes.STRING(64) },
  nonceExpiresAt: { type: DataTypes.DATE },

  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
}, {
  tableName: "users",
  indexes: [{ fields: ["wallet_address"] }],
});
