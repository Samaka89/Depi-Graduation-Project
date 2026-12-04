// ============================================================================
// OWNER: MOHAMED — CLIENT: PROFILE SETTINGS
// ============================================================================
import { useState } from "react";
import { api } from "../../api";
import { useLang } from "../../i18n";
import { PageHead, Panel } from "../../components/CustomerUI";

export default function ProfilePage({ user, setUser }) {
  const { t } = useLang();
  const [form, setForm] = useState({
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    currentPassword: "",
    newPassword: "",
  });
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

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
      setUser(res.user);
      setForm((prev) => ({ ...prev, currentPassword: "", newPassword: "" }));
      setMsg(res.message || "Profile updated.");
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
    </>
  );
}
