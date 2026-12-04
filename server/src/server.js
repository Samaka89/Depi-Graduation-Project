// ============================================================================
// GAYA LOOP API ENTRYPOINT — ROUTE MOUNTS BY TEAM OWNER
//   - /api/auth          -> HABIBA (Auth), MOHAMED (Profile), YOUSSEF (Admin Endpoint)
//   - /api/addresses     -> HABIBA (Map & Addresses)
//   - /api/pickups       -> SAMA (Pick Up & Pick Up History)
//   - /api/rewards       -> MOHAMED (Rewards)
//   - /api/notifications -> MOHAMED (Customer Notifications)
//   - /api/bin-requests  -> HABIBA (Client Bin Requests & Smart Bins)
//   - /api/admin         -> YOUSSEF (Endpoint, Dashboard, Pickups, Bins) & ZEYAD (Notif, Users, Drivers, Factories, Smart Bins)
//   - 404 Fallback       -> YOUSSEF (Not Found)
// ============================================================================
import dns from "node:dns";
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { config } from "./config.js";
import authRoutes from "./routes/auth.js";
import addressRoutes from "./routes/addresses.js";
import pickupRoutes from "./routes/pickups.js";
import rewardRoutes from "./routes/rewards.js";
import adminRoutes from "./routes/admin.js";
import binRequestRoutes from "./routes/binRequests.js";
import notificationRoutes from "./routes/notifications.js";
import binRoutes from "./routes/bins.js";

if (!process.env.VERCEL) {
  try {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
  } catch {
    // Ignore local DNS override failure
  }
}

const app = express();
app.set("trust proxy", 1);

app.use(helmet());
app.use(
  cors({
    origin:
      config.clientOrigin === "*"
        ? true
        : config.clientOrigin.split(",").map((x) => x.trim()),
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 2000,
    message: { message: "Too many requests, please try again shortly." },
    standardHeaders: "draft-7",
    legacyHeaders: true,
  })
);

let dbPromise = null;
async function ensureDb() {
  if (mongoose.connection.readyState === 1) return;
  if (!dbPromise) {
    dbPromise = mongoose.connect(config.mongoUri).catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  await dbPromise;
}

app.get("/", (_req, res) => res.json({ status: "ok", service: "Gaya Loop API", health: "/api/health" }));
app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "Gaya Loop API" }));
app.use("/api", async (_req, _res, next) => {
  await ensureDb();
  next();
});
app.use("/api/auth", authRoutes);           // HABIBA / MOHAMED / YOUSSEF
app.use("/api/addresses", addressRoutes);   // HABIBA (Map)
app.use("/api/pickups", pickupRoutes);      // SAMA (Pick Up & History)
app.use("/api/rewards", rewardRoutes);      // MOHAMED (Rewards)
app.use("/api/admin", adminRoutes);         // YOUSSEF & ZEYAD (Admin Console)
app.use("/api/bin-requests", binRequestRoutes); // HABIBA (Client Bin Requests)
app.use("/api/notifications", notificationRoutes); // MOHAMED (Notifications)
app.use("/api/bins", binRoutes);            // HABIBA (Smart Bins)

// YOUSSEF — API 404 Not Found Fallback
app.use((_req, res) => res.status(404).json({ message: "Endpoint not found." }));
app.use((err, _req, res, _next) => {
  console.error(err);
  if (err.code === 11000) {
    return res.status(409).json({ message: "This value is already registered." });
  }
  if (err.name === "ValidationError") {
    return res.status(400).json({ message: err.message });
  }
  res.status(500).json({ message: "Server error. Please try again later." });
});

if (!process.env.VERCEL) {
  ensureDb()
    .then(() => {
      console.log("MongoDB connected");
      app.listen(config.port, () =>
        console.log(`Gaya Loop API running on http://localhost:${config.port}`)
      );
    })
    .catch((err) => {
      console.error("MongoDB connection failed:", err.message);
      process.exit(1);
    });
}

export default app;
