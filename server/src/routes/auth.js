// ============================================================================
// AUTH ROUTES — HABIBA (Client Auth) | YOUSSEF (Admin Endpoint) | MOHAMED (Profile)
// ============================================================================
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { requireAuth, requireAdminAuth } from "../middleware/auth.js";
import {
  register,
  verifyEmail,
  resendVerification,
  login,
  adminLogin,
  logout,
  adminLogout,
  forgotPassword,
  resetPassword,
  getMe,
  getAdminMe,
  updateMe,
  verifyEmailChange,
  cancelEmailChange,
} from "../controllers/authController.js";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 25,
  message: { message: "Too many authentication attempts. Please wait 15 minutes." },
  standardHeaders: "draft-7",
  legacyHeaders: true,
});

// ── HABIBA: Client Auth & Password Reset ─────────────────────────────────────
router.post("/register", authLimiter, register);
router.post("/verify-email", authLimiter, verifyEmail);
router.post("/resend-verification", authLimiter, resendVerification);
router.post("/login", authLimiter, login);
router.post("/logout", logout);
router.post("/forgot-password", authLimiter, forgotPassword);
router.post("/reset-password", authLimiter, resetPassword);

// ── MOHAMED: Client Profile & New Email OTP Verification ─────────────────────
router.get("/me", requireAuth, getMe);
router.patch("/me", requireAuth, updateMe);
router.post("/verify-email-change", authLimiter, requireAuth, verifyEmailChange);
router.post("/cancel-email-change", requireAuth, cancelEmailChange);

// ── YOUSSEF: Admin Endpoint Auth ─────────────────────────────────────────────
router.post("/admin-login", authLimiter, adminLogin);
router.post("/admin-logout", adminLogout);
router.get("/admin-me", requireAdminAuth, getAdminMe);

export default router;
