// ============================================================================
// OWNER: YOUSSEF — ADMIN ENDPOINT GUARD & ROUTER MOUNTS (YOUSSEF / ZEYAD)
// ============================================================================
import { Router } from "express";
import { requireAdminAuth } from "../middleware/auth.js";
import dashboardRoutes from "./admin/dashboard.js";
import pickupRoutes from "./admin/pickups.js";
import operationsRoutes from "./admin/operations.js";

const router = Router();
router.use(requireAdminAuth);

router.use(dashboardRoutes);
router.use(pickupRoutes);
router.use(operationsRoutes);

export default router;
