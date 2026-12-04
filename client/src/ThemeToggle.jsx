// ============================================================================
// OWNER: SAMA — CLIENT: DARK MODE (Theme Toggle Button)
// ============================================================================
import { Moon, Sun } from "lucide-react";

export default function ThemeToggle({ dark, onToggle, className = "" }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`theme-btn ${className}`}
      title={dark ? "Light Mode" : "Dark Mode"}
      aria-label="Toggle dark mode"
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
