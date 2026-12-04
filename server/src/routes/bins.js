// ============================================================================
// OWNER: HABIBA — CLIENT: BIN REQUEST (Smart Bins Route)
// ============================================================================
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { listActiveBins } from "../controllers/binsController.js";

const router = Router();
router.use(requireAuth);

router.get("/", listActiveBins);

export default router;
