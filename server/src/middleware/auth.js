// ============================================================================
// AUTH MIDDLEWARE — HABIBA (requireAuth) | YOUSSEF (requireAdminAuth)
// ============================================================================
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { config } from "../config.js";

async function loadUserFromToken(token) {
  const payload = jwt.verify(token, config.jwtSecret);
  const user = await User.findById(payload.sub);
  return { user, payload };
}

function isSessionStale(user, payload) {
  if (user.tokenVersion !== undefined && (payload.tv ?? 0) !== user.tokenVersion) {
    return true;
  }
  if (user.passwordChangedAt && payload.iat) {
    const changedSec = Math.floor(new Date(user.passwordChangedAt).getTime() / 1000);
    if (payload.iat < changedSec) return true;
  }
  return false;
}

// ── HABIBA: Client JWT Guard ─────────────────────────────────────────────────
export async function requireAuth(req, res, next) {
  try {
    let token = req.cookies?.user_token || null;
    const header = req.headers.authorization || "";
    if (!token && header.startsWith("Bearer ")) {
      token = header.slice(7);
    }
    if (!token) return res.status(401).json({ message: "Authentication required." });

    const { user, payload } = await loadUserFromToken(token);
    if (!user) return res.status(401).json({ message: "Account not found." });
    if (isSessionStale(user, payload)) {
      return res.status(401).json({ message: "Session expired. Please sign in again." });
    }
    if (user.status === "suspended") {
      return res.status(403).json({ message: "Your account is suspended." });
    }

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: "Session expired. Please sign in again." });
  }
}


// ── YOUSSEF: Admin Endpoint JWT Guard ─────────────────────────────────────────
export async function requireAdminAuth(req, res, next) {
  try {
    let token = req.cookies?.admin_token || null;
    const header = req.headers.authorization || "";
    if (!token && header.startsWith("Bearer ")) {
      token = header.slice(7);
    }
    if (!token) return res.status(401).json({ message: "Admin authentication required." });

    const { user, payload } = await loadUserFromToken(token);
    if (!user) return res.status(401).json({ message: "Admin account not found." });
    if (isSessionStale(user, payload)) {
      return res.status(401).json({ message: "Admin session expired. Please sign in again." });
    }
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
