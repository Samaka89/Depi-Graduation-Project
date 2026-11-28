import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { config } from "../config.js";

async function loadUserFromToken(token) {
  const payload = jwt.verify(token, config.jwtSecret);
  return User.findById(payload.sub);
}

// Customer auth middleware (uses user_token cookie or Bearer header)
export async function requireAuth(req, res, next) {
  try {
    let token = req.cookies?.user_token || null;
    const header = req.headers.authorization || "";
    if (!token && header.startsWith("Bearer ")) {
      token = header.slice(7);
    }
    if (!token) return res.status(401).json({ message: "Authentication required." });

    const user = await loadUserFromToken(token);
    if (!user) return res.status(401).json({ message: "Account not found." });
    if (user.status === "suspended") {
      return res.status(403).json({ message: "Your account is suspended." });
    }

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: "Session expired. Please sign in again." });
  }
}

// Separate Admin auth middleware (uses admin_token cookie or Bearer header so Admin & Customer tabs never collide)
export async function requireAdminAuth(req, res, next) {
  try {
    let token = req.cookies?.admin_token || null;
    const header = req.headers.authorization || "";
    if (!token && header.startsWith("Bearer ")) {
      token = header.slice(7);
    }
    if (!token) return res.status(401).json({ message: "Admin authentication required." });

    const user = await loadUserFromToken(token);
    if (!user) return res.status(401).json({ message: "Admin account not found." });
    if (user.role !== "admin" || user.status !== "active") {
      return res.status(403).json({ message: "Administrator access required." });
    }

    req.admin = user;
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: "Admin session expired. Please sign in again." });
  }
}
