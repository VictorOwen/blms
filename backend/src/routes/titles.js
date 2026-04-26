import { Router } from "express";
import path from "node:path";
import { TitleService } from "../services/TitleService.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { uploadDocument, UPLOADS_DIR } from "../middleware/upload.js";
import { ROLES } from "../models/User.js";

export const titlesRouter = Router();

// Land owner submits a draft application with a document upload.
titlesRouter.post(
  "/",
  requireAuth,
  uploadDocument.single("document"),
  async (req, res, next) => {
    try {
      const parcel = await TitleService.createDraft({
        ownerWallet: req.auth.walletAddress,
        body: req.body,
        file: req.file,
      });
      res.status(201).json(parcel);
    } catch (err) { next(err); }
  }
);

// Land owner lists their own parcels (drafts + minted).
titlesRouter.get("/mine", requireAuth, async (req, res, next) => {
  try {
    const parcels = await TitleService.listMine(req.auth.walletAddress);
    res.json(parcels);
  } catch (err) { next(err); }
});

// Government official's approval queue.
titlesRouter.get(
  "/pending",
  requireAuth,
  requireRole(ROLES.GOV_OFFICIAL),
  async (_req, res, next) => {
    try { res.json(await TitleService.listPending()); }
    catch (err) { next(err); }
  }
);

titlesRouter.get("/:id", requireAuth, async (req, res, next) => {
  try { res.json(await TitleService.getById(req.params.id)); }
  catch (err) { next(err); }
});

// Gov official records a successful mint after sending the tx via MetaMask.
titlesRouter.patch(
  "/:id/minted",
  requireAuth,
  requireRole(ROLES.GOV_OFFICIAL),
  async (req, res, next) => {
    try {
      const updated = await TitleService.markMinted({
        id: req.params.id,
        reviewedByWallet: req.auth.walletAddress,
        tokenId: req.body?.tokenId,
        txHash: req.body?.txHash,
        blockNumber: req.body?.blockNumber,
      });
      res.json(updated);
    } catch (err) { next(err); }
  }
);

// Gov official rejects a draft.
titlesRouter.patch(
  "/:id/reject",
  requireAuth,
  requireRole(ROLES.GOV_OFFICIAL),
  async (req, res, next) => {
    try {
      const updated = await TitleService.reject({
        id: req.params.id,
        reviewedByWallet: req.auth.walletAddress,
        reason: req.body?.reason,
      });
      res.json(updated);
    } catch (err) { next(err); }
  }
);

// Document download — restricted to the owner or any gov official.
titlesRouter.get("/:id/document", requireAuth, async (req, res, next) => {
  try {
    const parcel = await TitleService.getById(req.params.id);
    const isOwner = parcel.ownerWallet === req.auth.walletAddress;
    const isGov = req.auth.role === ROLES.GOV_OFFICIAL;
    if (!isOwner && !isGov) return res.status(403).json({ error: "Forbidden" });

    if (!parcel.documentLocalPath) return res.status(404).json({ error: "No document" });
    const abs = path.resolve(parcel.documentLocalPath);
    if (!abs.startsWith(UPLOADS_DIR)) return res.status(400).json({ error: "Invalid path" });
    res.sendFile(abs);
  } catch (err) { next(err); }
});
