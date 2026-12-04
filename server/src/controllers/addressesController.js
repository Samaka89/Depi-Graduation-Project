// ============================================================================
// OWNER: HABIBA — CLIENT: MAP & ADDRESSES CONTROLLER
// ============================================================================
import Address from "../models/Address.js";
import { asyncHandler } from "../utils/asyncHandler.js";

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

/** List saved addresses for the signed-in user. */
export const listAddresses = asyncHandler(async (req, res) => {
  const addresses = await Address.find({ user: req.user._id }).sort({
    isDefault: -1,
    createdAt: -1,
  });
  res.json({ addresses });
});

/** Create a new saved address. */
export const createAddress = asyncHandler(async (req, res) => {
  const { nickname, type, street, suite, city, governorate, zip, lat, lng, isDefault } = req.body;
  const cleanStreet = String(street || "").trim();
  if (!cleanStreet) {
    return res.status(400).json({ message: "Street address is required." });
  }
  const cleanNickname = String(nickname || "").trim() || String(type || "Home");
  const numLat = lat === null || lat === undefined || lat === "" ? NaN : Number(lat);
  const numLng = lng === null || lng === undefined || lng === "" ? NaN : Number(lng);
  const address = await Address.create({
    nickname: cleanNickname,
    type,
    street: cleanStreet,
    suite,
    city,
    governorate,
    zip,
    lat: Number.isFinite(numLat) ? numLat : null,
    lng: Number.isFinite(numLng) ? numLng : null,
    isDefault,
    user: req.user._id,
  });
  res.status(201).json({ message: "Address added.", address });
});

/** Update an owned address by ID. */
export const updateAddress = asyncHandler(async (req, res) => {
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
});

/** Delete an owned address by ID. */
export const deleteAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!address) return res.status(404).json({ message: "Address not found." });
  res.json({ message: "Address deleted." });
});
