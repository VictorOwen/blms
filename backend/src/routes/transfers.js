import { Router } from "express";
import { TransferService } from "../services/TransferService.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { ROLES } from "../models/User.js";

export const transfersRouter = Router();

// Seller's FE calls this after a successful on-chain initiateTransfer.
transfersRouter.post("/", requireAuth, async (req, res, next) => {
  try {
    const { transferId, txHash } = req.body ?? {};
    const row = await TransferService.recordInitiated({ transferId, txHash });
    res.status(201).json(row);
  } catch (err) { next(err); }
});

// Any party's FE calls this after their on-chain action to refresh our mirror.
transfersRouter.patch("/:id/sync", requireAuth, async (req, res, next) => {
  try {
    const row = await TransferService.syncFromChain({ id: req.params.id, txHash: req.body?.txHash });
    res.json(row);
  } catch (err) { next(err); }
});

transfersRouter.get("/mine", requireAuth, async (req, res, next) => {
  try { res.json(await TransferService.listMine(req.auth.walletAddress)); }
  catch (err) { next(err); }
});

transfersRouter.get(
  "/pending-gov",
  requireAuth,
  requireRole(ROLES.GOV_OFFICIAL),
  async (_req, res, next) => {
    try { res.json(await TransferService.listPendingForGov()); }
    catch (err) { next(err); }
  }
);

transfersRouter.get("/:id", requireAuth, async (req, res, next) => {
  try { res.json(await TransferService.getById(req.params.id)); }
  catch (err) { next(err); }
});
