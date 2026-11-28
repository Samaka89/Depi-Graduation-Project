import dns from "node:dns";
import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Address from "../models/Address.js";
import Pickup from "../models/Pickup.js";
import Notification from "../models/Notification.js";
import RewardTransaction from "../models/RewardTransaction.js";
import { Bin, Driver, Factory, BinRequest } from "../models/Operations.js";

dotenv.config();
dns.setServers(["8.8.8.8", "1.1.1.1"]);

function daysAgo(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

async function seed() {
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
    throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env");
  }

  await mongoose.connect(process.env.MONGODB_URI);

  await Promise.all([
    User.deleteMany({}),
    Address.deleteMany({}),
    Pickup.deleteMany({}),
    Bin.deleteMany({}),
    Driver.deleteMany({}),
    Factory.deleteMany({}),
    BinRequest.deleteMany({}),
    Notification.deleteMany({}),
    RewardTransaction.deleteMany({}),
  ]);

  const adminHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
  const userHash = await bcrypt.hash("Password123", 12);

  const users = await User.insertMany([
    { name: "Admin User", email: process.env.ADMIN_EMAIL, passwordHash: adminHash, role: "admin", status: "active" },
    { name: "Sarah Miller", email: "sarah@greeneco.com", passwordHash: userHash, role: "user", points: 1250, totalRecycledKg: 145 },
    { name: "David Chen", email: "david@greeneco.com", passwordHash: userHash, role: "user", points: 840, totalRecycledKg: 98 },
    { name: "Maya Ahmed", email: "maya@greeneco.com", passwordHash: userHash, role: "user", points: 530, totalRecycledKg: 64 },
    { name: "Nour Ali", email: "nour@greeneco.com", passwordHash: userHash, role: "user", points: 910, totalRecycledKg: 112 },
    { name: "Omar Salem", email: "omar@greeneco.com", passwordHash: userHash, role: "user", points: 410, totalRecycledKg: 49 },
  ]);

  const addresses = await Address.insertMany([
    { user: users[1]._id, nickname: "Home", street: "128 Sustainability Way", city: "Cairo", zip: "11511", isDefault: true },
    { user: users[2]._id, nickname: "Office", street: "45 Solar Blvd", city: "Giza", zip: "12511", isDefault: true },
    { user: users[3]._id, nickname: "Home", street: "12 Green Leaf Ave", city: "Cairo", zip: "11728", isDefault: true },
    { user: users[4]._id, nickname: "Villa", street: "890 Innovation Park", city: "New Cairo", zip: "11835", isDefault: true },
  ]);

  const drivers = await Driver.insertMany([
    { driverCode: "#RE-4012", name: "Marcus Chen", email: "marcus@greeneco.com", phone: "01111002001", vehicleType: "EV City-Van", status: "active", efficiency: 97 },
    { driverCode: "#RE-4018", name: "Sarah Jenkins", email: "sarah.j@greeneco.com", phone: "01111002002", vehicleType: "EV XL-Compact", status: "active", efficiency: 95 },
    { driverCode: "#RE-4025", name: "Roberto Gomez", email: "roberto@greeneco.com", phone: "01111002003", vehicleType: "EV Semi-Hauler", status: "active", efficiency: 93 },
    { driverCode: "#RE-4031", name: "Derrick Rose", email: "derrick@greeneco.com", phone: "01111002004", vehicleType: "Standard Hauler", status: "suspended", efficiency: 82 },
  ]);

  const factories = await Factory.insertMany([
    { name: "EcoCycle Central", address: "14 Industrial Zone, 6th of October", city: "Giza", phone: "0238001100", acceptedMaterials: ["Plastic", "Paper", "Metal"], capacityLevel: "medium", capacityPercent: 64 },
    { name: "GreenPeak Processing", address: "88 Tenth of Ramadan City", city: "Sharqia", phone: "0554102200", acceptedMaterials: ["Plastic", "Glass", "Electronics"], capacityLevel: "low", capacityPercent: 38 },
    { name: "PureFlow Reclaim", address: "22 Badr City Hub", city: "Cairo", phone: "0228603300", acceptedMaterials: ["Paper & Cardboard", "Organic"], capacityLevel: "high", capacityPercent: 85 },
  ]);

  await Bin.insertMany([
    { code: "SB-101", location: "Maadi Grand Mall", city: "Cairo", capacity: 120, fillLevel: 45, status: "Active", wasteType: "Plastics" },
    { code: "SB-102", location: "Zamalek Club Gate", city: "Cairo", capacity: 100, fillLevel: 92, status: "Full", wasteType: "Paper & Cardboard" },
    { code: "SB-103", location: "6th October Hub", city: "Giza", capacity: 150, fillLevel: 20, status: "Active", wasteType: "Metals" },
  ]);

  const pickupRows = [
    ["GE-2070", 1, 0, ["Plastics"], 22, 0, 0, "Pending", null, null, 0, 0],
    ["GE-2069", 2, 1, ["Paper & Cardboard"], 30, 0, 0, "Pending", null, null, 0, 0],
    ["GE-2068", 3, 2, ["Metals"], 18, 0, 0, "Pending", null, null, 0, 1],
    ["GE-2067", 4, 3, ["Plastics"], 26, 0, 0, "Assigned", 0, 0, 0, 1],
    ["GE-2065", 1, 0, ["Glass"], 28, 0, 0, "In Progress", 2, 1, 0, 0],
    ["GE-2063", 1, 0, ["Plastics"], 40, 42, 92.4, "Completed", 0, 0, 0, 0],
    ["GE-2062", 2, 1, ["Paper & Cardboard"], 50, 55, 77.0, "Completed", 1, 2, 0, 2],
    ["GE-2060", 3, 2, ["Plastics"], 45, 48, 105.6, "Awarded", 0, 0, 320, 4],
    ["GE-2059", 4, 3, ["Paper & Cardboard"], 60, 62, 86.8, "Awarded", 2, 2, 380, 6],
    ["GE-2058", 5, 0, ["Metals"], 35, 38, 133.0, "Awarded", 1, 0, 450, 10],
    ["GE-2057", 2, 1, ["Electronics"], 20, 22, 99.0, "Awarded", 0, 1, 410, 14],
    ["GE-2056", 1, 0, ["Plastics"], 55, 58, 127.6, "Awarded", 2, 0, 350, 18],
  ];

  const insertedPickups = await Pickup.insertMany(
    pickupRows.map(([code, uIdx, aIdx, wastes, est, act, rev, status, dIdx, fIdx, pts, age]) => {
      const when = daysAgo(age);
      const addr = addresses[aIdx];
      return {
        requestCode: code,
        user: users[uIdx]._id,
        address: addr._id,
        addressSnapshot: { street: addr.street, city: addr.city, zipCode: addr.zip },
        wasteTypes: wastes,
        wasteType: wastes[0],
        estimatedWeightKg: est,
        actualWeightKg: act,
        revenueAmount: rev,
        co2SavedKg: Number((act * 2).toFixed(1)),
        pickupDate: when,
        pickupTime: age % 2 === 0 ? "Morning" : "Afternoon",
        status,
        driverId: dIdx !== null ? drivers[dIdx]._id : null,
        factoryId: fIdx !== null ? factories[fIdx]._id : null,
        pointsAwarded: pts,
        awardReason: pts > 0 ? `${wastes[0]} Collection` : "",
        createdAt: when,
        updatedAt: when,
      };
    })
  );

  await BinRequest.insertMany([
    { requestCode: "BIN-401", user: users[1]._id, address: addresses[0]._id, addressSnapshot: { street: addresses[0].street, city: addresses[0].city }, binTypes: ["Small", "Smart"], deliveryDate: daysAgo(-2), status: "Pending" },
    { requestCode: "BIN-402", user: users[3]._id, address: addresses[2]._id, addressSnapshot: { street: addresses[2].street, city: addresses[2].city }, binTypes: ["Medium", "Large"], deliveryDate: daysAgo(-1), status: "Pending" },
    { requestCode: "BIN-403", user: users[2]._id, address: addresses[1]._id, addressSnapshot: { street: addresses[1].street, city: addresses[1].city }, binTypes: ["Large"], deliveryDate: daysAgo(2), status: "Approved", adminNote: "Assigned to morning van" },
    { requestCode: "BIN-404", user: users[4]._id, address: addresses[3]._id, addressSnapshot: { street: addresses[3].street, city: addresses[3].city }, binTypes: ["Smart"], deliveryDate: daysAgo(5), status: "Delivered", adminNote: "Delivered cleanly" },
  ]);

  await RewardTransaction.insertMany([
    { userId: users[3]._id, type: "earned", points: 320, title: "Pickup #GE-2060", pickupId: insertedPickups[7]._id },
    { userId: users[4]._id, type: "earned", points: 380, title: "Pickup #GE-2059", pickupId: insertedPickups[8]._id },
  ]);

  await Notification.insertMany([
    { targetRole: "admin", title: "New Pickup Request", message: "Sarah Miller scheduled #GE-2070 (Plastics, 22 kg).", link: "/admin/pickups" },
    { targetRole: "admin", title: "Pickup Ready for Points", message: "#GE-2063 (42 kg) completed and awaits ECO points.", link: "/admin/pickups" },
    { targetRole: "admin", title: "New Bin Request", message: "Sarah Miller requested bins (#BIN-401).", link: "/admin/bin-requests" },
    { userId: users[1]._id, targetRole: "customer", title: "Pickup Completed", message: "Pickup #GE-2063 (42 kg) has been completed!", link: "/history" },
    { userId: users[1]._id, targetRole: "customer", title: "ECO Points Awarded", message: "You earned +350 ECO points for Pickup #GE-2056!", link: "/rewards" },
  ]);

  console.log("Seeded gaya_loop DB successfully!");
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
