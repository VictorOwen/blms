import { Router } from "express";
import { AuthService } from "../services/AuthService.js";
import { requireAuth } from "../middleware/auth.js";

export const authRouter = Router();

authRouter.post("/nonce", async (req, res, next) => {
  try {
    const { walletAddress } = req.body ?? {};
    const result = await AuthService.issueNonce(walletAddress);
    res.json(result);
  } catch (err) { next(err); }
});

authRouter.post("/verify", async (req, res, next) => {
  try {
    const { walletAddress, signature } = req.body ?? {};
    const result = await AuthService.verifySignature({ walletAddress, signature });
    res.json(result);
  } catch (err) { next(err); }
});

authRouter.get("/me", requireAuth, async (req, res, next) => {
  try {
    const me = await AuthService.getMe(req.auth.walletAddress);
    if (!me) return res.status(404).json({ error: "User not found" });
    res.json(me);
  } catch (err) { next(err); }
});
