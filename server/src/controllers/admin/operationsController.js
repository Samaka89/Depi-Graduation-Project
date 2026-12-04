// ============================================================================
// ADMIN OPERATIONS CONTROLLER — TEAM OWNERSHIP MAP
//   1. YOUSSEF : ADMIN Bin Requests & Prices (listAdminBinRequests, updateBinPrices, updateBinRequestStatus)
//   2. ZEYAD   : ADMIN Users, Drivers, Factories, Smart Bins (listUsers, updateUserStatus, deleteUser, createCrudController)
// ============================================================================
import User from "../../models/User.js";
import Address from "../../models/Address.js";
import Pickup from "../../models/Pickup.js";
import Notification from "../../models/Notification.js";
import { Driver, BinRequest } from "../../models/Operations.js";
import Pricing, { DEFAULT_BIN_PRICES, getPricingConfig } from "../../models/Pricing.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { buildListFilter } from "../../utils/helpers.js";

const LIMIT = 8;

// ════════════════════════════════════════════════════════════════════════════
// PART 1: YOUSSEF — ADMIN BIN REQUESTS & PRICING
// ════════════════════════════════════════════════════════════════════════════
/** List paginated customer bin requests and active bin unit prices. */
export const listAdminBinRequests = asyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const filter = buildListFilter(req.query, ["requestCode", "binTypes"]);

  const [requests, total, pendingCount, pricing] = await Promise.all([
    BinRequest.find(filter)
      .populate("user", "name email")
      .populate("address")
      .sort({ createdAt: -1 })
      .skip((page - 1) * LIMIT)
      .limit(LIMIT)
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
    meta: { page, total, totalPages: Math.max(Math.ceil(total / LIMIT), 1), pendingCount },
  });
});

/** Update bin unit prices while freezing historical requests without snapshot prices. */
export const updateBinPrices = asyncHandler(async (req, res) => {
  const nextPrices = {};
  for (const key of Object.keys(DEFAULT_BIN_PRICES)) {
    const val = Number(req.body[key]);
    if (Number.isNaN(val) || val < 0 || val > 10000) {
      return res.status(400).json({ message: `Invalid price for ${key}.` });
    }
    nextPrices[key] = Number(val.toFixed(2));
  }

  const { binPrices: prevPrices } = await getPricingConfig();
  const legacyRequests = await BinRequest.find({
    $or: [{ totalPrice: { $exists: false } }, { totalPrice: 0 }, { items: { $size: 0 } }],
  });

  for (const legacy of legacyRequests) {
    const base = legacy.items?.length
      ? legacy.items
      : (legacy.binTypes || []).map((bt) => ({ binType: bt, quantity: 1 }));
    const frozenItems = base.map((it) => ({
      binType: it.binType,
      quantity: it.quantity || 1,
      unitPrice: it.unitPrice > 0 ? it.unitPrice : Number(prevPrices[it.binType] ?? 0),
    }));
    if (frozenItems.length) {
      legacy.items = frozenItems;
      if (!legacy.totalPrice) {
        legacy.totalPrice = Number(
          frozenItems.reduce((s, it) => s + it.quantity * it.unitPrice, 0).toFixed(2)
        );
      }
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
});

/** Update bin request delivery status and notify customer. */
export const updateBinRequestStatus = asyncHandler(async (req, res) => {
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
});

// ════════════════════════════════════════════════════════════════════════════
// PART 2: ZEYAD — ADMIN USERS, DRIVERS, FACTORIES & SMART BINS CRUD
// ════════════════════════════════════════════════════════════════════════════
/** List active fleet drivers for assignment dropdowns. */
export const listActiveDrivers = asyncHandler(async (_req, res) => {
  const drivers = await Driver.find({ status: "active" })
    .select("name vehicleType driverCode phone efficiency")
    .sort({ name: 1 })
    .lean();
  res.json({ success: true, data: drivers });
});

/** List all customer accounts (excluding admins). */
export const listUsers = asyncHandler(async (_req, res) => {
  const users = await User.find({ role: { $ne: "admin" } })
    .select("-passwordHash")
    .sort({ createdAt: -1 });
  res.json({ success: true, data: users });
});

/** Toggle customer account status between active and suspended. */
export const updateUserStatus = asyncHandler(async (req, res) => {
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
});

/** Delete a customer account along with its addresses and pickups. */
export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findOneAndDelete({ _id: req.params.id, role: { $ne: "admin" } });
  if (!user) return res.status(404).json({ message: "User not found." });
  await Promise.all([Address.deleteMany({ user: user._id }), Pickup.deleteMany({ user: user._id })]);
  res.json({ message: "User deleted." });
});

/** Build reusable CRUD controller handlers for operations models (Bin, Driver, Factory). */
export function createCrudController(Model, label) {
  return {
    list: asyncHandler(async (_req, res) => {
      res.json({ success: true, data: await Model.find().sort({ name: 1, createdAt: -1 }).lean() });
    }),
    create: asyncHandler(async (req, res) => {
      res.status(201).json({ success: true, [label]: await Model.create(req.body) });
    }),
    update: asyncHandler(async (req, res) => {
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
    }),
    remove: asyncHandler(async (req, res) => {
      const item = await Model.findByIdAndDelete(req.params.id);
      if (!item) return res.status(404).json({ message: `${label} not found.` });
      res.json({ success: true, message: `${label} deleted.` });
    }),
  };
}
