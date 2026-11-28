import dns from "node:dns";
import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/User.js";

dotenv.config();
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const [name, email, password] = process.argv.slice(2);
if (!name || !email || !password || password.length < 8) {
  console.error('Usage: npm run create-admin -- "Admin Name" admin@example.com StrongPassword');
  process.exit(1);
}

await mongoose.connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/gaya_loop");
const passwordHash = await bcrypt.hash(password, 12);
const user = await User.findOneAndUpdate(
  { email: email.toLowerCase() },
  { name, email: email.toLowerCase(), passwordHash, role: "admin" },
  { upsert: true, new: true, setDefaultsOnInsert: true }
);
console.log(`Admin account ready: ${user.email}`);
await mongoose.disconnect();
