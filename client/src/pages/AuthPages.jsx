import { useState } from "react";
import { NavLink, useNavigate, useSearchParams } from "react-router-dom";
import emailjs from "@emailjs/browser";
import { Leaf, ArrowLeft, CheckCircle2, Circle, MailCheck } from "lucide-react";
import { api } from "../api";
import ThemeToggle from "../ThemeToggle";

async function sendAuthEmail({ toEmail, toName, verifyCode, resetLink, message, customTemplate }) {
  const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
  const templateId = customTemplate || import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
  const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

  if (!serviceId || !templateId || !publicKey) return false;

  try {
    await emailjs.send(
      serviceId,
      templateId,
      {
        to_email: toEmail,
        email: toEmail,
        to_name: toName,
        passcode: verifyCode || resetLink || "",
        verify_code: verifyCode || "",
        time: new Date(Date.now() + 15 * 60 * 1000).toLocaleString("en-US", {
          timeZone: "Africa/Cairo",
        }),
        reset_link: resetLink || "",
        message,
      },
      publicKey
    );
    return true;
  } catch (err) {
    throw new Error(err?.text || err?.message || "EmailJS failed to send email.");
  }
}

// ── 1) Customer Login, Register & Email OTP Verification ─────
export function AuthPage({ onAuth, dark, toggleDark }) {
  const [mode, setMode] = useState("login"); // login | register | verify
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [verifyCode, setVerifyCode] = useState("");
  const [devCode, setDevCode] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const pwChecks = [
    { label: "At least 8 characters", ok: form.password.length >= 8 },
    { label: "One uppercase letter", ok: /[A-Z]/.test(form.password) },
    { label: "One lowercase letter", ok: /[a-z]/.test(form.password) },
    { label: "One number", ok: /[0-9]/.test(form.password) },
  ];

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function backToSignIn() {
    setMode("login");
    setVerifyCode("");
    setDevCode("");
    setError("");
    setMsg("");
  }

  async function sendVerifyEmail(data) {
    if (data.emailSent) {
      setMsg(`Verification code sent to ${data.email}. Check your inbox.`);
      setDevCode("");
      return;
    }
    const sent = await sendAuthEmail({
      toEmail: data.email,
      toName: data.name,
      verifyCode: data.verifyCode,
      message: `Your Gaya Loop email verification code is: ${data.verifyCode} (valid for 15 minutes).`,
      customTemplate: import.meta.env.VITE_EMAILJS_VERIFY_TEMPLATE_ID,
    });
    if (sent) {
      setMsg(`Verification code sent to ${data.email}. Check your inbox.`);
      setDevCode("");
    } else {
      setMsg("Verification code ready! Add EmailJS keys in client/.env to email this code.");
      setDevCode(data.verifyCode);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMsg("");
    setBusy(true);

    try {
      if (mode === "verify") {
        const data = await api("/auth/verify-email", {
          method: "POST",
          body: JSON.stringify({ email: form.email, code: verifyCode }),
        });
        localStorage.setItem("gaya_user_token", data.token);
        onAuth(data.user);
        navigate("/");
        return;
      }

      if (mode === "register") {
        const data = await api("/auth/register", {
          method: "POST",
          body: JSON.stringify(form),
        });
        setVerifyCode("");
        setMode("verify");
        await sendVerifyEmail(data);
        return;
      }

      const data = await api("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: form.email, password: form.password }),
      });
      localStorage.setItem("gaya_user_token", data.token);
      onAuth(data.user);
      navigate("/");
    } catch (err) {
      if (err.data?.requiresVerification) {
        setMode("verify");
        try {
          const resent = await api("/auth/resend-verification", {
            method: "POST",
            body: JSON.stringify({ email: form.email }),
          });
          await sendVerifyEmail(resent);
        } catch (resendErr) {
          setError(resendErr.message);
        }
      } else {
        setError(err.message);
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleResend() {
    setError("");
    setMsg("");
    setBusy(true);
    try {
      const data = await api("/auth/resend-verification", {
        method: "POST",
        body: JSON.stringify({ email: form.email }),
      });
      await sendVerifyEmail(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (mode === "verify") {
    return (
      <div className="auth">
        <ThemeToggle dark={dark} onToggle={toggleDark} className="floating-theme" />
        <form key="verify-form" className="authbox" onSubmit={handleSubmit}>
          <div className="brand">
            <Leaf /> Gaya<span>Loop</span>
          </div>
          <div className="verify-head">
            <MailCheck size={28} color="#0d631b" />
            <h2>Verify Your Email</h2>
          </div>
          <p className="muted">
            Enter the 6-digit code sent to <b>{form.email}</b>
          </p>

          <label>
            Verification code
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="123456"
              value={verifyCode}
              onChange={(e) => setVerifyCode(e.target.value)}
              required
            />
          </label>

          {error && <p className="error">{error}</p>}
          {msg && <p className="success">{msg}</p>}

          {devCode && (
            <div className="hint">
              <b>Test Code (EmailJS not set):</b> <code>{devCode}</code>
            </div>
          )}

          <button type="submit" className="primary" disabled={busy}>
            {busy ? "Verifying..." : "Verify & Continue"}
          </button>

          <button type="button" className="secondary" disabled={busy} onClick={handleResend}>
            Resend code
          </button>

          <button
            key="back-to-signin-btn"
            type="button"
            className="auth-back-btn"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              backToSignIn();
            }}
          >
            <ArrowLeft size={14} /> Back to Sign in
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="auth">
      <ThemeToggle dark={dark} onToggle={toggleDark} className="floating-theme" />
      <form key="auth-form" className="authbox" onSubmit={handleSubmit}>
        <div className="brand">
          <Leaf /> Gaya<span>Loop</span>
        </div>
        <p className="muted">Your smarter way to recycle and make an impact.</p>

        <div className="tabs">
          <button
            type="button"
            className={mode === "login" ? "sel" : ""}
            onClick={() => {
              setMode("login");
              setError("");
              setMsg("");
            }}
          >
            Sign in
          </button>
          <button
            type="button"
            className={mode === "register" ? "sel" : ""}
            onClick={() => {
              setMode("register");
              setError("");
              setMsg("");
            }}
          >
            Create account
          </button>
        </div>

        {mode === "register" && (
          <>
            <label>
              Full name
              <input name="name" value={form.name} onChange={handleChange} required />
            </label>
            <label>
              Phone
              <input name="phone" value={form.phone} onChange={handleChange} />
            </label>
          </>
        )}

        <label>
          Email
          <input type="email" name="email" value={form.email} onChange={handleChange} required />
        </label>

        <label>
          Password
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={handleChange}
            minLength={8}
            required
          />
        </label>

        {mode === "register" && (
          <>
            <label>
              Confirm password
              <input
                type="password"
                name="confirmPassword"
                value={form.confirmPassword}
                onChange={handleChange}
                required
              />
            </label>
            <div className="req-list">
              {pwChecks.map((c) => (
                <div key={c.label} className={c.ok ? "req-item ok" : "req-item"}>
                  {c.ok ? <CheckCircle2 size={14} /> : <Circle size={14} />}
                  <span>{c.label}</span>
                </div>
              ))}
            </div>
          </>
        )}

        {mode === "login" && (
          <div className="auth-row">
            <NavLink to="/forgot-password" className="auth-link">
              Forgot password?
            </NavLink>
          </div>
        )}

        {error && <p className="error">{error}</p>}

        <button type="submit" className="primary" disabled={busy}>
          {busy ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}
        </button>

        <NavLink to="/" className="auth-back">
          <ArrowLeft size={14} /> Back to Home
        </NavLink>
      </form>
    </div>
  );
}

// ── 2) Forgot Password (EmailJS) ─────────────────────────
export function ForgotPasswordPage({ dark, toggleDark }) {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [devResetUrl, setDevResetUrl] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMsg("");
    setDevResetUrl("");
    setBusy(true);

    try {
      const data = await api("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });

      if (data.emailSent) {
        setMsg(data.message || `Password reset email sent to ${data.email}. Check your inbox.`);
        return;
      }

      const sent = await sendAuthEmail({
        toEmail: data.email,
        toName: data.name,
        resetLink: data.resetUrl,
        message: `Reset your Gaya Loop password using this link (valid 15 minutes): ${data.resetUrl}`,
      });

      if (sent) {
        setMsg(`Password reset email sent to ${data.email}. Check your inbox.`);
      } else {
        setMsg("Reset link generated! Add your EmailJS keys in client/.env to send real emails.");
        setDevResetUrl(data.resetUrl);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <ThemeToggle dark={dark} onToggle={toggleDark} className="floating-theme" />
      <form className="authbox" onSubmit={handleSubmit}>
        <div className="brand">
          <Leaf /> Gaya<span>Loop</span>
        </div>
        <h2>Forgot Password</h2>
        <p className="muted">Enter your email and we will send you a password reset link.</p>

        <label>
          Email address
          <input
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>

        {error && <p className="error">{error}</p>}
        {msg && <p className="success">{msg}</p>}

        {devResetUrl && (
          <div className="hint">
            <b>Test Reset Link:</b>{" "}
            <NavLink to={new URL(devResetUrl).pathname + new URL(devResetUrl).search}>
              Click here to reset password
            </NavLink>
          </div>
        )}

        <button className="primary" disabled={busy}>
          {busy ? "Sending..." : "Send Reset Link"}
        </button>

        <NavLink to="/auth" className="auth-back">
          <ArrowLeft size={14} /> Back to Sign in
        </NavLink>
      </form>
    </div>
  );
}

// ── 3) Reset Password Page ───────────────────────────────
export function ResetPasswordPage({ dark, toggleDark }) {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const checks = [
    { label: "At least 8 characters", ok: password.length >= 8 },
    { label: "One uppercase letter", ok: /[A-Z]/.test(password) },
    { label: "One lowercase letter", ok: /[a-z]/.test(password) },
    { label: "One number", ok: /[0-9]/.test(password) },
  ];

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMsg("");

    if (password !== confirmPassword) {
      return setError("Passwords do not match.");
    }

    setBusy(true);
    try {
      const data = await api("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, password, confirmPassword }),
      });
      setMsg(data.message);
      setTimeout(() => navigate("/auth"), 1500);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <ThemeToggle dark={dark} onToggle={toggleDark} className="floating-theme" />
      <form className="authbox" onSubmit={handleSubmit}>
        <div className="brand">
          <Leaf /> Gaya<span>Loop</span>
        </div>
        <h2>Reset Password</h2>
        <p className="muted">Create a strong new password for your account.</p>

        {!token && <p className="error">Missing reset token. Request a new link.</p>}

        <label>
          New password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />
        </label>

        <label>
          Confirm new password
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </label>

        <div className="req-list">
          {checks.map((c) => (
            <div key={c.label} className={c.ok ? "req-item ok" : "req-item"}>
              {c.ok ? <CheckCircle2 size={14} /> : <Circle size={14} />}
              <span>{c.label}</span>
            </div>
          ))}
        </div>

        {error && <p className="error">{error}</p>}
        {msg && <p className="success">{msg}</p>}

        <button className="primary" disabled={busy || !token}>
          {busy ? "Updating..." : "Reset Password"}
        </button>

        <NavLink to="/auth" className="auth-back">
          <ArrowLeft size={14} /> Back to Sign in
        </NavLink>
      </form>
    </div>
  );
}
