// ============================================================================
// OWNER: HABIBA — CLIENT: BIN REQUEST (CLIENT) CONTROLLER
// ============================================================================
import { BinRequest } from "../models/Operations.js";
import Address from "../models/Address.js";
import Notification from "../models/Notification.js";
import { getPricingConfig } from "../models/Pricing.js";
import { asyncHandler } from "../utils/asyncHandler.js";

/** List bin requests for the current user along with active bin prices. */
export const listBinRequests = asyncHandler(async (req, res) => {
  const [requests, pricing] = await Promise.all([
    BinRequest.find({ user: req.user._id }).populate("address").sort({ createdAt: -1 }),
    getPricingConfig(),
  ]);
  res.json({ requests, prices: pricing.binPrices });
});

/** Submit a new bin request with frozen item unit prices and snapshot total. */
export const createBinRequest = asyncHandler(async (req, res) => {
  const { address, binTypes, items, deliveryDate, deliveryTime, notes } = req.body;
  const { binPrices } = await getPricingConfig();

  const normalizedItems = [];
  if (Array.isArray(items) && items.length) {
    for (const it of items) {
      if (binPrices[it.binType] === undefined) continue;
      const qty = Math.min(Math.max(Math.round(Number(it.quantity) || 0), 0), 50);
      if (qty > 0) {
        normalizedItems.push({
          binType: it.binType,
          quantity: qty,
          unitPrice: Number(binPrices[it.binType]),
        });
      }
    }
  } else if (Array.isArray(binTypes) && binTypes.length) {
    for (const bt of binTypes) {
      if (binPrices[bt] !== undefined) {
        normalizedItems.push({ binType: bt, quantity: 1, unitPrice: Number(binPrices[bt]) });
      }
    }
  }

  if (!address || !normalizedItems.length || !deliveryDate || !deliveryTime) {
    return res
      .status(400)
      .json({ message: "Address, at least one bin with quantity, delivery date and time are required." });
  }
  const owned = await Address.findOne({ _id: address, user: req.user._id });
  if (!owned) {
    return res.status(400).json({ message: "Choose one of your saved addresses." });
  }

  const totalPrice = Number(
    normalizedItems.reduce((sum, x) => sum + x.quantity * x.unitPrice, 0).toFixed(2)
  );
  const summaryTypes = normalizedItems.map((x) => x.binType);

  const request = await BinRequest.create({
    user: req.user._id,
    address,
    addressSnapshot: { street: owned.street, city: owned.city },
    binTypes: summaryTypes,
    items: normalizedItems,
    totalPrice,
    deliveryDate,
    deliveryTime,
    notes,
  });

  await Notification.create({
    targetRole: "admin",
    title: "New Bin Request",
    message: `${req.user.name} requested bins (#${request.requestCode}) · $${totalPrice}.`,
    link: "/admin/bin-requests",
  });

  res.status(201).json({ request, message: "Bin request submitted." });
});

/** Cancel a pending bin request owned by the user. */
export const cancelBinRequest = asyncHandler(async (req, res) => {
  const request = await BinRequest.findOne({ _id: req.params.id, user: req.user._id });
  if (!request) return res.status(404).json({ message: "Bin request not found." });
  if (request.status !== "Pending") {
    return res.status(400).json({ message: "Only pending bin requests can be cancelled." });
  }
  request.status = "Cancelled";
  await request.save();
  res.json({ message: "Bin request cancelled.", request });
});
