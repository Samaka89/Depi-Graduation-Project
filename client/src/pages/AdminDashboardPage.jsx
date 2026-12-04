// ============================================================================
// OWNER: YOUSSEF — ADMIN: DASHBOARD (KPIs, Trends, Breakdown & A4 PDF Report)
// ============================================================================
import { useState } from "react";
import { Link } from "react-router-dom";
import { Users, Truck, DollarSign, ShieldCheck, Download, Leaf, TrendingUp, Recycle } from "lucide-react";
import { adminApi } from "../api";
import { useAutoRefresh } from "../sync";

const STATUS_CLASS = {
  Pending: "pending",
  Assigned: "assigned",
  "In Progress": "progress",
  Completed: "completed",
  Awarded: "awarded",
  Cancelled: "cancelled",
};

const WASTE_COLORS = ["#0d631b", "#16a34a", "#0284c7", "#d97706", "#7c3aed", "#059669"];

const PERIOD_LABELS = {
  "7d": "Last 7 Days",
  "30d": "Last 30 Days",
  "12m": "Last 12 Months",
};

function RevenueTrendSvg({ trends, maxRev }) {
  if (!trends.length) {
    return (
      <div className="text-center text-muted py-5 small border rounded-3 trend-chart-bg">
        No pickup revenue data recorded for this period yet.
      </div>
    );
  }

  const width = 620;
  const height = 210;
  const pad = { top: 24, right: 16, bottom: 38, left: 46 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const niceMax = Math.max(Math.ceil(maxRev / 20) * 20, 20);
  const gridSteps = [0, 0.25, 0.5, 0.75, 1];
  const slotW = plotW / trends.length;
  const barW = Math.min(Math.max(slotW * 0.52, 16), 38);

  return (
    <div className="trend-chart-wrap rounded-3 border p-2 trend-chart-bg">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-100 d-block"
        style={{ height: "210px" }}
        role="img"
        aria-label="Revenue Trends Bar Chart"
      >
        <defs>
          <linearGradient id="ecoBarGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22c55e" />
            <stop offset="100%" stopColor="#0d631b" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines and Y-axis dollar labels */}
        {gridSteps.map((step) => {
          const y = pad.top + plotH * (1 - step);
          const val = Math.round(niceMax * step);
          return (
            <g key={step}>
              <line
                x1={pad.left}
                y1={y}
                x2={width - pad.right}
                y2={y}
                stroke={step === 0 ? "#94a3b8" : "#cbd5e1"}
                strokeWidth={step === 0 ? "1.2" : "0.8"}
                strokeDasharray={step === 0 ? undefined : "3 3"}
              />
              <text
                x={pad.left - 8}
                y={y + 3.5}
                textAnchor="end"
                fontSize="10"
                fontWeight="600"
                className="svg-axis-label"
              >
                ${val}
              </text>
            </g>
          );
        })}

        {/* Bars & Labels */}
        {trends.map((t, i) => {
          const xCenter = pad.left + slotW * i + slotW / 2;
          const ratio = niceMax > 0 ? t.revenue / niceMax : 0;
          const barH = t.revenue > 0 ? Math.max(ratio * plotH, 6) : 4;
          const x = xCenter - barW / 2;
          const y = pad.top + plotH - barH;
          const dateLabel = t.date.length > 7 ? t.date.slice(5) : t.date;

          return (
            <g key={t.date}>
              <title>{`${t.date}: $${t.revenue.toFixed(2)} (${t.pickups} pickups)`}</title>
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx="4"
                ry="4"
                fill={t.revenue > 0 ? "url(#ecoBarGradient)" : "#94a3b8"}
              />
              <text
                x={xCenter}
                y={y - 6}
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                className="svg-val-label"
              >
                ${Math.round(t.revenue)}
              </text>
              <text
                x={xCenter}
                y={pad.top + plotH + 14}
                textAnchor="middle"
                fontSize="10"
                fontWeight="600"
                className="svg-axis-label"
              >
                {dateLabel}
              </text>
              <text
                x={xCenter}
                y={pad.top + plotH + 26}
                textAnchor="middle"
                fontSize="8.5"
                className="svg-sub-label"
              >
                {t.pickups}p
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function AdminDashboardPage() {
  const [period, setPeriod] = useState("30d");
  const [data, setData] = useState(null);

  useAutoRefresh(() => {
    adminApi.get(`/admin/dashboard?period=${period}`).then((res) => setData(res.data.data));
  }, [period]);

  if (!data) return <p className="p-5 text-center text-muted">Loading dashboard...</p>;

  const { kpis, trends, wasteDistribution, totalTons, recentPickups } = data;
  const maxRev = Math.max(...trends.map((t) => t.revenue), 1);
  const periodRevenue = trends.reduce((sum, t) => sum + (t.revenue || 0), 0);
  const periodPickups = trends.reduce((sum, t) => sum + (t.pickups || 0), 0);
  const totalWasteKg = wasteDistribution.reduce((sum, w) => sum + (w.totalKg || 0), 0);
  const fleetPct = kpis.totalDrivers > 0 ? Math.round((kpis.activeDrivers / kpis.totalDrivers) * 100) : 0;

  function handleExportPdf() {
    const root = document.documentElement;
    const prevTheme = root.getAttribute("data-bs-theme");
    if (prevTheme === "dark") {
      root.setAttribute("data-bs-theme", "light");
    }
    const restore = () => {
      if (prevTheme) root.setAttribute("data-bs-theme", prevTheme);
      window.removeEventListener("afterprint", restore);
    };
    window.addEventListener("afterprint", restore);
    window.print();
    setTimeout(restore, 500);
  }

  return (
    <div className="d-flex flex-column gap-4 admin-print-page">
      {/* Executive PDF Header (Print Only) */}
      <div className="print-report-header d-none d-print-flex justify-content-between align-items-center pb-3 mb-1">
        <div className="d-flex align-items-center gap-3">
          <div className="print-brand-badge">
            <Leaf size={22} color="#0d631b" strokeWidth={2.2} />
          </div>
          <div>
            <div className="d-flex align-items-center gap-2">
              <h2 className="fw-bold mb-0" style={{ color: "#0d631b", fontSize: "20px" }}>
                Gaya Loop
              </h2>
              <span className="eco-pill green">Executive Report</span>
            </div>
            <div className="text-muted" style={{ fontSize: "11px" }}>
              Smart Recycling Performance, Revenue &amp; Fleet Operations Summary
            </div>
          </div>
        </div>
        <div className="text-end" style={{ fontSize: "11px" }}>
          <div className="fw-bold" style={{ color: "#0f172a" }}>
            Period: {PERIOD_LABELS[period] || period.toUpperCase()}
          </div>
          <div className="text-muted">
            Generated: {new Date().toLocaleDateString()} ·{" "}
            {new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </div>
        </div>
      </div>

      {/* Screen Header */}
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
            onClick={handleExportPdf}
            className="btn btn-primary btn-sm px-3 rounded-3 d-flex align-items-center gap-1"
          >
            <Download size={15} /> Export PDF
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="row g-3 eco-print-block eco-kpi-row">
        <div className="col-12 col-sm-6 col-lg-3 eco-kpi-col">
          <div className="card eco-card rounded-4 p-3 h-100">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="kpi-icon">
                <Users size={19} strokeWidth={2.2} />
              </span>
              <span className="eco-pill green">Active</span>
            </div>
            <span className="text-muted small fw-semibold">Total Users</span>
            <h3 className="fw-bold mt-1 mb-0">{kpis.totalUsers}</h3>
            <small className="text-muted print-sub" style={{ fontSize: "11px" }}>
              Registered eco-members
            </small>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3 eco-kpi-col">
          <div className="card eco-card rounded-4 p-3 h-100">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="kpi-icon orange">
                <Truck size={19} strokeWidth={2.2} />
              </span>
              <span className="eco-pill amber">{kpis.awaitingAssignment} pending</span>
            </div>
            <span className="text-muted small fw-semibold">Total Pickups</span>
            <h3 className="fw-bold mt-1 mb-0">{kpis.totalPickups}</h3>
            <small className="text-muted print-sub" style={{ fontSize: "11px" }}>
              {periodPickups} in {period.toUpperCase()} window
            </small>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3 eco-kpi-col">
          <div className="card eco-card rounded-4 p-3 h-100">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="kpi-icon">
                <DollarSign size={19} strokeWidth={2.2} />
              </span>
              <span className="eco-pill green">USD</span>
            </div>
            <span className="text-muted small fw-semibold">Total Revenue</span>
            <h3 className="fw-bold text-primary mt-1 mb-0">${kpis.totalRevenue}</h3>
            <small className="text-muted print-sub" style={{ fontSize: "11px" }}>
              ${periodRevenue.toFixed(2)} in {period.toUpperCase()}
            </small>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3 eco-kpi-col">
          <div className="card eco-card rounded-4 p-3 h-100">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="kpi-icon orange">
                <ShieldCheck size={19} strokeWidth={2.2} />
              </span>
              <span className="eco-pill blue">{fleetPct}% Fleet</span>
            </div>
            <span className="text-muted small fw-semibold">Active Drivers</span>
            <h3 className="fw-bold mt-1 mb-0">
              {kpis.activeDrivers} / {kpis.totalDrivers}
            </h3>
            <small className="text-muted print-sub" style={{ fontSize: "11px" }}>
              Dispatch ready drivers
            </small>
          </div>
        </div>
      </div>

      {/* Revenue Trends + Waste Distribution */}
      <div className="row g-3 eco-print-block eco-charts-row">
        <div className="col-12 col-lg-8 eco-chart-main">
          <div className="card eco-card rounded-4 p-3 p-md-4 h-100">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <div className="d-flex align-items-center gap-2">
                <TrendingUp size={18} className="text-primary" />
                <h5 className="fw-bold mb-0">Revenue Trends</h5>
              </div>
              <div className="d-flex align-items-center gap-2 small">
                <span className="eco-pill green">Period: ${periodRevenue.toFixed(2)}</span>
                <span className="eco-pill slate">{periodPickups} Pickups</span>
              </div>
            </div>
            <RevenueTrendSvg trends={trends} maxRev={maxRev} />
          </div>
        </div>

        <div className="col-12 col-lg-4 eco-chart-side">
          <div className="card eco-card rounded-4 p-3 p-md-4 h-100 d-flex flex-column justify-content-between">
            <div>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <div className="d-flex align-items-center gap-2">
                  <Recycle size={18} className="text-primary" />
                  <h5 className="fw-bold mb-0">Waste Distribution</h5>
                </div>
                <span className="eco-pill green">{totalTons}t</span>
              </div>
              <div className="d-grid gap-3">
                {wasteDistribution.map((w, idx) => {
                  const barColor = WASTE_COLORS[idx % WASTE_COLORS.length];
                  return (
                    <div key={w.wasteType}>
                      <div className="d-flex justify-content-between align-items-center small fw-semibold mb-1">
                        <span className="d-flex align-items-center gap-2">
                          <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">
                            <circle cx="4" cy="4" r="4" fill={barColor} />
                          </svg>
                          {w.wasteType}
                        </span>
                        <span className="text-primary">
                          {w.percent}% ({w.totalKg} kg)
                        </span>
                      </div>
                      <svg
                        width="100%"
                        height="8"
                        viewBox="0 0 200 8"
                        preserveAspectRatio="none"
                        className="d-block"
                        aria-label={`${w.wasteType}: ${w.percent}%`}
                      >
                        <rect x="0" y="0" width="200" height="8" rx="4" fill="#e2e8f0" className="svg-track" />
                        <rect
                          x="0"
                          y="0"
                          width={Math.max(w.percent * 2, 4)}
                          height="8"
                          rx="4"
                          fill={barColor}
                        />
                      </svg>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="mt-3 pt-2 border-top d-flex justify-content-between small text-muted">
              <span>Total Processed</span>
              <strong className="text-primary">
                {totalWasteKg.toFixed(1)} kg ({totalTons}t)
              </strong>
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
                <th>Weight</th>
                <th>Revenue</th>
                <th>Driver</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {recentPickups.map((p) => {
                const kg = p.actualWeightKg || p.estimatedWeightKg || 0;
                const statusCls = STATUS_CLASS[p.status] || "slate";
                return (
                  <tr key={p._id}>
                    <td className="fw-bold">#{p.requestCode}</td>
                    <td>{p.user?.name || "Unknown"}</td>
                    <td>{p.wasteType || p.wasteTypes?.join(", ")}</td>
                    <td>{kg} kg</td>
                    <td className="fw-semibold">
                      {p.revenueAmount > 0 ? `$${p.revenueAmount.toFixed(2)}` : "—"}
                    </td>
                    <td>{p.driverId?.name || "Unassigned"}</td>
                    <td>
                      <span className={`eco-pill ${statusCls}`}>{p.status}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Executive Print Footer */}
      <div
        className="print-report-footer d-none d-print-flex justify-content-between align-items-center pt-2 border-top text-muted"
        style={{ fontSize: "10px" }}
      >
        <span>Gaya Loop Smart Recycling Platform · Automated Operations Summary</span>
        <span>
          Total Fleet: {kpis.activeDrivers}/{kpis.totalDrivers} Active · Total CO₂ Impact Tracked
        </span>
      </div>
    </div>
  );
}
