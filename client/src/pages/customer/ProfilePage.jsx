// ============================================================================
// OWNER: MOHAMED — CLIENT: PROFILE SETTINGS (With Email OTP & Session Rotation)
// ============================================================================
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import emailjs from "@emailjs/browser";
import { MailCheck } from "lucide-react";
import { api } from "../../api";
import { useLang } from "../../i18n";
import { PageHead, Panel } from "../../components/CustomerUI";
import OtpInput from "../../components/OtpInput";

async function sendEmailChangeOtp(toEmail, toName, verifyCode) {
  const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
  const templateId = import.meta.env.VITE_EMAILJS_VERIFY_TEMPLATE_ID || import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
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
        passcode: verifyCode,
        verify_code: verifyCode,
        message: `Your Gaya Loop email change verification code is: ${verifyCode} (valid for 15 minutes).`,
      },
      publicKey
    );
    return true;
  } catch {
    return false;
  }
}

export default function ProfilePage({ user, setUser }) {
  const { t } = useLang();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    currentPassword: "",
    newPassword: "",
  });
  const [pendingEmail, setPendingEmail] = useState(user.pendingEmail || "");
  const [otpCode, setOtpCode] = useState("");
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [verifying, setVerifying] = useState(false);

  async function handleSave(e) {
    e.preventDefault();
    setError("");
    setMsg("");
    try {
      const res = await api("/auth/me", {
        method: "PATCH",
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          phone: form.phone,
          currentPassword: form.currentPassword,
          newPassword: form.newPassword || undefined,
        }),
      });

      if (res.requiresReauth) {
        localStorage.removeItem("gaya_user_token");
        setUser(null);
        navigate("/auth", { replace: true });
        return;
      }

      if (res.emailVerificationRequired) {
        setPendingEmail(res.pendingEmail || form.email);
        if (!res.emailSent && res.verifyCode) {
          await sendEmailChangeOtp(res.pendingEmail || form.email, form.name, res.verifyCode);
        }
      }

      setUser(res.user);
      setForm((prev) => ({
        ...prev,
        email: res.user.email,
        currentPassword: "",
        newPassword: "",
      }));
      setMsg(res.message || "Profile updated.");
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleVerifyEmail(e) {
    e.preventDefault();
    setError("");
    setMsg("");
    setVerifying(true);
    try {
      const res = await api("/auth/verify-email-change", {
        method: "POST",
        body: JSON.stringify({ code: otpCode }),
      });
      if (res.token) localStorage.setItem("gaya_user_token", res.token);
      setUser(res.user);
      setPendingEmail("");
      setOtpCode("");
      setForm((prev) => ({ ...prev, email: res.user.email }));
      setMsg(res.message || "Email verified and updated.");
    } catch (err) {
      setError(err.message);
    } finally {
      setVerifying(false);
    }
  }

  async function handleCancelEmailChange() {
    setError("");
    setMsg("");
    try {
      const res = await api("/auth/cancel-email-change", { method: "POST" });
      setPendingEmail("");
      setOtpCode("");
      setUser(res.user);
      setForm((prev) => ({ ...prev, email: res.user.email }));
      setMsg(res.message);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <PageHead tag={t("accountSettings")} title={t("profileTitle")} desc={t("profileDesc")} />
      <Panel title={t("personalInfo")}>
        <form className="form narrow" onSubmit={handleSave}>
          <label>
            {t("fullName")}
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>
          <label>
            {t("email")}
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </label>
          <label>
            {t("phone")}
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </label>
          <label>
            {t("newPassword")}
            <input
              type="password"
              minLength={8}
              placeholder="Optional — 8+ chars (A-Z, a-z, 0-9)"
              value={form.newPassword}
              onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
            />
          </label>
          <label>
            {t("currentPassword")}
            <input
              type="password"
              required
              placeholder="Enter current password to save"
              value={form.currentPassword}
              onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
            />
          </label>
          {error && <p className="error">{error}</p>}
          {msg && <p className="success">{msg}</p>}
          <button className="primary">{t("saveChanges")}</button>
        </form>
      </Panel>

      {pendingEmail && (
        <Panel title={t("pendingEmailTitle")}>
          <form className="form narrow" onSubmit={handleVerifyEmail}>
            <p className="hint" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <MailCheck size={16} />
              <span>
                {t("pendingEmailHint")} <b>{pendingEmail}</b>
              </span>
            </p>
            <OtpInput value={otpCode} onChange={setOtpCode} hasError={Boolean(error)} />
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button className="primary" type="submit" disabled={verifying || otpCode.length !== 6}>
                {verifying ? "..." : t("confirmNewEmail")}
              </button>
              <button className="secondary" type="button" onClick={handleCancelEmailChange}>
                {t("cancelEmailChange")}
              </button>
            </div>
          </form>
        </Panel>
      )}
    </>
  );
}
