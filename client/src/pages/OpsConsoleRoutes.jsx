// ============================================================================
// OWNER: YOUSSEF — ISOLATED OPS ROUTES CHUNK (Not Included in Public Entry Bundle)
// ============================================================================
import { lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

const AdminLoginPage = lazy(() => import("./AdminLoginPage"));
const AdminLayout = lazy(() => import("./AdminLayout"));
const AdminDashboardPage = lazy(() => import("./AdminDashboardPage"));
const AdminPickupsPage = lazy(() => import("./AdminPickupsPage"));
const AdminBinRequestsPage = lazy(() => import("./AdminBinRequestsPage"));
const AdminCrudPage = lazy(() => import("./AdminCrudPage"));

export default function OpsConsoleRoutes({ mode, user, setUser, dark, toggleDark }) {
  if (mode === "entry") {
    return <AdminLoginPage user={user} setUser={setUser} dark={dark} toggleDark={toggleDark} />;
  }

  return (
    <Routes>
      <Route
        path="/"
        element={<AdminLayout user={user} setUser={setUser} dark={dark} toggleDark={toggleDark} />}
      >
        {/* YOUSSEF: Dashboard, Pickup Requests & Bin Requests */}
        <Route path="dashboard" element={<AdminDashboardPage />} />
        <Route path="pickups" element={<AdminPickupsPage />} />
        <Route path="bin-requests" element={<AdminBinRequestsPage />} />

        {/* ZEYAD: Users, Drivers, Factories & Smart Bins */}
        <Route path="users" element={<AdminCrudPage resource="users" />} />
        <Route path="drivers" element={<AdminCrudPage resource="drivers" />} />
        <Route path="factories" element={<AdminCrudPage resource="factories" />} />
        <Route path="bins" element={<AdminCrudPage resource="bins" />} />
        <Route index element={<Navigate to="dashboard" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="dashboard" replace />} />
    </Routes>
  );
}
