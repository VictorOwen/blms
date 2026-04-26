import { LandParcel } from "../models/LandParcel.js";
import { Transaction } from "../models/Transaction.js";
import { SubdivisionRequest } from "../models/SubdivisionRequest.js";

export const StatsService = {
  async govSnapshot() {
    const [
      pendingTitles,
      mintedTitles,
      rejectedTitles,
      pendingTransfersGov,
      executedTransfers,
      pendingSubdivisionsGov,
      executedSubdivisions,
    ] = await Promise.all([
      LandParcel.count({ where: { status: "DRAFT" } }),
      LandParcel.count({ where: { status: "MINTED" } }),
      LandParcel.count({ where: { status: "REJECTED" } }),
      Transaction.count({ where: { status: "INITIATED", govApproved: false } }),
      Transaction.count({ where: { status: "EXECUTED" } }),
      SubdivisionRequest.count({ where: { status: "INITIATED", govApproved: false } }),
      SubdivisionRequest.count({ where: { status: "EXECUTED" } }),
    ]);

    return {
      pending: {
        titles: pendingTitles,
        transfers: pendingTransfersGov,
        subdivisions: pendingSubdivisionsGov,
      },
      lifetime: {
        mintedTitles,
        rejectedTitles,
        executedTransfers,
        executedSubdivisions,
      },
    };
  },
};
