import { Router } from "express";
import Address from "../models/Address.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
router.use(requireAuth);

const ALLOWED_FIELDS = [
  "nickname",
  "type",
  "street",
  "suite",
  "city",
  "governorate",
  "zip",
  "lat",
  "lng",
  "isDefault",
];

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const addresses = await Address.find({ user: req.user._id }).sort({
      isDefault: -1,
      createdAt: -1,
    });
    res.json({ addresses });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const { nickname, type, street, suite, city, governorate, zip, lat, lng, isDefault } = req.body;
    if (!nickname?.trim() || !street?.trim()) {
      return res.status(400).json({ message: "Address name and street are required." });
    }
    const address = await Address.create({
      nickname,
      type,
      street,
      suite,
      city,
      governorate,
      zip,
      lat: typeof lat === "number" ? lat : null,
      lng: typeof lng === "number" ? lng : null,
      isDefault,
      user: req.user._id,
    });
    res.status(201).json({ message: "Address added.", address });
  })
);

router.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const allowed = {};
    for (const key of ALLOWED_FIELDS) {
      if (req.body[key] !== undefined) allowed[key] = req.body[key];
    }
    const address = await Address.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $set: allowed },
      { new: true, runValidators: true }
    );
    if (!address) return res.status(404).json({ message: "Address not found." });
    res.json({ message: "Address updated.", address });
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const address = await Address.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!address) return res.status(404).json({ message: "Address not found." });
    res.json({ message: "Address deleted." });
  })
);

export default router;
