import { Router } from "express";
import { BinRequest } from "../models/Operations.js";
import Address from "../models/Address.js";
import Notification from "../models/Notification.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
router.use(requireAuth);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const requests = await BinRequest.find({ user: req.user._id })
      .populate("address")
      .sort({ createdAt: -1 });
    res.json({ requests });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const { address, binTypes, deliveryDate, deliveryTime, notes } = req.body;
    if (!address || !Array.isArray(binTypes) || !binTypes.length || !deliveryDate || !deliveryTime) {
      return res
        .status(400)
        .json({ message: "Address, bin type, delivery date and time are required." });
    }
    const owned = await Address.findOne({ _id: address, user: req.user._id });
    if (!owned) {
      return res.status(400).json({ message: "Choose one of your saved addresses." });
    }

    const request = await BinRequest.create({
      user: req.user._id,
      address,
      addressSnapshot: { street: owned.street, city: owned.city },
      binTypes,
      deliveryDate,
      deliveryTime,
      notes,
    });

    await Notification.create({
      targetRole: "admin",
      title: "New Bin Request",
      message: `${req.user.name} requested bins (#${request.requestCode}).`,
      link: "/admin/bin-requests",
    });

    res.status(201).json({ request, message: "Bin request submitted." });
  })
);

export default router;
