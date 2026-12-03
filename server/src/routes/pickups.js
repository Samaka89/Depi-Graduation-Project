import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  listPickups,
  createPickup,
  getPickup,
  reschedulePickup,
  cancelPickup,
} from "../controllers/pickupsController.js";

const router = Router();
router.use(requireAuth);

router.get("/", listPickups);
router.post("/", createPickup);
router.get("/:id", getPickup);
router.patch("/:id/reschedule", reschedulePickup);
router.patch("/:id/cancel", cancelPickup);

export default router;
