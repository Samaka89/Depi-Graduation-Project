import mongoose from "mongoose";

export const DEFAULT_BIN_PRICES = {
  Small: 10,
  Medium: 18,
  Large: 25,
  Smart: 45,
};

export const DEFAULT_PICKUP_RATE_PER_KG = 1.8;

const pricingSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: "default" },
    binPrices: {
      Small: { type: Number, default: DEFAULT_BIN_PRICES.Small, min: 0 },
      Medium: { type: Number, default: DEFAULT_BIN_PRICES.Medium, min: 0 },
      Large: { type: Number, default: DEFAULT_BIN_PRICES.Large, min: 0 },
      Smart: { type: Number, default: DEFAULT_BIN_PRICES.Smart, min: 0 },
    },
    pickupRatePerKg: { type: Number, default: DEFAULT_PICKUP_RATE_PER_KG, min: 0 },
  },
  { timestamps: true }
);

const Pricing = mongoose.model("Pricing", pricingSchema);

export async function getPricingConfig() {
  let doc = await Pricing.findOne({ key: "default" }).lean();
  if (!doc) {
    doc = await Pricing.create({ key: "default" });
    doc = doc.toObject();
  }
  return {
    binPrices: { ...DEFAULT_BIN_PRICES, ...(doc.binPrices || {}) },
    pickupRatePerKg: Number(doc.pickupRatePerKg ?? DEFAULT_PICKUP_RATE_PER_KG),
    updatedAt: doc.updatedAt || doc.createdAt || new Date(),
  };
}

export default Pricing;
