import { sequelize } from "../config/db.js";
import { User } from "./User.js";
import { LandParcel } from "./LandParcel.js";
import { Transaction } from "./Transaction.js";
import { OwnershipHistory } from "./OwnershipHistory.js";
import { Document } from "./Document.js";
import { Dispute } from "./Dispute.js";
import { SubdivisionRequest } from "./SubdivisionRequest.js";

// Wallet is the identity in this system, so most associations key off
// walletAddress rather than User.id.

User.hasMany(LandParcel, { foreignKey: "ownerWallet", sourceKey: "walletAddress", as: "parcels" });
LandParcel.belongsTo(User, { foreignKey: "ownerWallet", targetKey: "walletAddress", as: "owner" });

LandParcel.hasMany(OwnershipHistory, { foreignKey: "tokenId", sourceKey: "tokenId", as: "history" });
OwnershipHistory.belongsTo(LandParcel, { foreignKey: "tokenId", targetKey: "tokenId", as: "parcel" });

LandParcel.hasMany(Transaction, { foreignKey: "tokenId", sourceKey: "tokenId", as: "transactions" });
Transaction.belongsTo(LandParcel, { foreignKey: "tokenId", targetKey: "tokenId", as: "parcel" });

LandParcel.hasMany(Document, { foreignKey: "parcelId", as: "documents" });
Document.belongsTo(LandParcel, { foreignKey: "parcelId", as: "parcel" });

LandParcel.hasMany(Dispute, { foreignKey: "parcelId", as: "disputes" });
Dispute.belongsTo(LandParcel, { foreignKey: "parcelId", as: "parcel" });

LandParcel.hasMany(SubdivisionRequest, { foreignKey: "parentTokenId", sourceKey: "tokenId", as: "subdivisions" });
SubdivisionRequest.belongsTo(LandParcel, { foreignKey: "parentTokenId", targetKey: "tokenId", as: "parent" });

export { sequelize, User, LandParcel, Transaction, OwnershipHistory, Document, Dispute, SubdivisionRequest };
