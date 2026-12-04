// ============================================================================
// OWNER: YOUSSEF — ADMIN: PICKUP REQUESTS ROUTES
// ============================================================================
import { Router } from "express";
import {
  listAdminPickups,
  updatePickupRate,
  exportPickupsCsv,
  getAdminPickup,
  assignPickupDriver,
  updatePickupStatus,
  awardPickupPoints,
} from "../../controllers/admin/pickupsController.js";

const router = Router();

router.get("/pickups", listAdminPickups);
router.put("/pickup-rate", updatePickupRate);
router.get("/pickups/export/csv", exportPickupsCsv);
router.get("/pickups/:id", getAdminPickup);
router.patch("/pickups/:id/assign", assignPickupDriver);
router.patch("/pickups/:id/status", updatePickupStatus);
router.post("/pickups/:id/award-points", awardPickupPoints);

export default router;
