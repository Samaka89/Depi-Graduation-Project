// ============================================================================
// AUTH CONTROLLER — TEAM OWNERSHIP MAP
//   1. HABIBA  : Customer Auth (register, verifyEmail, login, logout, forgot/resetPassword)
//   2. YOUSSEF : Admin Endpoint Auth (adminLogin, adminLogout, getAdminMe)
//   3. MOHAMED : Customer Profile & Email Change OTP (getMe, updateMe, verify/cancelEmailChange)
// ============================================================================
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { config } from "../config.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { isServerMailerEnabled, sendServerAuthEmail } from "../utils/mailer.js";

const isProd = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  points: user.points,
  role: user.role,
  status: user.status,
  isVerified: user.isVerified,
  pendingEmail: user.pendingEmail || null,
});

const issueToken = (user) =>
  jwt.sign(
    { sub: user._id.toString(), role: user.role, tv: user.tokenVersion ?? 0 },
    config.jwtSecret,
    { expiresIn: "7d" }
  );

function setRoleCookie(res, cookieName, token) {
  res.cookie(cookieName, token, {
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  });
}

function clearRoleCookie(res, cookieName) {
  res.clearCookie(cookieName, {
    path: "/",
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
  });
}

function resolveResetBaseUrl(req) {
  const allowed = config.clientOrigin
    .split(",")
    .map((x) => x.trim().replace(/\/+$/, ""))
    .filter((x) => x && x !== "*");
  const reqOrigin = String(req.headers.origin || "").replace(/\/+$/, "");
  if (reqOrigin && allowed.includes(reqOrigin)) return reqOrigin;
  return allowed[0] || "http://localhost:5173";
}

const hashValue = (raw) => crypto.createHash("sha256").update(raw).digest("hex");
const generateOtp = () => String(crypto.randomInt(100000, 1000000));
const isStrongPassword = (pw) =>
  pw.length >= 8 && /[A-Z]/.test(pw) && /[a-z]/.test(pw) && /[0-9]/.test(pw);

// ════════════════════════════════════════════════════════════════════════════
// PART 1: HABIBA — CLIENT AUTH (Register, Verify OTP, Login, Logout, Reset)
// ════════════════════════════════════════════════════════════════════════════
/** Register a customer account and dispatch a 6-digit verification code. */
export const register = asyncHandler(async (req, res) => {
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
});

/** Verify customer email with 6-digit OTP and sign user in. */
export const verifyEmail = asyncHandler(async (req, res) => {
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
});

/** Regenerate and resend email verification OTP for unverified customer. */
export const resendVerification = asyncHandler(async (req, res) => {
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
});

/** Sign in a verified customer account. */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const cleanEmail = String(email || "").toLowerCase().trim();
  const user = await User.findOne({ email: cleanEmail }).select("+passwordHash");

  const rawPassword = typeof password === "string" ? password : "";
  if (!user || user.role === "admin" || !(await bcrypt.compare(rawPassword, user.passwordHash))) {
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
});

// ════════════════════════════════════════════════════════════════════════════
// PART 2: YOUSSEF — ADMIN ENDPOINT AUTH (adminLogin, adminLogout)
// ════════════════════════════════════════════════════════════════════════════
/** Sign in an active admin account. */
export const adminLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const cleanEmail = String(email || "").toLowerCase().trim();
  const user = await User.findOne({ email: cleanEmail }).select("+passwordHash");

  const rawPassword = typeof password === "string" ? password : "";
  if (!user || !(await bcrypt.compare(rawPassword, user.passwordHash))) {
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
});

async function revokeRequestToken(req, cookieName) {
  try {
    let token = req?.cookies?.[cookieName] || null;
    const header = req?.headers?.authorization || "";
    if (!token && header.startsWith("Bearer ")) {
      token = header.slice(7);
    }
    if (!token) return;
    const payload = jwt.verify(token, config.jwtSecret);
    if (payload?.sub) {
      await User.findByIdAndUpdate(payload.sub, { $inc: { tokenVersion: 1 } });
    }
  } catch {
    // Ignore invalid/expired token on logout
  }
}

/** Clear customer auth cookie and revoke any active JWT session version. */
export const logout = asyncHandler(async (req, res) => {
  await revokeRequestToken(req, "user_token");
  clearRoleCookie(res, "user_token");
  res.json({ message: "Logged out successfully." });
});

/** Clear admin auth cookie and revoke any active admin JWT session version. */
export const adminLogout = asyncHandler(async (req, res) => {
  await revokeRequestToken(req, "admin_token");
  clearRoleCookie(res, "admin_token");
  res.json({ message: "Admin logged out successfully." });
});

// ── HABIBA: Customer Password Recovery ───────────────────────────────────────
/** Generate and send a time-limited password reset link. */
export const forgotPassword = asyncHandler(async (req, res) => {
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

  const resetUrl = `${resolveResetBaseUrl(req)}/reset-password?token=${rawToken}`;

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
});

