import { NavLink } from "react-router-dom";
import { Leaf, ArrowLeft, SearchX } from "lucide-react";
import ThemeToggle from "../ThemeToggle";

export default function NotFoundPage({ user, dark, toggleDark }) {
  return (
    <div className={user ? "auth auth-embedded" : "auth"}>
      {!user && <ThemeToggle dark={dark} onToggle={toggleDark} className="floating-theme" />}
      <div className="authbox notfound-box">
        <div className="brand">
          <Leaf /> Gaya<span>Loop</span>
        </div>
        <div className="notfound-icon">
          <SearchX size={36} />
        </div>
        <h1 className="notfound-code">404</h1>
        <h2>Page Not Found</h2>
        <p className="muted">
          The page you are looking for does not exist or may have been moved.
        </p>
        <div className="notfound-actions">
          <NavLink to="/" className="primary">
            <ArrowLeft size={16} /> {user ? "Back to Dashboard" : "Back to Home"}
          </NavLink>
          {!user && (
            <NavLink to="/auth" className="secondary">
              Sign in
            </NavLink>
          )}
        </div>
      </div>
    </div>
  );
}
