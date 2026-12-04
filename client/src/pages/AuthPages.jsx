// ============================================================================
// OWNER: HABIBA — CLIENT: AUTH (Sign In, Register, Forgot/Reset Password & OTP)
// ============================================================================
import { useState } from "react";
import { NavLink, useNavigate, useSearchParams } from "react-router-dom";
import emailjs from "@emailjs/browser";
import { ArrowLeft, MailCheck, ShieldCheck, RefreshCw } from "lucide-react";
import { api } from "../api";
import { useLang } from "../i18n";
import { AuthBox, PasswordChecklist } from "../components/AuthShell";
import OtpInput from "../components/OtpInput";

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

// ── 1) Customer Login, Register & Animated OTP Verification ─────
export function AuthPage({ onAuth, dark, toggleDark }) {
  const { t } = useLang();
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

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setError("");
    setMsg("");
    if (nextMode === "login") {
      setVerifyCode("");
      setDevCode("");
    }
  }

  async function sendVerifyEmail(data) {
    if (data.emailSent) {
      setMsg(t("otpSentMsg").replace("{email}", data.email));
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
      setMsg(t("otpSentMsg").replace("{email}", data.email));
      setDevCode("");
    } else {
      setMsg(t("otpReadyNoMailer"));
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
        if (verifyCode.length < 6) {
          setBusy(false);
          return setError(t("otpEnter6Digits"));
        }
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
      <AuthBox
        dark={dark}
        toggleDark={toggleDark}
        formKey="verify-form"
        cardClass="otp-card-enter"
        onSubmit={handleSubmit}
      >
        <div className="otp-hero">
          <div className="otp-pulse-ring" />
          <div className="otp-icon-badge">
            <MailCheck size={28} />
          </div>
        </div>

        <div className="verify-head-centered">
          <span className="otp-pill">
            <ShieldCheck size={13} /> {t("otpSecureBadge")}
          </span>
          <h2>{t("verifyEmailTitle")}</h2>
          <p className="muted">
            {t("verifyEmailSubtitle")} <b>{form.email}</b>
          </p>
        </div>

        <OtpInput
          value={verifyCode}
          onChange={(next) => {
            setVerifyCode(next);
            if (error) setError("");
          }}
          hasError={Boolean(error)}
          disabled={busy}
        />

        {error && <p className="error">{error}</p>}
        {msg && <p className="success">{msg}</p>}

        {devCode && (
          <div className="hint">
            <b>{t("testCodeLabel")}</b> <code>{devCode}</code>
          </div>
        )}

        <button type="submit" className="primary" disabled={busy || verifyCode.length < 6}>
          {busy ? t("verifyingBtn") : t("verifyContinueBtn")}
        </button>

        <button type="button" className="secondary" disabled={busy} onClick={handleResend}>
          <RefreshCw size={14} className={busy ? "spin" : ""} /> {t("resendCode")}
        </button>

        <button
          key="back-to-signin-btn"
          type="button"
          className="auth-back-btn"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            switchMode("login");
          }}
        >
          <ArrowLeft size={14} className="rtl-flip" /> {t("backToSignIn")}
        </button>
      </AuthBox>
    );
  }

  return (
    <AuthBox dark={dark} toggleDark={toggleDark} formKey="auth-form" onSubmit={handleSubmit}>
      <p className="muted">{t("authTagline")}</p>

      <div className="tabs">
        <button
          type="button"
          className={mode === "login" ? "sel" : ""}
          onClick={() => switchMode("login")}
        >
          {t("signIn")}
        </button>
        <button
          type="button"
          className={mode === "register" ? "sel" : ""}
          onClick={() => switchMode("register")}
        >
          {t("createAccount")}
        </button>
      </div>

      {mode === "register" && (
        <>
          <label>
            {t("fullName")}
            <input name="name" value={form.name} onChange={handleChange} required />
          </label>
          <label>
            {t("phone")}
            <input name="phone" value={form.phone} onChange={handleChange} />
          </label>
        </>
      )}

      <label>
        {t("email")}
        <input type="email" name="email" value={form.email} onChange={handleChange} required />
      </label>

      <label>
        {t("passwordLabel")}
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
            {t("confirmPassword")}
            <input
              type="password"
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={handleChange}
              required
            />
          </label>
          <PasswordChecklist password={form.password} />
        </>
      )}

      {mode === "login" && (
        <div className="auth-row">
          <NavLink to="/forgot-password" className="auth-link">
            {t("forgotPasswordLink")}
          </NavLink>
        </div>
      )}

      {error && <p className="error">{error}</p>}

      <button type="submit" className="primary" disabled={busy}>
        {busy ? t("pleaseWait") : mode === "login" ? t("signIn") : t("createAccount")}
      </button>

      <NavLink to="/" className="auth-back">
        <ArrowLeft size={14} className="rtl-flip" /> {t("backToHome")}
      </NavLink>
    </AuthBox>
  );
}

// ── 2) Forgot Password ────────────────────────────────────
export function ForgotPasswordPage({ dark, toggleDark }) {
  const { t } = useLang();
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
        setMsg(data.message || t("resetEmailSent").replace("{email}", data.email));
        return;
      }

      const sent = await sendAuthEmail({
        toEmail: data.email,
        toName: data.name,
        resetLink: data.resetUrl,
        message: `Reset your Gaya Loop password using this link (valid 15 minutes): ${data.resetUrl}`,
      });

      if (sent) {
        setMsg(t("resetEmailSent").replace("{email}", data.email));
      } else {
        setMsg(t("resetLinkReady"));
        setDevResetUrl(data.resetUrl);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthBox dark={dark} toggleDark={toggleDark} onSubmit={handleSubmit}>
      <h2>{t("forgotPasswordTitle")}</h2>
      <p className="muted">{t("forgotPasswordDesc")}</p>

      <label>
        {t("email")}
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
          <b>{t("testResetLink")}</b>{" "}
          <NavLink to={new URL(devResetUrl).pathname + new URL(devResetUrl).search}>
            {t("clickToReset")}
          </NavLink>
        </div>
      )}

      <button className="primary" disabled={busy}>
        {busy ? t("sendingBtn") : t("sendResetLink")}
      </button>

      <NavLink to="/auth" className="auth-back">
        <ArrowLeft size={14} className="rtl-flip" /> {t("backToSignIn")}
      </NavLink>
    </AuthBox>
  );
}

// ── 3) Reset Password Page ───────────────────────────────
export function ResetPasswordPage({ dark, toggleDark }) {
  const { t } = useLang();
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMsg("");

    if (password !== confirmPassword) {
      return setError(t("passwordsMismatch"));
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
    <AuthBox dark={dark} toggleDark={toggleDark} onSubmit={handleSubmit}>
      <h2>{t("resetPasswordTitle")}</h2>
      <p className="muted">{t("resetPasswordDesc")}</p>

      {!token && <p className="error">{t("missingResetToken")}</p>}

      <label>
        {t("newPasswordLabel")}
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={8}
          required
        />
      </label>

      <label>
        {t("confirmNewPassword")}
        <input
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />
      </label>

      <PasswordChecklist password={password} />

      {error && <p className="error">{error}</p>}
      {msg && <p className="success">{msg}</p>}

      <button className="primary" disabled={busy || !token}>
        {busy ? t("updatingBtn") : t("resetPasswordBtn")}
      </button>

      <NavLink to="/auth" className="auth-back">
        <ArrowLeft size={14} className="rtl-flip" /> {t("backToSignIn")}
      </NavLink>
    </AuthBox>
  );
}
