// ============================================================================
// OWNER: MOHAMED — CLIENT: REWARD & IMPACT CONTROLLER
// ============================================================================
import crypto from "node:crypto";
import User from "../models/User.js";
import Pickup from "../models/Pickup.js";
import RewardTransaction from "../models/RewardTransaction.js";
import Notification from "../models/Notification.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const CATALOG = [
  {
    id: "voucher-1",
    category: "Grocery",
    title: "50 EGP Eco Grocery Voucher",
    points: 150,
    description: "Valid on organic produce and zero-waste essentials at partner markets.",
  },
  {
    id: "voucher-2",
    category: "Home Kit",
    title: "Free Recycling Bin Kit",
    points: 250,
    description: "Color-coded sorting bags and a reusable tote delivered to your door.",
  },
  {
    id: "voucher-3",
    category: "Lifestyle",
    title: "25% Off Eco Café Pass",
    points: 400,
    description: "Enjoy 25% off drinks when bringing a reusable cup at partner cafés.",
  },
  {
    id: "voucher-4",
    category: "Planet Impact",
    title: "Plant 3 Urban Trees",
    points: 600,
    description: "Sponsor 3 native trees planted in your name with a green certificate.",
  },
  {
    id: "voucher-5",
    category: "Store Credit",
    title: "250 EGP Green Store Credit",
    points: 900,
    description: "Redeem toward home composters, solar lamps, and sustainable gear.",
  },
  {
    id: "voucher-6",
    category: "VIP Perks",
    title: "VIP Annual Green Pass",
    points: 1200,
    description: "Priority pickup windows and +15% bonus ECO points on collections.",
  },
];

/** Get ECO points balance, environmental impact stats, catalog, and transactions. */
export const getRewardsSummary = asyncHandler(async (req, res) => {
  const [transactions, completedStats] = await Promise.all([
    RewardTransaction.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(30).lean(),
    Pickup.aggregate([
      { $match: { user: req.user._id, status: { $in: ["Completed", "Awarded"] } } },
      {
        $group: {
          _id: null,
          completedPickups: { $sum: 1 },
          co2SavedKg: { $sum: "$co2SavedKg" },
          recycledKg: { $sum: "$actualWeightKg" },
        },
      },
    ]),
  ]);

  const stats = completedStats[0] || { completedPickups: 0, co2SavedKg: 0, recycledKg: 0 };
  const totalRecycledKg = req.user.totalRecycledKg || stats.recycledKg || 0;
  const co2SavedKg = Number((stats.co2SavedKg || totalRecycledKg * 2).toFixed(1));

  res.json({
    points: req.user.points || 0,
    totalRecycledKg,
    co2SavedKg,
    completedPickups: stats.completedPickups || 0,
    rewards: CATALOG,
    transactions,
  });
});

/** Redeem a catalog reward atomically using user ECO points. */
export const redeemReward = asyncHandler(async (req, res) => {
  const reward = CATALOG.find((r) => r.id === req.body.rewardId);
  if (!reward) {
    return res.status(404).json({ message: "Reward item not found." });
  }

  const updatedUser = await User.findOneAndUpdate(
    { _id: req.user._id, points: { $gte: reward.points } },
    { $inc: { points: -reward.points } },
    { new: true }
  );

  if (!updatedUser) {
    return res.status(400).json({ message: "Not enough ECO points to redeem this reward." });
  }

  const voucherCode = `ECO-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  const transaction = await RewardTransaction.create({
    userId: req.user._id,
    type: "redeemed",
    points: reward.points,
    title: reward.title,
    reason: reward.description,
    voucherCode,
  });

  await Notification.create({
    userId: req.user._id,
    targetRole: "customer",
    title: "Reward Redeemed",
    message: `Redeemed ${reward.title} (${reward.points} pts). Code: ${voucherCode}`,
    link: "/rewards",
  });

  res.status(201).json({
    message: `Redeemed ${reward.title}! Your voucher code is ${voucherCode}`,
    points: updatedUser.points,
    voucherCode,
    transaction,
  });
});
