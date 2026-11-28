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

dns.setServers(["8.8.8.8", "1.1.1.1"]);

const app = express();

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
    legacyHeaders: false,
  })
);

app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "Gaya Loop API" }));
app.use("/api/auth", authRoutes);
app.use("/api/addresses", addressRoutes);
app.use("/api/pickups", pickupRoutes);
app.use("/api/rewards", rewardRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/bin-requests", binRequestRoutes);
app.use("/api/notifications", notificationRoutes);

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

mongoose
  .connect(config.mongoUri)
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
