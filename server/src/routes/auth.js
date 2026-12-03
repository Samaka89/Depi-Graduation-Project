import crypto from "node:crypto";
import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import User from "../models/User.js";
import { config } from "../config.js";
import { requireAuth, requireAdminAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { isServerMailerEnabled, sendServerAuthEmail } from "../utils/mailer.js";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 25,
  message: { message: "Too many authentication attempts. Please wait 15 minutes." },
  standardHeaders: "draft-7",
  legacyHeaders: true,
});

function resolveResetBaseUrl(req) {
  const allowed = config.clientOrigin
    .split(",")
    .map((x) => x.trim().replace(/\/+$/, ""))
    .filter((x) => x && x !== "*");
  const reqOrigin = String(req.headers.origin || "").replace(/\/+$/, "");
  if (reqOrigin && allowed.includes(reqOrigin)) return reqOrigin;
  return allowed[0] || "http://localhost:5173";
}

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  points: user.points,
  role: user.role,
  status: user.status,
  isVerified: user.isVerified,
});

const issueToken = (user) =>
  jwt.sign({ sub: user._id.toString(), role: user.role }, config.jwtSecret, { expiresIn: "7d" });

const isProd = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);

function setRoleCookie(res, cookieName, token) {
  res.cookie(cookieName, token, {
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  });
}

function hashValue(raw) {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

function generateOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

function isStrongPassword(pw) {
  return pw.length >= 8 && /[A-Z]/.test(pw) && /[a-z]/.test(pw) && /[0-9]/.test(pw);
}

router.post(
  "/register",
  authLimiter,
  asyncHandler(async (req, res) => {
    const { name, email, phone = "", password, confirmPassword } = req.body;
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ message: "Name, email and password are required." });
    }
    if (!isStrongPassword(password)) {
      return res.status(400).json({
        message: "Password must be 8+ chars with uppercase, lowercase, and a number.",
      });
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({ message: "Passwords do not match." });
    }

    const cleanEmail = email.toLowerCase().trim();
    const existing = await User.findOne({ email: cleanEmail });
    if (existing && existing.isVerified) {
      return res.status(409).json({ message: "This email is already registered." });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const verifyCode = generateOtp();
    const expires = new Date(Date.now() + 15 * 60 * 1000);

    let user;
    if (existing && !existing.isVerified) {
      existing.name = name.trim();
      existing.phone = phone;
      existing.passwordHash = passwordHash;
      existing.emailVerifyCode = hashValue(verifyCode);
      existing.emailVerifyExpires = expires;
      user = await existing.save();
    } else {
      user = await User.create({
        name: name.trim(),
        email: cleanEmail,
        phone,
        passwordHash,
        isVerified: false,
        emailVerifyCode: hashValue(verifyCode),
        emailVerifyExpires: expires,
      });
    }

    const emailSent = await sendServerAuthEmail({
      toEmail: user.email,
      toName: user.name,
      verifyCode,
      message: `Your Gaya Loop email verification code is: ${verifyCode} (valid for 15 minutes).`,
      customTemplate: process.env.EMAILJS_VERIFY_TEMPLATE_ID || "",
    });

    const payload = {
      message: emailSent
        ? "Verification code sent to your email."
        : "Verification code generated. Check your email.",
      requiresVerification: true,
      emailSent,
      email: user.email,
      name: user.name,
    };
    if (!emailSent) payload.verifyCode = verifyCode;
    res.status(201).json(payload);
  })
);

router.post(
  "/verify-email",
  authLimiter,
  asyncHandler(async (req, res) => {
    const cleanEmail = String(req.body.email || "").toLowerCase().trim();
    const code = String(req.body.code || "").trim();
    if (!cleanEmail || !code) {
      return res.status(400).json({ message: "Email and verification code are required." });
    }

    const user = await User.findOne({
      email: cleanEmail,
      emailVerifyCode: hashValue(code),
      emailVerifyExpires: { $gt: Date.now() },
    }).select("+emailVerifyCode +emailVerifyExpires");

    if (!user) {
      return res.status(400).json({ message: "Verification code is invalid or expired." });
    }

    user.isVerified = true;
    user.emailVerifyCode = null;
    user.emailVerifyExpires = null;
    await user.save();

    const token = issueToken(user);
    setRoleCookie(res, "user_token", token);

    res.json({
      message: "Email verified successfully!",
      token,
      user: publicUser(user),
    });
  })
);

router.post(
  "/resend-verification",
  authLimiter,
  asyncHandler(async (req, res) => {
    const cleanEmail = String(req.body.email || "").toLowerCase().trim();
    const user = await User.findOne({ email: cleanEmail });
    if (!user) return res.status(404).json({ message: "Account not found." });
    if (user.isVerified) return res.status(400).json({ message: "Account is already verified." });

    const verifyCode = generateOtp();
    user.emailVerifyCode = hashValue(verifyCode);
    user.emailVerifyExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const emailSent = await sendServerAuthEmail({
      toEmail: user.email,
      toName: user.name,
      verifyCode,
      message: `Your Gaya Loop email verification code is: ${verifyCode} (valid for 15 minutes).`,
      customTemplate: process.env.EMAILJS_VERIFY_TEMPLATE_ID || "",
    });

    const payload = {
      message: emailSent ? "New verification code sent to your email." : "New verification code generated.",
      emailSent,
      email: user.email,
      name: user.name,
    };
    if (!emailSent) payload.verifyCode = verifyCode;
    res.json(payload);
  })
);

