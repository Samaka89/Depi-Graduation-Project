import mongoose from "mongoose";

const { Schema, model } = mongoose;

export const Bin = model(
  "Bin",
  new Schema(
    {
      code: { type: String, required: true, unique: true },
      location: { type: String, required: true },
      city: String,
      capacity: { type: Number, default: 100, min: 1 },
      fillLevel: { type: Number, default: 0, min: 0, max: 100 },
      status: {
        type: String,
        enum: ["Active", "Full", "Maintenance", "Inactive"],
        default: "Active",
      },
      wasteType: { type: String, default: "Mixed" },
    },
    { timestamps: true }
  )
);

export const Driver = model(
  "Driver",
  new Schema(
    {
      driverCode: {
        type: String,
        unique: true,
        default: () => `#RE-${Math.floor(1000 + Math.random() * 9000)}`,
      },
      name: { type: String, required: true, trim: true },
      email: { type: String, lowercase: true, trim: true },
      phone: { type: String, default: "" },
      vehicleType: { type: String, default: "EV City-Van" },
      licenseNumber: String,
      status: { type: String, enum: ["active", "suspended", "pending"], default: "active" },
      efficiency: { type: Number, default: 94 },
    },
    { timestamps: true }
  )
);

export const Factory = model(
  "Factory",
  new Schema(
    {
      name: { type: String, required: true },
      contactPerson: String,
      email: String,
      phone: String,
      address: String,
      city: String,
      acceptedMaterials: [String],
      capacityLevel: { type: String, enum: ["low", "medium", "high"], default: "medium" },
      capacityPercent: { type: Number, default: 50 },
      status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
    },
    { timestamps: true }
  )
);

export const BinRequest = model(
  "BinRequest",
  new Schema(
    {
      requestCode: {
        type: String,
        unique: true,
        default: () => `BIN-${Math.floor(100 + Math.random() * 900)}`,
      },
      user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
      address: { type: Schema.Types.ObjectId, ref: "Address", default: null },
      addressSnapshot: {
        street: { type: String, default: "" },
        city: { type: String, default: "" },
      },
      binTypes: [{ type: String }],
      items: [
        {
          binType: { type: String },
          quantity: { type: Number, default: 1, min: 1 },
          unitPrice: { type: Number, default: 0 },
        },
      ],
      totalPrice: { type: Number, default: 0 },
      deliveryDate: { type: Date, required: true },
      deliveryTime: { type: String, default: "Morning" },
      notes: { type: String, default: "", maxlength: 500 },
      adminNote: { type: String, default: "" },
      status: {
        type: String,
        enum: ["Pending", "Approved", "Preparing", "Delivered", "Rejected", "Cancelled"],
        default: "Pending",
      },
    },
    { timestamps: true }
  )
);
