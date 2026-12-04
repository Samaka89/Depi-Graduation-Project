import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: "" },
    passwordHash: { type: String, required: true, select: false },
    points: { type: Number, default: 0, min: 0 },
    totalRecycledKg: { type: Number, default: 0 },
    role: { type: String, enum: ["user", "customer", "admin"], default: "user" },
    status: { type: String, enum: ["active", "suspended", "pending"], default: "active" },
    isVerified: { type: Boolean, default: true },
    emailVerifyCode: { type: String, default: null, select: false },
    emailVerifyExpires: { type: Date, default: null, select: false },
    pendingEmail: { type: String, default: null, lowercase: true, trim: true },
    pendingEmailCode: { type: String, default: null, select: false },
    pendingEmailExpires: { type: Date, default: null, select: false },
    tokenVersion: { type: Number, default: 0 },
    passwordChangedAt: { type: Date, default: null },
    resetPasswordToken: { type: String, default: null, select: false },
    resetPasswordExpires: { type: Date, default: null, select: false },
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
