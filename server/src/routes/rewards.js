// ============================================================================
// OWNER: MOHAMED — CLIENT: REWARD ROUTES
// ============================================================================
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { getRewardsSummary, redeemReward } from "../controllers/rewardsController.js";

const router = Router();
router.use(requireAuth);

router.get("/", getRewardsSummary);
router.post("/redeem", redeemReward);

export default router;
