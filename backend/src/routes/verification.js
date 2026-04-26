import { Router } from "express";
import { VerificationService } from "../services/VerificationService.js";

// Public — no auth required (per SDD §4.7.3 public user flow).
export const verificationRouter = Router();

verificationRouter.get("/title/:titleNumber", async (req, res, next) => {
  try {
    const result = await VerificationService.verifyByTitleNumber(req.params.titleNumber);
    if (!result.exists) return res.status(404).json({ exists: false });
    res.json(result);
  } catch (err) { next(err); }
});
