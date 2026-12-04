// ============================================================================
// OWNER: MOHAMED — CLIENT: NOTIFICATIONS CONTROLLER
// ============================================================================
import Notification from "../models/Notification.js";
import { asyncHandler } from "../utils/asyncHandler.js";

/** List customer notifications and unread count. */
export const listNotifications = asyncHandler(async (req, res) => {
  const scope = { userId: req.user._id, targetRole: "customer" };
  const [notifications, unreadCount] = await Promise.all([
    Notification.find(scope).sort({ createdAt: -1 }).limit(20).lean(),
    Notification.countDocuments({ ...scope, isRead: false }),
  ]);
  res.json({ success: true, data: { notifications, unreadCount } });
});

/** Mark all unread notifications for the customer as read. */
export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const scope = { userId: req.user._id, targetRole: "customer" };
  await Notification.updateMany({ ...scope, isRead: false }, { isRead: true });
  res.json({ success: true, message: "All notifications marked as read" });
});
