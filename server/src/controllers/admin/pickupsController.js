// ============================================================================
// OWNER: YOUSSEF — ADMIN: PICKUP REQUESTS CONTROLLER
// ============================================================================
import User from "../../models/User.js";
import Pickup from "../../models/Pickup.js";
import Notification from "../../models/Notification.js";
import RewardTransaction from "../../models/RewardTransaction.js";
import { Driver, Factory } from "../../models/Operations.js";
import Pricing, { getPricingConfig } from "../../models/Pricing.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { buildListFilter, csvCell } from "../../utils/helpers.js";

const LIMIT = 8;

/** List paginated pickup requests with status/search filters and active $/kg rate. */
export const listAdminPickups = asyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const filter = buildListFilter(req.query, ["requestCode", "wasteType", "wasteTypes"]);

  const [pickups, total, pendingCount, pricing] = await Promise.all([
    Pickup.find(filter)
      .populate("user", "name email")
      .populate("address")
      .populate("driverId", "name vehicleType")
      .populate("factoryId", "name")
      .sort({ createdAt: -1 })
      .skip((page - 1) * LIMIT)
      .limit(LIMIT)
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
    meta: { page, total, totalPages: Math.max(Math.ceil(total / LIMIT), 1), pendingCount },
  });
});

/** Update pickup rate per kg for newly completed pickups. */
export const updatePickupRate = asyncHandler(async (req, res) => {
  const rate = Number(req.body.pickupRatePerKg);
  if (Number.isNaN(rate) || rate < 0 || rate > 1000) {
    return res.status(400).json({ message: "Invalid pickup rate per kg." });
  }
  const updated = await Pricing.findOneAndUpdate(
    { key: "default" },
    { $set: { pickupRatePerKg: Number(rate.toFixed(2)) } },
    { upsert: true, new: true }
  ).lean();
  res.json({
    success: true,
    pickupRatePerKg: updated.pickupRatePerKg,
    effectiveFrom: updated.updatedAt,
    message: "Pickup rate updated for newly completed pickups.",
  });
});

/** Export all pickup records as CSV with formula-injection protection. */
export const exportPickupsCsv = asyncHandler(async (_req, res) => {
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
});

/** Get full details for a single pickup request. */
export const getAdminPickup = asyncHandler(async (req, res) => {
  const pickup = await Pickup.findById(req.params.id)
    .populate("user", "name email")
    .populate("address")
    .populate("driverId", "name vehicleType")
    .populate("factoryId", "name")
    .lean();
  if (!pickup) return res.status(404).json({ message: "Pickup not found." });
  res.json({ success: true, data: pickup });
});

/** Assign an active driver and optional recycling factory to a pickup. */
export const assignPickupDriver = asyncHandler(async (req, res) => {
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
});

/** Advance pickup status and calculate completion weight/revenue/CO2 stats. */
export const updatePickupStatus = asyncHandler(async (req, res) => {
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
});

/** Award ECO points for a completed pickup and log reward transaction. */
export const awardPickupPoints = asyncHandler(async (req, res) => {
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
});
