// ============================================================================
// OWNER: YOUSSEF — ADMIN/SHARED: NOT FOUND PAGE (404)
// ============================================================================
import { NavLink } from "react-router-dom";
import { Leaf, ArrowLeft, SearchX, Languages } from "lucide-react";
import ThemeToggle from "../ThemeToggle";
import { useLang } from "../i18n";

export default function NotFoundPage({ user, dark, toggleDark }) {
  const { lang, toggleLang, t } = useLang();

  return (
    <div className={user ? "auth auth-embedded" : "auth"}>
      {!user && (
        <div className="floating-controls">
          <button
            type="button"
            className="lang-toggle"
            onClick={toggleLang}
            title="Switch language"
          >
            <Languages size={15} /> {lang === "ar" ? "EN" : "عربي"}
          </button>
          <ThemeToggle dark={dark} onToggle={toggleDark} />
        </div>
      )}
      <div className="authbox notfound-box">
        <div className="brand">
          <Leaf /> Gaya<span>Loop</span>
        </div>
        <div className="notfound-icon">
          <SearchX size={36} />
        </div>
        <h1 className="notfound-code">404</h1>
        <h2>{t("notFoundTitle")}</h2>
        <p className="muted">{t("notFoundDesc")}</p>
        <div className="notfound-actions">
          <NavLink to="/" className="primary">
            <ArrowLeft size={16} className="rtl-flip" /> {user ? t("backToDashboard") : t("backToHome")}
          </NavLink>
          {!user && (
            <NavLink to="/auth" className="secondary">
              {t("signIn")}
            </NavLink>
          )}
        </div>
      </div>
    </div>
  );
}
