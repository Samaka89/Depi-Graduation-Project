import { Router } from "express";
import Notification from "../models/Notification.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
router.use(requireAuth);

// Customer notifications only
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const scope = { userId: req.user._id, targetRole: "customer" };
    const [notifications, unreadCount] = await Promise.all([
      Notification.find(scope).sort({ createdAt: -1 }).limit(20).lean(),
      Notification.countDocuments({ ...scope, isRead: false }),
    ]);
    res.json({ success: true, data: { notifications, unreadCount } });
  })
);

router.patch(
  "/read-all",
  asyncHandler(async (req, res) => {
    const scope = { userId: req.user._id, targetRole: "customer" };
    await Notification.updateMany({ ...scope, isRead: false }, { isRead: true });
    res.json({ success: true, message: "All notifications marked as read" });
  })
);

export default router;
