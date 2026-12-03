import { Router } from "express";
import User from "../models/User.js";
import Pickup from "../models/Pickup.js";
import Address from "../models/Address.js";
import Notification from "../models/Notification.js";
import RewardTransaction from "../models/RewardTransaction.js";
import { Bin, Driver, Factory, BinRequest } from "../models/Operations.js";
import Pricing, { DEFAULT_BIN_PRICES, getPricingConfig } from "../models/Pricing.js";
import { requireAdminAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
router.use(requireAdminAuth);

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function csvCell(value) {
  const raw = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

router.get(
  "/notifications",
  asyncHandler(async (req, res) => {
    const scope = { $or: [{ targetRole: "admin" }, { userId: req.admin._id }] };
    const [notifications, unreadCount] = await Promise.all([
      Notification.find(scope).sort({ createdAt: -1 }).limit(20).lean(),
      Notification.countDocuments({ ...scope, isRead: false }),
    ]);
    res.json({ success: true, data: { notifications, unreadCount } });
  })
);

router.patch(
  "/notifications/read-all",
  asyncHandler(async (req, res) => {
    const scope = { $or: [{ targetRole: "admin" }, { userId: req.admin._id }] };
    await Notification.updateMany({ ...scope, isRead: false }, { isRead: true });
    res.json({ success: true, message: "All notifications marked as read" });
  })
);

router.get(
  "/dashboard",
  asyncHandler(async (req, res) => {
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
  })
);

// ── Pickup Requests Management ───────────────────────────
router.get(
  "/pickups",
  asyncHandler(async (req, res) => {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = 8;
    const filter = {};
    if (req.query.status && req.query.status !== "all") {
      filter.status = new RegExp(`^${escapeRegex(req.query.status)}$`, "i");
    }
    if (req.query.search?.trim()) {
      const regex = new RegExp(escapeRegex(req.query.search.trim()), "i");
      filter.$or = [{ requestCode: regex }, { wasteType: regex }, { wasteTypes: regex }];
    }

    const [pickups, total, pendingCount, pricing] = await Promise.all([
      Pickup.find(filter)
        .populate("user", "name email")
        .populate("address")
        .populate("driverId", "name vehicleType")
        .populate("factoryId", "name")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Pickup.countDocuments(filter),
      Pickup.countDocuments({ status: "Pending" }),
      getPricingConfig(),
    ]);

    res.json({
      success: true,
      data: pickups,
      pickupRatePerKg: pricing.pickupRatePerKg,
      rateEffectiveFrom: pricing.updatedAt,
      meta: { page, total, totalPages: Math.max(Math.ceil(total / limit), 1), pendingCount },
    });
  })
);

router.put(
  "/pickup-rate",
  asyncHandler(async (req, res) => {
    const rate = Number(req.body.pickupRatePerKg);
    if (Number.isNaN(rate) || rate < 0 || rate > 1000) {
      return res.status(400).json({ message: "Invalid pickup rate per kg." });
    }
    const cleanRate = Number(rate.toFixed(2));
    const updated = await Pricing.findOneAndUpdate(
      { key: "default" },
      { $set: { pickupRatePerKg: cleanRate } },
      { upsert: true, new: true }
    ).lean();
    res.json({
      success: true,
      pickupRatePerKg: updated.pickupRatePerKg,
      effectiveFrom: updated.updatedAt,
      message: "Pickup rate updated for newly completed pickups.",
    });
  })
);

router.get(
  "/pickups/export/csv",
  asyncHandler(async (_req, res) => {
    const pickups = await Pickup.find()
      .populate("user", "name")
      .populate("driverId", "name")
      .sort({ createdAt: -1 })
      .lean();

    const header = "Request ID,Customer,Waste,Weight,Revenue,Status,Driver,Points";
    const rows = pickups.map((p) =>
      [
        p.requestCode,
        p.user?.name || "",
        p.wasteType || p.wasteTypes?.join(" / ") || "",
        p.actualWeightKg || p.estimatedWeightKg,
        p.revenueAmount,
        p.status,
        p.driverId?.name || "Unassigned",
        p.pointsAwarded,
      ]
        .map(csvCell)
        .join(",")
    );

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", 'attachment; filename="pickups.csv"');
    res.send([header, ...rows].join("\n"));
  })
);

router.get(
  "/pickups/:id",
  asyncHandler(async (req, res) => {
    const pickup = await Pickup.findById(req.params.id)
      .populate("user", "name email")
      .populate("address")
      .populate("driverId", "name vehicleType")
      .populate("factoryId", "name")
      .lean();
    if (!pickup) return res.status(404).json({ message: "Pickup not found." });
    res.json({ success: true, data: pickup });
  })
);

router.patch(
  "/pickups/:id/assign",
  asyncHandler(async (req, res) => {
    const { driverId, factoryId } = req.body;
    const pickup = await Pickup.findById(req.params.id);
    if (!pickup) return res.status(404).json({ message: "Pickup not found." });

    const driver = await Driver.findById(driverId);
    if (!driver || driver.status !== "active") {
      return res.status(400).json({ message: "Select an active driver." });
    }

    if (factoryId) {
      const factory = await Factory.findById(factoryId);
      if (!factory) return res.status(404).json({ message: "Factory not found." });
      pickup.factoryId = factory._id;
    }

    pickup.driverId = driver._id;
    pickup.status = "Assigned";
    await pickup.save();

    await Notification.create({
      userId: pickup.user,
      targetRole: "customer",
      title: "Driver Assigned",
      message: `${driver.name} assigned to #${pickup.requestCode}`,
    });

    res.json({ success: true, data: pickup });
  })
);

router.patch(
  "/pickups/:id/status",
  asyncHandler(async (req, res) => {
    const { status, actualWeightKg, revenueAmount } = req.body;
    const pickup = await Pickup.findById(req.params.id);
    if (!pickup) return res.status(404).json({ message: "Pickup not found." });

    pickup.status = status;
    if (status === "Completed") {
      const cfg = await getPricingConfig();
      const kg = Number(actualWeightKg) || pickup.estimatedWeightKg || 0;
      pickup.actualWeightKg = kg;
      pickup.revenueAmount =
        revenueAmount !== undefined && revenueAmount !== ""
          ? Number(revenueAmount)
          : Number((kg * cfg.pickupRatePerKg).toFixed(2));
      pickup.co2SavedKg = Number((kg * 2).toFixed(2));
      await User.findByIdAndUpdate(pickup.user, { $inc: { totalRecycledKg: kg } });
    }
    await pickup.save();

    await Notification.create({
      userId: pickup.user,
      targetRole: "customer",
      title: "Pickup Updated",
      message: `Pickup #${pickup.requestCode} is now ${status}`,
    });

    res.json({ success: true, data: pickup });
  })
);

router.post(
  "/pickups/:id/award-points",
  asyncHandler(async (req, res) => {
    const points = Number(req.body.points);
    if (!points || points < 10 || points > 5000) {
      return res.status(422).json({ message: "Points must be 10 - 5000." });
    }

    const pickup = await Pickup.findById(req.params.id);
    if (!pickup) return res.status(404).json({ message: "Pickup not found." });
    if (pickup.status !== "Completed") {
      return res.status(409).json({ message: "Must be completed and not already awarded." });
    }

    pickup.status = "Awarded";
    pickup.pointsAwarded = points;
    pickup.awardReason = req.body.reason || "Recycling Pickup";
    await pickup.save();

    await User.findByIdAndUpdate(pickup.user, { $inc: { points } });
    await RewardTransaction.create({
      userId: pickup.user,
      type: "earned",
      points,
      title: `Pickup #${pickup.requestCode}`,
      pickupId: pickup._id,
    });
    await Notification.create({
      userId: pickup.user,
      targetRole: "customer",
      title: "ECO Points Awarded",
      message: `You earned +${points} ECO points for Pickup #${pickup.requestCode}!`,
    });

    res.json({ success: true, data: pickup });
  })
);

// ── Bin Requests Management ──────────────────────────────
router.get(
  "/bin-requests",
  asyncHandler(async (req, res) => {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = 8;
    const filter = {};
    if (req.query.status && req.query.status !== "all") {
      filter.status = new RegExp(`^${escapeRegex(req.query.status)}$`, "i");
    }
    if (req.query.search?.trim()) {
      const regex = new RegExp(escapeRegex(req.query.search.trim()), "i");
      filter.$or = [{ requestCode: regex }, { binTypes: regex }];
    }

    const [requests, total, pendingCount, pricing] = await Promise.all([
      BinRequest.find(filter)
        .populate("user", "name email")
        .populate("address")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      BinRequest.countDocuments(filter),
      BinRequest.countDocuments({ status: "Pending" }),
      getPricingConfig(),
    ]);

    res.json({
      success: true,
      data: requests,
      prices: pricing.binPrices,
      priceEffectiveFrom: pricing.updatedAt,
      meta: { page, total, totalPages: Math.max(Math.ceil(total / limit), 1), pendingCount },
    });
  })
);

router.put(
  "/bin-prices",
  asyncHandler(async (req, res) => {
    const nextPrices = {};
    for (const key of Object.keys(DEFAULT_BIN_PRICES)) {
      const val = Number(req.body[key]);
      if (Number.isNaN(val) || val < 0 || val > 10000) {
        return res.status(400).json({ message: `Invalid price for ${key}.` });
      }
      nextPrices[key] = Number(val.toFixed(2));
    }

    // Snapshot previous prices onto any legacy bin requests created before pricing snapshots existed
    const prevCfg = await getPricingConfig();
    const prevPrices = prevCfg.binPrices;
    const legacyRequests = await BinRequest.find({
      $or: [{ totalPrice: { $exists: false } }, { totalPrice: 0 }, { items: { $size: 0 } }],
    });

    for (const legacy of legacyRequests) {
      const frozenItems = (legacy.items?.length ? legacy.items : (legacy.binTypes || []).map((bt) => ({
        binType: bt,
        quantity: 1,
      }))).map((it) => ({
        binType: it.binType,
        quantity: it.quantity || 1,
        unitPrice: it.unitPrice > 0 ? it.unitPrice : Number(prevPrices[it.binType] ?? 0),
      }));
      const frozenTotal = Number(
        frozenItems.reduce((sum, it) => sum + it.quantity * it.unitPrice, 0).toFixed(2)
      );
      if (frozenItems.length) {
        legacy.items = frozenItems;
        if (!legacy.totalPrice) legacy.totalPrice = frozenTotal;
        await legacy.save();
      }
    }

    const updated = await Pricing.findOneAndUpdate(
      { key: "default" },
      { $set: { binPrices: nextPrices } },
      { upsert: true, new: true }
    ).lean();
    res.json({
      success: true,
      data: updated.binPrices,
      effectiveFrom: updated.updatedAt,
      message: "Bin prices updated for new requests only.",
    });
  })
);

router.patch(
  "/bin-requests/:id/status",
  asyncHandler(async (req, res) => {
    const { status, adminNote = "" } = req.body;
    const binRequest = await BinRequest.findById(req.params.id);
    if (!binRequest) return res.status(404).json({ message: "Bin request not found." });

    binRequest.status = status;
    binRequest.adminNote = adminNote;
    await binRequest.save();

    await Notification.create({
      userId: binRequest.user,
      targetRole: "customer",
      title: "Bin Request Updated",
      message: `Bin request #${binRequest.requestCode} marked as ${status}`,
    });

    res.json({ success: true, data: binRequest });
  })
);

router.get(
  "/drivers/active",
  asyncHandler(async (_req, res) => {
    const drivers = await Driver.find({ status: "active" })
      .select("name vehicleType driverCode phone efficiency")
      .sort({ name: 1 })
      .lean();
    res.json({ success: true, data: drivers });
  })
);

router.get(
  "/users",
  asyncHandler(async (_req, res) => {
    const users = await User.find({ role: { $ne: "admin" } })
      .select("-passwordHash")
      .sort({ createdAt: -1 });
    res.json({ success: true, data: users });
  })
);

router.patch(
  "/users/:id/status",
  asyncHandler(async (req, res) => {
    const nextStatus = req.body.status;
    if (!["active", "suspended"].includes(nextStatus)) {
      return res.status(400).json({ message: "Status must be active or suspended." });
    }
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, role: { $ne: "admin" } },
      { $set: { status: nextStatus } },
      { new: true }
    ).select("-passwordHash");
    if (!user) return res.status(404).json({ message: "User not found." });
    res.json({ success: true, data: user, message: `User marked ${nextStatus}.` });
  })
);

