import { Router } from "express";
import { Bin } from "../models/Operations.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
router.use(requireAuth);

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const bins = await Bin.find({ status: { $ne: "Inactive" } })
      .select("code location city fillLevel status wasteType capacity")
      .sort({ city: 1, fillLevel: 1 })
      .lean();
    res.json({ bins });
  })
);

export default router;
