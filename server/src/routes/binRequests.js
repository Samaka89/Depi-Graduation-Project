// ============================================================================
// OWNER: HABIBA — CLIENT: BIN REQUEST (CLIENT) ROUTES
// ============================================================================
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  listBinRequests,
  createBinRequest,
  cancelBinRequest,
} from "../controllers/binRequestsController.js";

const router = Router();
router.use(requireAuth);

router.get("/", listBinRequests);
router.post("/", createBinRequest);
router.patch("/:id/cancel", cancelBinRequest);

export default router;