/** Reset account password using a valid reset token. */
export const resetPassword = asyncHandler(async (req, res) => {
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
  user.passwordChangedAt = new Date();
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  user.resetPasswordToken = null;
  user.resetPasswordExpires = null;
  await user.save();

  clearRoleCookie(res, "user_token");
  clearRoleCookie(res, "admin_token");
  res.json({ message: "Password updated successfully. You can sign in now." });
});

// ── YOUSSEF: Admin Endpoint Session Check ────────────────────────────────────
/** Return authenticated admin profile. */
export const getAdminMe = (req, res) => res.json({ user: publicUser(req.admin) });

// ════════════════════════════════════════════════════════════════════════════
// PART 3: MOHAMED — CLIENT PROFILE & EMAIL CHANGE VERIFICATION
// ════════════════════════════════════════════════════════════════════════════
/** Return authenticated customer profile. */
export const getMe = (req, res) => res.json({ user: publicUser(req.user) });

/** Update authenticated customer profile after verifying current password. */
export const updateMe = asyncHandler(async (req, res) => {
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

  let emailChangePayload = null;
  if (email !== undefined) {
    const cleanEmail = String(email).toLowerCase().trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ message: "Please enter a valid email address." });
    }
    if (cleanEmail !== user.email) {
      const exists = await User.findOne({
        $or: [{ email: cleanEmail }, { pendingEmail: cleanEmail }],
        _id: { $ne: user._id },
      });
      if (exists) return res.status(409).json({ message: "This email is already in use." });

      const verifyCode = generateOtp();
      user.pendingEmail = cleanEmail;
      user.pendingEmailCode = hashValue(verifyCode);
      user.pendingEmailExpires = new Date(Date.now() + 15 * 60 * 1000);

      let emailSent = false;
      if (isServerMailerEnabled()) {
        try {
          emailSent = await sendServerAuthEmail({
            toEmail: cleanEmail,
            toName: user.name,
            verifyCode,
            message: `Your Gaya Loop email change verification code is: ${verifyCode} (valid for 15 minutes).`,
            customTemplate: process.env.EMAILJS_VERIFY_TEMPLATE_ID || "",
          });
        } catch (err) {
          console.error("EmailJS pending email verification send failed:", err.message);
        }
      }

      emailChangePayload = {
        emailVerificationRequired: true,
        pendingEmail: cleanEmail,
        emailSent,
        ...(emailSent ? {} : { verifyCode }),
      };
    }
  }

  if (phone !== undefined) user.phone = String(phone).trim();

  let passwordChanged = false;
  if (newPassword) {
    if (!isStrongPassword(String(newPassword))) {
      return res.status(400).json({
        message: "New password must be 8+ chars with uppercase, lowercase, and a number.",
      });
    }
    user.passwordHash = await bcrypt.hash(String(newPassword), 12);
    user.passwordChangedAt = new Date();
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    passwordChanged = true;
  }

  await user.save();

  if (passwordChanged) {
    clearRoleCookie(res, "user_token");
    clearRoleCookie(res, "admin_token");
  }

  const message = passwordChanged
    ? "Password updated. All active sessions have been signed out — please sign in again."
    : emailChangePayload
      ? emailChangePayload.emailSent
        ? "Profile saved. Enter the 6-digit code sent to your new email to verify the change."
        : "Profile saved. Enter the 6-digit verification code to confirm your new email."
      : "Profile updated successfully.";

  res.json({
    message,
    user: publicUser(user),
    passwordChanged,
    requiresReauth: passwordChanged,
    ...(emailChangePayload || {}),
  });
});

/** Verify pending email change using 6-digit OTP and rotate session token. */
export const verifyEmailChange = asyncHandler(async (req, res) => {
  const code = String(req.body.code || "").trim();
  if (!/^\d{6}$/.test(code)) {
    return res.status(400).json({ message: "Valid 6-digit verification code is required." });
  }

  const user = await User.findOne({
    _id: req.user._id,
    pendingEmail: { $ne: null },
    pendingEmailCode: hashValue(code),
    pendingEmailExpires: { $gt: Date.now() },
  }).select("+pendingEmailCode +pendingEmailExpires");

  if (!user) {
    return res.status(400).json({ message: "Invalid or expired verification code." });
  }

  const exists = await User.findOne({ email: user.pendingEmail, _id: { $ne: user._id } });
  if (exists) {
    return res.status(409).json({ message: "This email is already in use." });
  }

  user.email = user.pendingEmail;
  user.pendingEmail = null;
  user.pendingEmailCode = null;
  user.pendingEmailExpires = null;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  const token = issueToken(user);
  setRoleCookie(res, user.role === "admin" ? "admin_token" : "user_token", token);

  res.json({
    message: "Email address verified and updated successfully.",
    token,
    user: publicUser(user),
  });
});

/** Cancel a pending unverified email change on the authenticated account. */
export const cancelEmailChange = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) return res.status(404).json({ message: "Account not found." });

  user.pendingEmail = null;
  user.pendingEmailCode = null;
  user.pendingEmailExpires = null;
  await user.save();

  res.json({
    message: "Pending email change cancelled.",
    user: publicUser(user),
  });
});
