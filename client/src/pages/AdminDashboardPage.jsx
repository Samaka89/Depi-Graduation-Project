import { useState } from "react";
import { Link } from "react-router-dom";
import { adminApi } from "../api";
import { useAutoRefresh } from "../sync";

const BADGE = {
  Pending: "text-bg-warning",
  Assigned: "text-bg-primary",
  "In Progress": "text-bg-info",
  Completed: "text-bg-success",
  Awarded: "text-bg-success",
  Cancelled: "text-bg-danger",
};

export default function AdminDashboardPage() {
  const [period, setPeriod] = useState("30d");
  const [data, setData] = useState(null);

  useAutoRefresh(() => {
    adminApi.get(`/admin/dashboard?period=${period}`).then((res) => setData(res.data.data));
  }, [period]);

  if (!data) return <p className="p-5 text-center text-muted">Loading dashboard...</p>;

  const { kpis, trends, wasteDistribution, totalTons, recentPickups } = data;
  const maxRev = Math.max(...trends.map((t) => t.revenue), 1);

  return (
    <div className="d-flex flex-column gap-4 admin-print-page">
      <div className="d-none d-print-flex justify-content-between align-items-end border-bottom pb-3">
        <div>
          <h2 className="fw-bold mb-1" style={{ color: "#0d631b" }}>
            Gaya Loop — Analytics Report
          </h2>
          <div className="small text-muted">
            Smart Recycling Performance &amp; Fleet Overview · Period: <b>{period.toUpperCase()}</b>
          </div>
        </div>
        <div className="text-end small text-muted">
          <div>Generated: {new Date().toLocaleDateString()}</div>
          <div>{new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
        </div>
      </div>

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 no-print">
        <div>
          <h3 className="fw-bold mb-0">Analytics Dashboard</h3>
          <p className="text-muted small mb-0">Real-time recycling performance &amp; fleet overview</p>
        </div>
        <div className="no-print d-flex align-items-center gap-2">
          <div className="period-selector border rounded-3 p-1 d-flex gap-1">
            {["7d", "30d", "12m"].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`btn btn-sm rounded-2 ${period === p ? "btn-primary" : "btn-light border-0 text-muted"}`}
              >
                {p}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn btn-primary btn-sm px-3 rounded-3 d-flex align-items-center gap-1"
          >
            <span className="material-symbols-outlined fs-6">download</span> Export PDF
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="row g-3 eco-print-block eco-kpi-row">
        <div className="col-12 col-sm-6 col-lg-3 eco-kpi-col">
          <div className="card eco-card rounded-4 p-3 h-100">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="kpi-icon">
                <span className="material-symbols-outlined">group</span>
              </span>
              <span className="badge rounded-pill text-bg-success bg-opacity-10 text-success">
                Active
              </span>
            </div>
            <span className="text-muted small fw-semibold">Total Users</span>
            <h3 className="fw-bold mt-1 mb-0">{kpis.totalUsers}</h3>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3 eco-kpi-col">
          <div className="card eco-card rounded-4 p-3 h-100">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="kpi-icon orange">
                <span className="material-symbols-outlined">local_shipping</span>
              </span>
              <span className="badge rounded-pill text-bg-warning">
                {kpis.awaitingAssignment} pending
              </span>
            </div>
            <span className="text-muted small fw-semibold">Total Pickups</span>
            <h3 className="fw-bold mt-1 mb-0">{kpis.totalPickups}</h3>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3 eco-kpi-col">
          <div className="card eco-card rounded-4 p-3 h-100">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="kpi-icon">
                <span className="material-symbols-outlined">payments</span>
              </span>
              <span className="badge rounded-pill text-bg-success bg-opacity-10 text-success">
                USD
              </span>
            </div>
            <span className="text-muted small fw-semibold">Total Revenue</span>
            <h3 className="fw-bold text-primary mt-1 mb-0">${kpis.totalRevenue}</h3>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3 eco-kpi-col">
          <div className="card eco-card rounded-4 p-3 h-100">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="kpi-icon orange">
                <span className="material-symbols-outlined">badge</span>
              </span>
              <span className="badge rounded-pill text-bg-primary bg-opacity-10 text-primary">
                Fleet
              </span>
            </div>
            <span className="text-muted small fw-semibold">Active Drivers</span>
            <h3 className="fw-bold mt-1 mb-0">
              {kpis.activeDrivers} / {kpis.totalDrivers}
            </h3>
          </div>
        </div>
      </div>

      {/* Revenue Trends + Waste Distribution */}
      <div className="row g-3 eco-print-block eco-charts-row">
        <div className="col-12 col-lg-8 eco-chart-main">
          <div className="card eco-card rounded-4 p-3 p-md-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">Revenue Trends</h5>
              <small className="text-muted no-print">Hover bar for details</small>
            </div>
            <div className="overflow-x-auto trend-scroll-wrap">
              <div
                className="d-flex align-items-end gap-2 trend-chart-bg rounded-3 p-3 border"
                style={{ height: "200px", minWidth: "340px" }}
              >
                {trends.map((t) => (
                  <div
                    key={t.date}
                    className="flex-fill h-100 d-flex flex-column align-items-center justify-content-end gap-1"
                  >
                    <span className="trend-val text-muted fw-semibold" style={{ fontSize: "9px" }}>
                      ${Math.round(t.revenue)}
                    </span>
                    <div
                      title={`$${t.revenue} (${t.pickups} pickups)`}
                      className="trend-bar"
                      style={{ height: `${Math.max(Math.round((t.revenue / maxRev) * 78), 10)}%` }}
                    />
                    <span className="text-muted fw-semibold" style={{ fontSize: "10px" }}>
                      {t.date.slice(5)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-4 eco-chart-side">
          <div className="card eco-card rounded-4 p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">Waste Distribution</h5>
              <span className="badge rounded-pill text-bg-success">{totalTons}t</span>
            </div>
            <div className="d-grid gap-3">
              {wasteDistribution.map((w) => (
                <div key={w.wasteType}>
                  <div className="d-flex justify-content-between small fw-semibold mb-1">
                    <span>{w.wasteType}</span>
                    <span className="text-primary">
                      {w.percent}% ({w.totalKg} kg)
                    </span>
                  </div>
                  <div className="progress rounded-pill" style={{ height: "8px" }}>
                    <div
                      className="progress-bar bg-success rounded-pill"
                      style={{ width: `${w.percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Pickups */}
      <div className="card eco-card rounded-4 overflow-hidden eco-print-block">
        <div className="card-header d-flex justify-content-between align-items-center py-3 border-bottom">
          <h5 className="fw-bold mb-0">Recent Pickup Requests</h5>
          <Link to="/admin/pickups" className="no-print small fw-bold text-primary text-decoration-none">
            View all requests →
          </Link>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead className="table-light">
              <tr>
                <th>ID</th>
                <th>Customer</th>
                <th>Waste</th>
                <th>Driver</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {recentPickups.map((p) => (
                <tr key={p._id}>
                  <td className="fw-bold">#{p.requestCode}</td>
                  <td>{p.user?.name || "Unknown"}</td>
                  <td>{p.wasteType || p.wasteTypes?.join(", ")}</td>
                  <td>{p.driverId?.name || "Unassigned"}</td>
                  <td>
                    <span className={`badge rounded-pill ${BADGE[p.status] || "text-bg-secondary"}`}>
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
