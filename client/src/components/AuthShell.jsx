// ============================================================================
// OWNER: HABIBA — CLIENT: AUTH SHELL & PASSWORD CHECKLIST
// ============================================================================
import { Leaf, CheckCircle2, Circle, Languages } from "lucide-react";
import ThemeToggle from "../ThemeToggle";
import { useLang } from "../i18n";

/** Shared outer layout, floating language/theme controls, and brand header for auth screens. */
export function AuthBox({ dark, toggleDark, formKey, onSubmit, cardClass = "", children }) {
  const { lang, toggleLang } = useLang();

  return (
    <div className="auth">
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
      <form key={formKey} className={`authbox ${cardClass}`} onSubmit={onSubmit}>
        <div className="brand">
          <Leaf /> Gaya<span>Loop</span>
        </div>
        {children}
      </form>
    </div>
  );
}

/** Live password strength requirements checklist. */
export function PasswordChecklist({ password = "" }) {
  const { t } = useLang();
  const rules = [
    { label: t("pwRule8"), test: (v) => v.length >= 8 },
    { label: t("pwRuleUpper"), test: (v) => /[A-Z]/.test(v) },
    { label: t("pwRuleLower"), test: (v) => /[a-z]/.test(v) },
    { label: t("pwRuleDigit"), test: (v) => /[0-9]/.test(v) },
  ];

  return (
    <div className="req-list">
      {rules.map(({ label, test }) => {
        const ok = test(password);
        return (
          <div key={label} className={ok ? "req-item ok" : "req-item"}>
            {ok ? <CheckCircle2 size={14} /> : <Circle size={14} />}
            <span>{label}</span>
          </div>
        );
      })}
    </div>
  );
}
