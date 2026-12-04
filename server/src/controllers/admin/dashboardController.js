// ============================================================================
// ADMIN DASHBOARD & NOTIFICATIONS CONTROLLER
//   1. ZEYAD   (L10–L26) : ADMIN NOTIFICATIONS (listAdminNotifications, markAllAdminNotificationsRead)
//   2. YOUSSEF (L28–end) : ADMIN DASHBOARD KPIs & Charts (getDashboardStats)
// ============================================================================
import User from "../../models/User.js";
import Pickup from "../../models/Pickup.js";
import Notification from "../../models/Notification.js";
import { Driver } from "../../models/Operations.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

// ── ZEYAD: ADMIN NOTIFICATIONS ───────────────────────────────────────────────
/** List admin notifications and unread count. */
export const listAdminNotifications = asyncHandler(async (req, res) => {
  const scope = { $or: [{ targetRole: "admin" }, { userId: req.admin._id }] };
  const [notifications, unreadCount] = await Promise.all([
    Notification.find(scope).sort({ createdAt: -1 }).limit(20).lean(),
    Notification.countDocuments({ ...scope, isRead: false }),
  ]);
  res.json({ success: true, data: { notifications, unreadCount } });
});

/** Mark all unread admin notifications as read. */
export const markAllAdminNotificationsRead = asyncHandler(async (req, res) => {
  const scope = { $or: [{ targetRole: "admin" }, { userId: req.admin._id }] };
  await Notification.updateMany({ ...scope, isRead: false }, { isRead: true });
  res.json({ success: true, message: "All notifications marked as read" });
});

// ── YOUSSEF: ADMIN DASHBOARD ─────────────────────────────────────────────────
/** Compute admin dashboard KPIs, trends, and waste breakdown. */
export const getDashboardStats = asyncHandler(async (req, res) => {
  const period = req.query.period || "30d";
  const now = new Date();
  const startDate = new Date();
  if (period === "7d") startDate.setDate(now.getDate() - 7);
  else if (period === "12m") startDate.setMonth(now.getMonth() - 12);
  else startDate.setDate(now.getDate() - 30);

  const [totalUsers, totalDrivers, activeDrivers, pickups] = await Promise.all([
    User.countDocuments({ role: { $ne: "admin" } }),
    Driver.countDocuments(),
    Driver.countDocuments({ status: "active" }),
    Pickup.find()
      .populate("user", "name email")
      .populate("driverId", "name")
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  let totalRevenue = 0;
  let awaitingAssignment = 0;
  let totalWasteKg = 0;
  const trendMap = {};
  const wasteMap = {};

  for (const p of pickups) {
    totalRevenue += p.revenueAmount || 0;
    if (p.status === "Pending") awaitingAssignment += 1;

    if (p.status !== "Cancelled") {
      const kg = p.actualWeightKg || p.estimatedWeightKg || 0;
      const type = p.wasteType || p.wasteTypes?.[0] || "Mixed";
      wasteMap[type] = (wasteMap[type] || 0) + kg;
      totalWasteKg += kg;

      if (new Date(p.createdAt) >= startDate) {
        const day = new Date(p.createdAt).toISOString().slice(0, period === "12m" ? 7 : 10);
        if (!trendMap[day]) trendMap[day] = { date: day, revenue: 0, pickups: 0 };
        trendMap[day].revenue += p.revenueAmount || 0;
        trendMap[day].pickups += 1;
      }
    }
  }

  const trends = Object.values(trendMap).sort((a, b) => a.date.localeCompare(b.date));
  const wasteDistribution = Object.entries(wasteMap).map(([wasteType, kg]) => ({
    wasteType,
    totalKg: Number(kg.toFixed(1)),
    percent: totalWasteKg > 0 ? Math.round((kg / totalWasteKg) * 100) : 0,
  }));

  res.json({
    success: true,
    data: {
      kpis: {
        totalUsers,
        totalPickups: pickups.length,
        totalRevenue: Number(totalRevenue.toFixed(2)),
        activeDrivers,
        totalDrivers,
        awaitingAssignment,
      },
      trends,
      wasteDistribution,
      totalTons: Number((totalWasteKg / 1000).toFixed(2)),
      recentPickups: pickups.slice(0, 5),
    },
  });
});
