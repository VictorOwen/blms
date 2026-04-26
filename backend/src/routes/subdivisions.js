import { Router } from "express";
import { SubdivisionService } from "../services/SubdivisionService.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { ROLES } from "../models/User.js";

export const subdivisionsRouter = Router();

subdivisionsRouter.post("/", requireAuth, async (req, res, next) => {
  try {
    const { subdivisionId, txHash } = req.body ?? {};
    res.status(201).json(await SubdivisionService.recordInitiated({ subdivisionId, txHash }));
  } catch (err) { next(err); }
});

subdivisionsRouter.patch("/:id/sync", requireAuth, async (req, res, next) => {
  try {
    res.json(await SubdivisionService.syncFromChain({ id: req.params.id, txHash: req.body?.txHash }));
  } catch (err) { next(err); }
});

subdivisionsRouter.get("/mine", requireAuth, async (req, res, next) => {
  try { res.json(await SubdivisionService.listMine(req.auth.walletAddress)); }
  catch (err) { next(err); }
});

subdivisionsRouter.get(
  "/pending-gov",
  requireAuth,
  requireRole(ROLES.GOV_OFFICIAL),
  async (_req, res, next) => {
    try { res.json(await SubdivisionService.listPendingForGov()); }
    catch (err) { next(err); }
  }
);

subdivisionsRouter.get("/:id", requireAuth, async (req, res, next) => {
  try { res.json(await SubdivisionService.getById(req.params.id)); }
  catch (err) { next(err); }
});
