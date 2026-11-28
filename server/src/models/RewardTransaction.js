import mongoose from "mongoose";

const rewardTransactionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ["earned", "redeemed"], required: true },
    points: { type: Number, required: true },
    title: { type: String, required: true },
    reason: { type: String, default: "" },
    voucherCode: { type: String, default: "" },
    pickupId: { type: mongoose.Schema.Types.ObjectId, ref: "Pickup", default: null },
  },
  { timestamps: true }
);

export default mongoose.model("RewardTransaction", rewardTransactionSchema);
