import { Router } from "express";
import { StatsService } from "../services/StatsService.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { ROLES } from "../models/User.js";

export const statsRouter = Router();

statsRouter.get(
  "/gov",
  requireAuth,
  requireRole(ROLES.GOV_OFFICIAL),
  async (_req, res, next) => {
    try { res.json(await StatsService.govSnapshot()); }
    catch (err) { next(err); }
  }
);
