import { Router } from "express";
import { SearchService } from "../services/SearchService.js";

// Public — anyone can browse the minted-titles registry.
export const searchRouter = Router();

searchRouter.get("/titles", async (req, res, next) => {
  try {
    const result = await SearchService.searchTitles(req.query);
    res.json(result);
  } catch (err) { next(err); }
});
