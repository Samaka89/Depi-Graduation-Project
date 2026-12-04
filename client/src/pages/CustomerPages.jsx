// ============================================================================
// OWNER: SAMA (Customer Workspace Shell, Overview/Pick Up/History Navigation)
//      + MOHAMED (Customer Notifications Bell & Dropdown — lines ~45–68, 138–176)
// ============================================================================
import { useState } from "react";
import { NavLink, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import {
  Bell,
  CalendarPlus,
  Gift,
  History,
  Languages,
  LayoutDashboard,
  Leaf,
  LogOut,
  Menu,
  Package,
  UserRound,
} from "lucide-react";
import { api } from "../api";
import { useAutoRefresh } from "../sync";
import { useLang } from "../i18n";
import ThemeToggle from "../ThemeToggle";
import NotFoundPage from "./NotFoundPage";
import OverviewPage from "./customer/OverviewPage";
import SchedulePickupPage from "./customer/SchedulePickupPage";
import BinRequestsPage from "./customer/BinRequestsPage";
import HistoryPage from "./customer/HistoryPage";
import RewardsPage from "./customer/RewardsPage";
import ProfilePage from "./customer/ProfilePage";

const NAV_LINKS = [
  ["overview", "/", LayoutDashboard],
  ["schedule", "/schedule", CalendarPlus],
  ["binRequests", "/bin-requests", Package],
  ["history", "/history", History],
  ["rewards", "/rewards", Gift],
  ["profile", "/profile", UserRound],
];

export default function CustomerShell({ user, setUser, dark, toggleDark }) {
  const { lang, toggleLang, t } = useLang();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  // ── MOHAMED: Customer Notifications Fetch & Read State ──────────────────────
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [bellOpen, setBellOpen] = useState(false);

  useAutoRefresh(async () => {
    try {
      const d = await api("/notifications");
      const payload = d?.data || d;
      if (payload) {
        setNotifications(payload.notifications || []);
        setUnreadCount(payload.unreadCount || 0);
      }
    } catch {
      // Ignore transient notification fetch error
    }
  }, [user?.id, user?._id]);

  async function markAllRead() {
    try {
      await api("/notifications/read-all", { method: "PATCH" });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // Ignore transient error
    }
  }

  async function logout() {
    localStorage.removeItem("gaya_user_token");
    setUser(null);
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    navigate("/", { replace: true });
  }

  return (
    <div className="layout gaya-app">
      {mobileOpen && (
        <div className="gaya-backdrop" onClick={() => setMobileOpen(false)} />
      )}

      <aside className={mobileOpen ? "side show" : "side"}>
        <div className="brand">
          <Leaf /> Gaya<span>Loop</span>
        </div>
        <small>{t("workspace")}</small>
        {NAV_LINKS.map(([key, path, Icon]) => (
          <NavLink
            end={path === "/"}
            to={path}
            key={path}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) => (isActive ? "nav active" : "nav")}
          >
            <Icon size={18} />
            {t(key)}
          </NavLink>
        ))}
        <button className="nav logout" onClick={logout}>
          <LogOut size={18} />
          {t("signOut")}
        </button>
      </aside>

      <main>
        <header>
          <button
            type="button"
            className="hamb"
            aria-label="Open menu"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            <Menu />
          </button>
          <span className="header-welcome">
            {t("welcomeBack")} <b>{user.name}</b>
          </span>

          <div
            style={{
              marginInlineStart: "auto",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              flexShrink: 0,
            }}
          >
            <button
              type="button"
              className="lang-toggle"
              onClick={toggleLang}
              title="Switch language"
            >
              <Languages size={15} /> {lang === "ar" ? "EN" : "عربي"}
            </button>

            {/* ── MOHAMED: Customer Notifications Bell & Dropdown ── */}
            <div className="notif-wrap">
              <button
                type="button"
                className="notif-bell"
                onClick={() => setBellOpen((o) => !o)}
                aria-label={t("notifications")}
                title={t("notifications")}
              >
                <Bell size={18} />
                {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
              </button>
              {bellOpen && (
                <div className="notif-dropdown">
                  <div className="notif-head">
                    <strong>{t("notifications")}</strong>
                    {unreadCount > 0 && (
                      <button type="button" className="notif-mark" onClick={markAllRead}>
                        {t("markAllRead")}
                      </button>
                    )}
                  </div>
                  <div className="notif-list">
                    {notifications.length === 0 ? (
                      <div className="notif-empty">{t("noNotifications")}</div>
                    ) : (
                      notifications.map((n) => (
                        <div key={n._id} className={`notif-item${n.isRead ? "" : " unread"}`}>
                          <div className="notif-title">{n.title}</div>
                          <div className="notif-msg">{n.message}</div>
                          <div className="notif-time">
                            {new Date(n.createdAt).toLocaleString()}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* ── SAMA: Customer Dark Mode Toggle ── */}
            <ThemeToggle dark={dark} onToggle={toggleDark} />
            <span className="userchip">{user.name[0].toUpperCase()}</span>
          </div>
        </header>

        <div className="content">
          <Routes>
            {/* SAMA: Overview, Pick Up & Pick Up History */}
            <Route path="/" element={<OverviewPage user={user} />} />
            <Route path="/schedule" element={<SchedulePickupPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/addresses" element={<Navigate to="/schedule" replace />} />

            {/* HABIBA: Client Bin Requests & Smart Bins */}
            <Route path="/bin-requests" element={<BinRequestsPage />} />
            <Route path="/smart-bins" element={<Navigate to="/bin-requests" replace />} />

            {/* MOHAMED: Rewards & Profile */}
            <Route path="/rewards" element={<RewardsPage />} />
            <Route path="/profile" element={<ProfilePage user={user} setUser={setUser} />} />

            {/* YOUSSEF: Not Found (404) */}
            <Route
              path="*"
              element={<NotFoundPage user={user} dark={dark} toggleDark={toggleDark} />}
            />
          </Routes>
        </div>
      </main>
    </div>
  );
}
