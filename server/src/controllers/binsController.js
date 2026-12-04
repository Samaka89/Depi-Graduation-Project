// ============================================================================
// OWNER: HABIBA — CLIENT: BIN REQUEST (Smart Bins Public Directory)
// ============================================================================
import { Bin } from "../models/Operations.js";
import { asyncHandler } from "../utils/asyncHandler.js";

/** List non-inactive smart bins for customer drop-off selection. */
export const listActiveBins = asyncHandler(async (_req, res) => {
  const bins = await Bin.find({ status: { $ne: "Inactive" } })
    .select("code location city fillLevel status wasteType capacity")
    .sort({ city: 1, fillLevel: 1 })
    .lean();
  res.json({ bins });
});
