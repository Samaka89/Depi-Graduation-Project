import mongoose from "mongoose";

const pickupSchema = new mongoose.Schema(
  {
    requestCode: {
      type: String,
      unique: true,
      default: () => `GE-${Math.floor(1000 + Math.random() * 9000)}`,
    },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    address: { type: mongoose.Schema.Types.ObjectId, ref: "Address", default: null },
    addressSnapshot: {
      street: { type: String, default: "" },
      city: { type: String, default: "" },
      zipCode: { type: String, default: "" },
    },
    wasteTypes: [{ type: String }],
    wasteType: { type: String, default: "" },
    estimatedWeightKg: { type: Number, default: 10 },
    actualWeightKg: { type: Number, default: 0 },
    revenueAmount: { type: Number, default: 0 },
    co2SavedKg: { type: Number, default: 0 },
    pickupDate: { type: Date, required: true },
    pickupTime: { type: String, default: "Morning" },
    instructions: { type: String, maxlength: 500, default: "" },
    status: {
      type: String,
      enum: ["Pending", "Confirmed", "Assigned", "In Progress", "Completed", "Awarded", "Cancelled"],
      default: "Pending",
    },
    driverId: { type: mongoose.Schema.Types.ObjectId, ref: "Driver", default: null },
    factoryId: { type: mongoose.Schema.Types.ObjectId, ref: "Factory", default: null },
    pointsAwarded: { type: Number, default: 0 },
    awardReason: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model("Pickup", pickupSchema);
