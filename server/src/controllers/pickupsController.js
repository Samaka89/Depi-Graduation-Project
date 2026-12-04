// ============================================================================
// OWNER: SAMA — CLIENT: PICK UP & PICK UP HISTORY CONTROLLER
// ============================================================================
import Pickup from "../models/Pickup.js";
import Address from "../models/Address.js";
import Notification from "../models/Notification.js";
import { asyncHandler } from "../utils/asyncHandler.js";

/** List pickup requests for the authenticated customer. */
export const listPickups = asyncHandler(async (req, res) => {
  const pickups = await Pickup.find({ user: req.user._id })
    .populate("address")
    .populate("driverId", "name vehicleType")
    .sort({ createdAt: -1 });
  res.json({ pickups });
});

/** Schedule a new pickup request and notify admins. */
export const createPickup = asyncHandler(async (req, res) => {
  const { address, wasteTypes, pickupDate, pickupTime, instructions, estimatedWeightKg } = req.body;
  if (!address || !Array.isArray(wasteTypes) || !wasteTypes.length || !pickupDate || !pickupTime) {
    return res.status(400).json({ message: "Address, waste type, date and time are required." });
  }
  const ownedAddress = await Address.findOne({ _id: address, user: req.user._id });
  if (!ownedAddress) {
    return res.status(400).json({ message: "Please choose one of your saved addresses." });
  }
  if (new Date(pickupDate) < new Date(new Date().toDateString())) {
    return res.status(400).json({ message: "Pickup date cannot be in the past." });
  }

  const safeWeight = Math.min(Math.max(Number(estimatedWeightKg) || 10, 1), 1000);

  const pickup = await Pickup.create({
    user: req.user._id,
    address,
    addressSnapshot: {
      street: ownedAddress.street,
      city: ownedAddress.city,
      zipCode: ownedAddress.zip || "",
    },
    wasteTypes,
    wasteType: wasteTypes[0] || "Mixed",
    estimatedWeightKg: safeWeight,
    pickupDate,
    pickupTime,
    instructions,
  });

  await Notification.create({
    targetRole: "admin",
    title: "New Pickup Request",
    message: `${req.user.name} scheduled #${pickup.requestCode} (${wasteTypes.join(", ")}).`,
    link: "/admin/pickups",
  });

  res.status(201).json({ message: "Pickup request submitted.", pickup });
});

/** Get a single customer pickup by ID. */
export const getPickup = asyncHandler(async (req, res) => {
  const pickup = await Pickup.findOne({ _id: req.params.id, user: req.user._id }).populate("address");
  if (!pickup) return res.status(404).json({ message: "Request not found." });
  res.json({ pickup });
});

/** Reschedule a pending/confirmed pickup. */
export const reschedulePickup = asyncHandler(async (req, res) => {
  const { pickupDate, pickupTime, instructions } = req.body;
  const pickup = await Pickup.findOne({ _id: req.params.id, user: req.user._id });
  if (!pickup) return res.status(404).json({ message: "Request not found." });
  if (!["Pending", "Confirmed"].includes(pickup.status)) {
    return res.status(400).json({ message: "Only pending requests can be rescheduled." });
  }
  if (!pickupDate || new Date(pickupDate) < new Date(new Date().toDateString())) {
    return res.status(400).json({ message: "Choose today or a future pickup date." });
  }
  pickup.pickupDate = pickupDate;
  if (pickupTime) pickup.pickupTime = pickupTime;
  if (instructions !== undefined) pickup.instructions = String(instructions).slice(0, 500);
  await pickup.save();
  res.json({ message: "Pickup rescheduled.", pickup });
});

/** Cancel a pending/confirmed pickup. */
export const cancelPickup = asyncHandler(async (req, res) => {
  const pickup = await Pickup.findOne({ _id: req.params.id, user: req.user._id });
  if (!pickup) return res.status(404).json({ message: "Request not found." });
  if (!["Pending", "Confirmed"].includes(pickup.status)) {
    return res.status(400).json({ message: "This request can no longer be cancelled." });
  }
  pickup.status = "Cancelled";
  await pickup.save();
  res.json({ message: "Request cancelled.", pickup });
});
