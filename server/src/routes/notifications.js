// ============================================================================
// OWNER: MOHAMED — CLIENT: NOTIFICATIONS ROUTES
// ============================================================================
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  listNotifications,
  markAllNotificationsRead,
} from "../controllers/notificationsController.js";

const router = Router();
router.use(requireAuth);

router.get("/", listNotifications);
router.patch("/read-all", markAllNotificationsRead);

export default router;
