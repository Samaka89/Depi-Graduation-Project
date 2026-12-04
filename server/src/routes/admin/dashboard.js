// ============================================================================
// ZEYAD (Admin Notifications) & YOUSSEF (Admin Dashboard)
// ============================================================================
import { Router } from "express";
import {
  listAdminNotifications,
  markAllAdminNotificationsRead,
  getDashboardStats,
} from "../../controllers/admin/dashboardController.js";

const router = Router();

router.get("/notifications", listAdminNotifications);
router.patch("/notifications/read-all", markAllAdminNotificationsRead);
router.get("/dashboard", getDashboardStats);

export default router;