router.delete(
  "/users/:id",
  asyncHandler(async (req, res) => {
    const user = await User.findOneAndDelete({ _id: req.params.id, role: { $ne: "admin" } });
    if (!user) return res.status(404).json({ message: "User not found." });
    await Promise.all([Address.deleteMany({ user: user._id }), Pickup.deleteMany({ user: user._id })]);
    res.json({ message: "User deleted." });
  })
);

function mountCrud(path, Model, label) {
  router.get(
    `/${path}`,
    asyncHandler(async (_req, res) => {
      res.json({ success: true, data: await Model.find().sort({ name: 1, createdAt: -1 }).lean() });
    })
  );
  router.post(
    `/${path}`,
    asyncHandler(async (req, res) => {
      res.status(201).json({ success: true, [label]: await Model.create(req.body) });
    })
  );
  router.patch(
    `/${path}/:id`,
    asyncHandler(async (req, res) => {
      const updates = { ...req.body };
      delete updates._id;
      delete updates.__v;
      const item = await Model.findByIdAndUpdate(
        req.params.id,
        { $set: updates },
        { new: true, runValidators: true }
      );
      if (!item) return res.status(404).json({ message: `${label} not found.` });
      res.json({ success: true, [label]: item });
    })
  );
  router.delete(
    `/${path}/:id`,
    asyncHandler(async (req, res) => {
      const item = await Model.findByIdAndDelete(req.params.id);
      if (!item) return res.status(404).json({ message: `${label} not found.` });
      res.json({ success: true, message: `${label} deleted.` });
    })
  );
}

mountCrud("bins", Bin, "bin");
mountCrud("drivers", Driver, "driver");
mountCrud("factories", Factory, "factory");

export default router;
