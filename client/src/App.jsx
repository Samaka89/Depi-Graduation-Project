// ============================================================================
// MASTER APPLICATION ROUTER & TEAM OWNERSHIP MAP
//   - SAMA    : Dark Mode state + Customer Shell (Overview, Pick Up, History)
//   - MOHAMED : Landing Page (/home, /), Notifications, Rewards, Profile
//   - HABIBA  : Auth (/auth, /forgot-password, /reset-password), Map, Bin Requests
//   - ZEYAD   : Admin Notifications + Users / Drivers / Factories / Smart Bins
//   - YOUSSEF : Isolated Ops Portal Entry (SHA-256 verified), Dashboard, Pickups, Bin Requests, 404, EN/AR
// ============================================================================
import { Suspense, lazy, useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { adminApi, api, getAdminToken, getUserToken } from "./api";
import { useAutoRefresh } from "./sync";
import HomePage from "./pages/HomePage";
import { AuthPage, ForgotPasswordPage, ResetPasswordPage } from "./pages/AuthPages";
import NotFoundPage from "./pages/NotFoundPage";

const CustomerShell = lazy(() => import("./pages/CustomerPages"));
const OpsConsoleRoutes = lazy(() => import("./pages/OpsConsoleRoutes"));

// SHA-256 digest of the private ops login path (plaintext path is never shipped in client JS)
const DEFAULT_OPS_PATH_HASH = "a0190a99a6aee6837800f68c3fc17974660fac9a95c19b76b0831356578d8813";
const OPS_PATH_HASH = (import.meta.env.VITE_ADMIN_PATH_HASH || DEFAULT_OPS_PATH_HASH).toLowerCase();

async function sha256Hex(value) {
  if (!globalThis.crypto?.subtle) return "";
  const bytes = new TextEncoder().encode(value);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export default function App() {
  const { pathname } = useLocation();
  const [customerUser, setCustomerUser] = useState(null);
  const [adminUser, setAdminUser] = useState(null);
  const [isOpsEntry, setIsOpsEntry] = useState(false);
  const [ready, setReady] = useState(false);
  // ── SAMA: Dark Mode Theme State & Persistence ────────────────────────────────
  const [dark, setDark] = useState(() => localStorage.getItem("theme") === "dark");

  const toggleDark = () => setDark((d) => !d);

  useEffect(() => {
    document.documentElement.setAttribute("data-bs-theme", dark ? "dark" : "light");
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  useEffect(() => {
    let active = true;
    const normalized = pathname.replace(/\/+$/, "") || "/";
    sha256Hex(normalized)
      .then((hash) => {
        if (active) setIsOpsEntry(Boolean(hash && hash === OPS_PATH_HASH));
      })
      .catch(() => {
        if (active) setIsOpsEntry(false);
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  async function syncSessions() {
    const loadCustomer = getUserToken() || !pathname.startsWith("/admin")
      ? api("/auth/me")
          .then((res) => setCustomerUser(res.user))
          .catch(() => {
            if (getUserToken()) localStorage.removeItem("gaya_user_token");
            setCustomerUser(null);
          })
      : Promise.resolve();

    const shouldProbeOps = Boolean(getAdminToken()) || pathname.startsWith("/admin");
    const loadAdmin = shouldProbeOps
      ? adminApi
          .get("/auth/admin-me")
          .then((res) => setAdminUser(res.data.user))
          .catch(() => {
            if (getAdminToken()) localStorage.removeItem("gaya_admin_token");
            setAdminUser(null);
          })
      : Promise.resolve().then(() => setAdminUser(null));

    await Promise.allSettled([loadCustomer, loadAdmin]);
    setReady(true);
  }

  useAutoRefresh(syncSessions, [pathname], 0, "auth");

  if (!ready) return <div className="loader">Loading Gaya Loop...</div>;

  return (
    <Suspense fallback={<div className="loader">Loading Gaya Loop...</div>}>
      <Routes>
        {/* Public Home & Customer Auth */}
        <Route
          path="/home"
          element={<HomePage user={customerUser} dark={dark} toggleDark={toggleDark} />}
        />
        <Route
          path="/auth"
          element={
            customerUser ? (
              <Navigate to="/" replace />
            ) : (
              <AuthPage onAuth={setCustomerUser} dark={dark} toggleDark={toggleDark} />
            )
          }
        />
        <Route
          path="/forgot-password"
          element={<ForgotPasswordPage dark={dark} toggleDark={toggleDark} />}
        />
        <Route
          path="/reset-password"
          element={<ResetPasswordPage dark={dark} toggleDark={toggleDark} />}
        />

        {/* Isolated Ops Console (Only mounted after admin authentication or SHA-256 entry match) */}
        {adminUser?.role === "admin" && (
          <Route
            path="/admin/*"
            element={
              <OpsConsoleRoutes
                mode="console"
                user={adminUser}
                setUser={setAdminUser}
                dark={dark}
                toggleDark={toggleDark}
              />
            }
          />
        )}

        {isOpsEntry && (
          <Route
            path="*"
            element={
              <OpsConsoleRoutes
                mode="entry"
                user={adminUser}
                setUser={setAdminUser}
                dark={dark}
                toggleDark={toggleDark}
              />
            }
          />
        )}

        {/* Customer Workspace or Public Home */}
        {customerUser ? (
          <Route
            path="/*"
            element={
              <CustomerShell
                user={customerUser}
                setUser={setCustomerUser}
                dark={dark}
                toggleDark={toggleDark}
              />
            }
          />
        ) : (
          <>
            <Route path="/" element={<HomePage user={null} dark={dark} toggleDark={toggleDark} />} />
            <Route path="/login" element={<Navigate to="/auth" replace />} />
            <Route path="/register" element={<Navigate to="/auth" replace />} />
            <Route path="/schedule" element={<Navigate to="/auth" replace />} />
            <Route path="/bin-requests" element={<Navigate to="/auth" replace />} />
            <Route path="/history" element={<Navigate to="/auth" replace />} />
            <Route path="/addresses" element={<Navigate to="/auth" replace />} />
            <Route path="/smart-bins" element={<Navigate to="/auth" replace />} />
            <Route path="/rewards" element={<Navigate to="/auth" replace />} />
            <Route path="/profile" element={<Navigate to="/auth" replace />} />
          </>
        )}

        {/* 404 Not Found */}
        <Route
          path="*"
          element={<NotFoundPage user={customerUser} dark={dark} toggleDark={toggleDark} />}
        />
      </Routes>
    </Suspense>
  );
}
