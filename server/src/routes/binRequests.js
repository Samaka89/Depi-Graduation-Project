import { Router } from "express";
import { BinRequest } from "../models/Operations.js";
import Address from "../models/Address.js";
import Notification from "../models/Notification.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const BIN_PRICES = {
  Small: 10,
  Medium: 18,
  Large: 25,
  Smart: 45,
};

const router = Router();
router.use(requireAuth);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const requests = await BinRequest.find({ user: req.user._id })
      .populate("address")
      .sort({ createdAt: -1 });
    res.json({ requests, prices: BIN_PRICES });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const { address, binTypes, items, deliveryDate, deliveryTime, notes } = req.body;

    // Normalize either items ([{ binType, quantity }]) or legacy binTypes (["Small", ...])
    const normalizedItems = [];
    if (Array.isArray(items) && items.length) {
      for (const it of items) {
        if (!BIN_PRICES[it.binType]) continue;
        const qty = Math.min(Math.max(Math.round(Number(it.quantity) || 0), 0), 50);
        if (qty > 0) {
          normalizedItems.push({
            binType: it.binType,
            quantity: qty,
            unitPrice: BIN_PRICES[it.binType],
          });
        }
      }
    } else if (Array.isArray(binTypes) && binTypes.length) {
      for (const bt of binTypes) {
        if (BIN_PRICES[bt]) {
          normalizedItems.push({ binType: bt, quantity: 1, unitPrice: BIN_PRICES[bt] });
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

    const totalPrice = normalizedItems.reduce((sum, x) => sum + x.quantity * x.unitPrice, 0);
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
  })
);

export default router;