router.post(
  "/login",
  authLimiter,
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const cleanEmail = String(email || "").toLowerCase().trim();
    const user = await User.findOne({ email: cleanEmail }).select("+passwordHash");

    if (!user || user.role === "admin" || !(await bcrypt.compare(password || "", user.passwordHash))) {
      return res.status(401).json({ message: "Invalid email or password." });
    }
    if (user.status === "suspended") {
      return res.status(403).json({ message: "Your account is suspended." });
    }
    if (user.isVerified === false) {
      return res.status(403).json({
        message: "Please verify your email first.",
        requiresVerification: true,
        email: user.email,
      });
    }

    const token = issueToken(user);
    setRoleCookie(res, "user_token", token);

    res.json({
      message: "Signed in successfully.",
      token,
      user: publicUser(user),
    });
  })
);

router.post(
  "/admin-login",
  authLimiter,
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const cleanEmail = String(email || "").toLowerCase().trim();
    const user = await User.findOne({ email: cleanEmail }).select("+passwordHash");

    if (!user || !(await bcrypt.compare(password || "", user.passwordHash))) {
      return res.status(401).json({ message: "Invalid email or password." });
    }
    if (user.role !== "admin") {
      return res.status(403).json({ message: "Access denied: Admin account required" });
    }
    if (user.status !== "active") {
      return res.status(403).json({ message: "Admin account is not active." });
    }

    const token = issueToken(user);
    setRoleCookie(res, "admin_token", token);

    res.json({
      message: "Signed in successfully.",
      token,
      user: publicUser(user),
    });
  })
);

router.post("/logout", (_req, res) => {
  res.clearCookie("user_token", {
    path: "/",
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
  });
  res.json({ message: "Logged out successfully." });
});

router.post("/admin-logout", (_req, res) => {
  res.clearCookie("admin_token", {
    path: "/",
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
  });
  res.json({ message: "Admin logged out successfully." });
});

router.post(
  "/forgot-password",
  authLimiter,
  asyncHandler(async (req, res) => {
    const cleanEmail = String(req.body.email || "").toLowerCase().trim();
    if (!cleanEmail) {
      return res.status(400).json({ message: "Email address is required." });
    }

    const user = await User.findOne({ email: cleanEmail });
    if (!user || user.role === "admin") {
      if (isServerMailerEnabled()) {
        return res.json({
          message: "If an account exists for this email, a reset link has been sent.",
          emailSent: true,
          email: cleanEmail,
        });
      }
      return res.status(404).json({ message: "No account found with this email." });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    user.resetPasswordToken = hashValue(rawToken);
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const frontendUrl = resolveResetBaseUrl(req);
    const resetUrl = `${frontendUrl}/reset-password?token=${rawToken}`;

    const emailSent = await sendServerAuthEmail({
      toEmail: user.email,
      toName: user.name,
      resetLink: resetUrl,
      message: `Reset your Gaya Loop password using this link (valid 15 minutes): ${resetUrl}`,
    });

    const payload = {
      message: emailSent
        ? "If an account exists for this email, a reset link has been sent."
        : "Password reset link generated.",
      emailSent,
      email: user.email,
      name: user.name,
    };
    if (!emailSent) payload.resetUrl = resetUrl;
    res.json(payload);
  })
);

router.post(
  "/reset-password",
  authLimiter,
  asyncHandler(async (req, res) => {
    const { token, password, confirmPassword } = req.body;
    if (!token || !password) {
      return res.status(400).json({ message: "Reset token and new password are required." });
    }
    if (!isStrongPassword(password)) {
      return res.status(400).json({
        message: "Password must be 8+ chars with uppercase, lowercase, and a number.",
      });
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({ message: "Passwords do not match." });
    }

    const user = await User.findOne({
      resetPasswordToken: hashValue(token),
      resetPasswordExpires: { $gt: Date.now() },
    }).select("+resetPasswordToken +resetPasswordExpires");

    if (!user) {
      return res.status(400).json({ message: "Reset link is invalid or expired." });
    }

    user.passwordHash = await bcrypt.hash(password, 12);
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();

    res.json({ message: "Password updated successfully. You can sign in now." });
  })
);

router.get("/me", requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));
router.get("/admin-me", requireAdminAuth, (req, res) => res.json({ user: publicUser(req.admin) }));

router.patch(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { name, email, phone, currentPassword, newPassword } = req.body;
    if (!currentPassword) {
      return res.status(400).json({ message: "Current password is required to update profile." });
    }

    const user = await User.findById(req.user._id).select("+passwordHash");
    if (!user || !(await bcrypt.compare(String(currentPassword), user.passwordHash))) {
      return res.status(401).json({ message: "Current password is incorrect." });
    }

    if (name !== undefined) {
      const cleanName = String(name).trim();
      if (!cleanName) return res.status(400).json({ message: "Full name cannot be empty." });
      user.name = cleanName;
    }

    if (email !== undefined) {
      const cleanEmail = String(email).toLowerCase().trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return res.status(400).json({ message: "Please enter a valid email address." });
      }
      if (cleanEmail !== user.email) {
        const exists = await User.findOne({ email: cleanEmail, _id: { $ne: user._id } });
        if (exists) return res.status(409).json({ message: "This email is already in use." });
        user.email = cleanEmail;
      }
    }

    if (phone !== undefined) user.phone = String(phone).trim();

    if (newPassword) {
      if (!isStrongPassword(String(newPassword))) {
        return res.status(400).json({
          message: "New password must be 8+ chars with uppercase, lowercase, and a number.",
        });
      }
      user.passwordHash = await bcrypt.hash(String(newPassword), 12);
    }

    await user.save();
    res.json({ message: "Profile updated successfully.", user: publicUser(user) });
  })
);

export default router;
