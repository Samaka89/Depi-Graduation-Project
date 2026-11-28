import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { adminApi } from "../api";
import ThemeToggle from "../ThemeToggle";

export default function AdminLoginPage({ user, setUser, dark, toggleDark }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user?.role === "admin") return <Navigate to="/admin/dashboard" replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await adminApi.post("/auth/admin-login", { email, password });
      localStorage.setItem("gaya_admin_token", res.data.token);
      setUser(res.data.user);
      navigate("/admin/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="admin-root admin-login-bg min-vh-100 d-flex align-items-center justify-content-center p-3 position-relative">
      <div className="position-fixed top-0 end-0 p-3">
        <ThemeToggle dark={dark} onToggle={toggleDark} />
      </div>

      <div className="card eco-card rounded-4 p-4 p-md-5 w-100" style={{ maxWidth: "420px" }}>
        <div className="text-center mb-4">
          <span className="kpi-icon mx-auto mb-2" style={{ width: "52px", height: "52px" }}>
            <span className="material-symbols-outlined fs-2">admin_panel_settings</span>
          </span>
          <h3 className="fw-bold text-primary mb-1">Admin Portal</h3>
          <p className="text-muted small mb-0">Authorized administrators only</p>
        </div>

        {error && <div className="alert alert-danger py-2 small rounded-3">{error}</div>}

        <form onSubmit={handleSubmit} className="d-grid gap-3">
          <div>
            <label className="form-label small fw-semibold text-muted">Admin Email</label>
            <input
              type="email"
              placeholder="admin@example.com"
              className="form-control rounded-3"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="form-label small fw-semibold text-muted">Password</label>
            <input
              type="password"
              placeholder="Enter admin password"
              className="form-control rounded-3"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary fw-semibold py-2 rounded-3 mt-1"
          >
            {loading ? "Verifying..." : "Enter Admin Console"}
          </button>
        </form>
      </div>
    </div>
  );
}
