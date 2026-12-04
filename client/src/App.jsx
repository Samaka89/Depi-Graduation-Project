// ============================================================================
// MASTER APPLICATION ROUTER & TEAM OWNERSHIP MAP
//   - SAMA    : Dark Mode state + Customer Shell (Overview, Pick Up, History)
//   - MOHAMED : Landing Page (/home, /), Notifications, Rewards, Profile
//   - HABIBA  : Auth (/auth, /forgot-password, /reset-password), Map, Bin Requests
//   - ZEYAD   : Admin Notifications + Users / Drivers / Factories / Smart Bins
//   - YOUSSEF : Admin Endpoint (/eco-ctrl-74x), Dashboard, Pickups, Bin Requests, 404, EN/AR
// ============================================================================
import { Suspense, lazy, useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { adminApi, api, getAdminToken, getUserToken } from "./api";
import { useAutoRefresh } from "./sync";
import HomePage from "./pages/HomePage";
import { AuthPage, ForgotPasswordPage, ResetPasswordPage } from "./pages/AuthPages";
import NotFoundPage from "./pages/NotFoundPage";

const CustomerShell = lazy(() => import("./pages/CustomerPages"));
const AdminLoginPage = lazy(() => import("./pages/AdminLoginPage"));
const AdminLayout = lazy(() => import("./pages/AdminLayout"));
const AdminDashboardPage = lazy(() => import("./pages/AdminDashboardPage"));
const AdminPickupsPage = lazy(() => import("./pages/AdminPickupsPage"));
const AdminBinRequestsPage = lazy(() => import("./pages/AdminBinRequestsPage"));
const AdminCrudPage = lazy(() => import("./pages/AdminCrudPage"));

export default function App() {
  const [customerUser, setCustomerUser] = useState(null);
  const [adminUser, setAdminUser] = useState(null);
  const [ready, setReady] = useState(false);
  // ── SAMA: Dark Mode Theme State & Persistence ────────────────────────────────
  const [dark, setDark] = useState(() => localStorage.getItem("theme") === "dark");

  const toggleDark = () => setDark((d) => !d);

  useEffect(() => {
    document.documentElement.setAttribute("data-bs-theme", dark ? "dark" : "light");
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  async function syncSessions() {
    const loadCustomer = api("/auth/me")
      .then((res) => setCustomerUser(res.user))
      .catch(() => {
        if (getUserToken()) localStorage.removeItem("gaya_user_token");
        setCustomerUser(null);
      });

    const loadAdmin = adminApi
      .get("/auth/admin-me")
      .then((res) => setAdminUser(res.data.user))
      .catch(() => {
        if (getAdminToken()) localStorage.removeItem("gaya_admin_token");
        setAdminUser(null);
      });

    await Promise.allSettled([loadCustomer, loadAdmin]);
    setReady(true);
  }

  useAutoRefresh(syncSessions, [], 0, "auth");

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

      {/* Secret Admin Login Endpoint (Isolated from Customer Auth) */}
      <Route
        path="/eco-ctrl-74x"
        element={
          <AdminLoginPage
            user={adminUser}
            setUser={setAdminUser}
            dark={dark}
            toggleDark={toggleDark}
          />
        }
      />

      {/* Protected Admin Console (Isolated Admin Session) */}
      {adminUser?.role === "admin" ? (
        <Route
          path="/admin"
          element={
            <AdminLayout
              user={adminUser}
              setUser={setAdminUser}
              dark={dark}
              toggleDark={toggleDark}
            />
          }
        >
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="pickups" element={<AdminPickupsPage />} />
          <Route path="bin-requests" element={<AdminBinRequestsPage />} />
          <Route path="users" element={<AdminCrudPage resource="users" />} />
          <Route path="drivers" element={<AdminCrudPage resource="drivers" />} />
          <Route path="factories" element={<AdminCrudPage resource="factories" />} />
          <Route path="bins" element={<AdminCrudPage resource="bins" />} />
          <Route index element={<Navigate to="dashboard" replace />} />
        </Route>
      ) : (
        <Route path="/admin/*" element={<Navigate to="/" replace />} />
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
