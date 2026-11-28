import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { adminApi } from "../api";
import { useAutoRefresh } from "../sync";

const LINKS = [
  { to: "/admin/dashboard", label: "Dashboard", icon: "dashboard" },
  { to: "/admin/users", label: "Users", icon: "group" },
  { to: "/admin/drivers", label: "Drivers", icon: "local_shipping" },
  { to: "/admin/pickups", label: "Pickup Requests", icon: "notifications_active" },
  { to: "/admin/bin-requests", label: "Bin Requests", icon: "delete_outline" },
  { to: "/admin/factories", label: "Factories", icon: "factory" },
  { to: "/admin/bins", label: "Smart Bins", icon: "recycling" },
];

export default function AdminLayout({ user, setUser, dark, toggleDark }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    setMobileOpen(false);
    setBellOpen(false);
  }, [pathname]);

  useAutoRefresh(() => {
    adminApi
      .get("/admin/notifications")
      .then((res) => {
        setNotifications(res.data.data.notifications || []);
        setUnreadCount(res.data.data.unreadCount || 0);
      })
      .catch(() => {});
  }, []);

  async function handleMarkAllRead() {
    await adminApi.patch("/admin/notifications/read-all");
    const res = await adminApi.get("/admin/notifications");
    setNotifications(res.data.data.notifications || []);
    setUnreadCount(res.data.data.unreadCount || 0);
  }

  async function handleLogout() {
    localStorage.removeItem("gaya_admin_token");
    setUser(null);
    await adminApi.post("/auth/admin-logout").catch(() => {});
    navigate("/", { replace: true });
  }

  return (
    <div className="admin-root d-flex min-vh-100">
      {mobileOpen && (
        <div className="admin-backdrop d-md-none no-print" onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={`no-print sidebar admin-sidebar border-end p-3 d-flex flex-column position-sticky top-0 vh-100 shadow-sm ${mobileOpen ? "open" : ""}`}
      >
        <div className="mb-4 px-2 d-flex justify-content-between align-items-start">
          <div>
            <h4 className="fw-bold text-primary d-flex align-items-center gap-2 mb-0">
              <span className="material-symbols-outlined fs-3">eco</span> Gaya Loop
            </h4>
            <small
              className="text-muted text-uppercase fw-bold"
              style={{ fontSize: "10px", letterSpacing: "1px" }}
            >
              Admin Console
            </small>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-light border d-md-none"
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
          >
            <span className="material-symbols-outlined fs-6 lh-1">close</span>
          </button>
        </div>

        <nav className="nav flex-column gap-1 flex-grow-1">
          {LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `sidebar-link d-flex align-items-center gap-2 px-3 py-2 small text-nowrap ${isActive ? "active" : ""}`
              }
            >
              <span className="material-symbols-outlined fs-5">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-top pt-3 d-grid gap-2">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              setHelpOpen(true);
            }}
            className="btn btn-light text-start d-flex align-items-center gap-2 btn-sm rounded-3"
          >
            <span className="material-symbols-outlined fs-6 text-primary">help</span> Help Center
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              handleLogout();
            }}
            className="btn btn-outline-danger text-start d-flex align-items-center gap-2 btn-sm rounded-3"
          >
            <span className="material-symbols-outlined fs-6">logout</span> Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="admin-content-wrap flex-grow-1 d-flex flex-column" style={{ minWidth: 0 }}>
        <header className="no-print admin-header border-bottom px-3 px-md-4 py-2 py-md-3 d-flex justify-content-between align-items-center sticky-top shadow-sm">
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-light border rounded-3 p-2 lh-1 d-md-none"
              aria-label="Open admin menu"
              onClick={() => setMobileOpen(true)}
            >
              <span className="material-symbols-outlined fs-5">menu</span>
            </button>
            <span className="badge rounded-pill text-bg-success bg-opacity-10 text-success border border-success-subtle px-2 px-sm-3 py-2">
              ● <span className="d-none d-sm-inline">System </span>Online
            </span>
          </div>

          <div className="d-flex align-items-center gap-2 gap-md-3 position-relative">
            {/* Dark Mode Toggle */}
            <button
              type="button"
              onClick={toggleDark}
              className="btn dark-toggle rounded-circle p-2 lh-1 border"
              title={dark ? "Light Mode" : "Dark Mode"}
            >
              <span className="material-symbols-outlined fs-5">
                {dark ? "light_mode" : "dark_mode"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setBellOpen(!bellOpen)}
              className="btn btn-light rounded-circle position-relative p-2 lh-1 border"
            >
              <span className="material-symbols-outlined fs-5 text-secondary">notifications</span>
              {unreadCount > 0 && (
                <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                  {unreadCount}
                </span>
              )}
            </button>

            {bellOpen && (
              <div
                className="card shadow-lg border-0 rounded-4 position-absolute end-0 top-100 mt-2 z-3"
                style={{ width: "min(310px, calc(100vw - 24px))" }}
              >
                <div className="card-header d-flex justify-content-between align-items-center py-2.5 border-bottom">
                  <strong className="small">Notifications</strong>
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="btn btn-link btn-sm p-0 text-primary text-decoration-none fw-semibold"
                  >
                    Mark all read
                  </button>
                </div>
                <ul className="list-group list-group-flush" style={{ maxHeight: "240px", overflowY: "auto" }}>
                  {notifications.map((n) => (
                    <li key={n._id} className="list-group-item small py-2.5">
                      <div className="fw-bold text-dark">{n.title}</div>
                      <div className="text-muted">{n.message}</div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="d-flex align-items-center gap-2 ps-3 border-start">
              <div className="text-end d-none d-sm-block lh-sm">
                <div className="fw-bold small">{user?.name}</div>
                <small className="text-muted" style={{ fontSize: "11px" }}>
                  Administrator
                </small>
              </div>
              <span
                className="rounded-circle bg-primary text-white fw-bold d-inline-flex align-items-center justify-content-center"
                style={{ width: "36px", height: "36px" }}
              >
                {(user?.name || "A")[0]}
              </span>
            </div>
          </div>
        </header>

        <main className="container-fluid py-4 px-3 px-md-4 flex-grow-1">
          <Outlet />
        </main>
      </div>

      {/* Help Modal */}
      {helpOpen && (
        <div className="modal d-block bg-dark bg-opacity-50" onClick={() => setHelpOpen(false)}>
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header border-0 pb-0">
                <h5 className="modal-title fw-bold text-primary">Gaya Loop Help Center</h5>
                <button type="button" className="btn-close" onClick={() => setHelpOpen(false)} />
              </div>
              <div className="modal-body small text-muted d-grid gap-2">
                <div className="p-3 bg-light rounded-3">
                  <b>1. Assign Drivers:</b> Select an active driver &amp; factory for pending pickups.
                </div>
                <div className="p-3 bg-light rounded-3">
                  <b>2. Award Points:</b> Complete pickup with actual weight first, then award ECO points.
                </div>
              </div>
              <div className="modal-footer border-0 pt-0">
                <button
                  type="button"
                  className="btn btn-primary btn-sm px-4 rounded-3"
                  onClick={() => setHelpOpen(false)}
                >
                  Got it
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
