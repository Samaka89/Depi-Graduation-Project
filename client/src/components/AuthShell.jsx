import { Leaf, CheckCircle2, Circle } from "lucide-react";
import ThemeToggle from "../ThemeToggle";

const PASSWORD_RULES = [
  { label: "At least 8 characters", test: (v) => v.length >= 8 },
  { label: "One uppercase letter", test: (v) => /[A-Z]/.test(v) },
  { label: "One lowercase letter", test: (v) => /[a-z]/.test(v) },
  { label: "One number", test: (v) => /[0-9]/.test(v) },
];

/** Shared outer layout + brand header for customer auth screens. */
export function AuthBox({ dark, toggleDark, formKey, onSubmit, children }) {
  return (
    <div className="auth">
      <ThemeToggle dark={dark} onToggle={toggleDark} className="floating-theme" />
      <form key={formKey} className="authbox" onSubmit={onSubmit}>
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
  return (
    <div className="req-list">
      {PASSWORD_RULES.map(({ label, test }) => {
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
