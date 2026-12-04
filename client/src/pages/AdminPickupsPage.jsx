// ============================================================================
// OWNER: YOUSSEF — ADMIN: PICKUP REQUESTS (Assign Drivers, Factories & Points)
// ============================================================================
import { useState } from "react";
import { adminApi } from "../api";
import { useAutoRefresh } from "../sync";
import MapPreviewBox from "../components/MapPreviewBox";

const BADGE = {
  Pending: "text-bg-warning",
  Assigned: "text-bg-primary",
  "In Progress": "text-bg-info",
  Completed: "text-bg-success",
  Awarded: "text-bg-success",
  Cancelled: "text-bg-danger",
};

export default function AdminPickupsPage() {
  const [pickups, setPickups] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [factories, setFactories] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0, pendingCount: 0 });
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [msg, setMsg] = useState("");

  const [selected, setSelected] = useState(null);
  const [mode, setMode] = useState("");
  const [driverId, setDriverId] = useState("");
  const [factoryId, setFactoryId] = useState("");
  const [weight, setWeight] = useState(20);
  const [points, setPoints] = useState(200);
  const [pickupRate, setPickupRate] = useState(1.8);
  const [rateEffectiveFrom, setRateEffectiveFrom] = useState("");
  const [savingRate, setSavingRate] = useState(false);

  async function loadPickups() {
    const res = await adminApi.get("/admin/pickups", { params: { status, search, page } });
    setPickups(res.data.data);
    if (res.data.pickupRatePerKg !== undefined) setPickupRate(res.data.pickupRatePerKg);
    if (res.data.rateEffectiveFrom) setRateEffectiveFrom(res.data.rateEffectiveFrom);
    setMeta(res.data.meta);
  }

  async function savePickupRate(e) {
    e.preventDefault();
    setSavingRate(true);
    try {
      const res = await adminApi.put("/admin/pickup-rate", { pickupRatePerKg: pickupRate });
      setPickupRate(res.data.pickupRatePerKg);
      if (res.data.effectiveFrom) setRateEffectiveFrom(res.data.effectiveFrom);
      setMsg("Pickup rate saved for newly completed pickups!");
    } catch (err) {
      setMsg(err.response?.data?.message || "Failed to update rate");
    } finally {
      setSavingRate(false);
    }
  }

  useAutoRefresh(loadPickups, [status, search, page]);

  useAutoRefresh(() => {
    adminApi.get("/admin/drivers/active").then((r) => setDrivers(r.data.data));
    adminApi.get("/admin/factories").then((r) => setFactories(r.data.data));
  }, []);

  async function handleAction(e) {
    e.preventDefault();
    try {
      if (mode === "assign") {
        await adminApi.patch(`/admin/pickups/${selected._id}/assign`, { driverId, factoryId });
        setMsg("Driver assigned");
      } else if (mode === "complete") {
        await adminApi.patch(`/admin/pickups/${selected._id}/status`, {
          status: "Completed",
          actualWeightKg: weight,
        });
        setMsg("Pickup completed");
      } else if (mode === "award") {
        await adminApi.post(`/admin/pickups/${selected._id}/award-points`, { points });
        setMsg("Points awarded");
      }
      setMode("");
      loadPickups();
    } catch (err) {
      setMsg(err.response?.data?.message || "Action failed");
    }
  }

  async function quickStatus(id, nextStatus) {
    await adminApi.patch(`/admin/pickups/${id}/status`, { status: nextStatus });
    setMsg(`Updated to ${nextStatus}`);
    loadPickups();
  }

  async function exportCsv() {
    const res = await adminApi.get("/admin/pickups/export/csv", { responseType: "blob" });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement("a");
    a.href = url;
    a.download = "pickups.csv";
    a.click();
  }

  return (
    <div className="d-flex flex-column gap-3">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h3 className="fw-bold mb-0">Pickup Requests</h3>
          <small className="text-muted">
            Manage driver assignment, status updates, and ECO points
          </small>
        </div>
        <div className="d-flex align-items-center gap-2">
          <span className="badge rounded-pill text-bg-warning px-3 py-2">
            {meta.pendingCount} pending
          </span>
          <button
            type="button"
            onClick={exportCsv}
            className="btn btn-outline-secondary btn-sm rounded-3 px-3 shadow-sm"
          >
            Export CSV
          </button>
        </div>
      </div>

      {msg && <div className="alert alert-success py-2 small rounded-3 mb-0">{msg}</div>}

      <form
        onSubmit={savePickupRate}
        className="card eco-card rounded-4 p-3 d-flex flex-wrap flex-sm-row align-items-sm-center justify-content-between gap-2"
      >
        <div>
          <strong className="small text-primary">Pickup Revenue Rate ($/kg) — Applies to New Completions Only</strong>
          {rateEffectiveFrom && (
            <div className="text-muted" style={{ fontSize: "11px" }}>
              Effective from: {new Date(rateEffectiveFrom).toLocaleString()}
            </div>
          )}
        </div>
        <div className="d-flex align-items-center gap-2">
          <input
            type="number"
            min={0}
            step="0.1"
            required
            className="form-control form-control-sm rounded-3"
            style={{ width: "100px" }}
            value={pickupRate}
            onChange={(e) => setPickupRate(Number(e.target.value))}
          />
          <button type="submit" disabled={savingRate} className="btn btn-primary btn-sm px-3 rounded-3">
            {savingRate ? "Saving..." : "Save Rate"}
          </button>
        </div>
      </form>

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div className="period-selector border rounded-3 p-1 d-flex flex-wrap gap-1 shadow-sm">
          {["all", "Pending", "Assigned", "In Progress", "Completed", "Awarded"].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setStatus(t);
                setPage(1);
              }}
              className={`btn btn-sm rounded-2 text-capitalize ${status === t ? "btn-primary" : "btn-light border-0 text-muted"}`}
            >
              {t}
            </button>
          ))}
        </div>
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search code or waste..."
          className="form-control form-control-sm rounded-3 shadow-sm"
          style={{ maxWidth: "240px", width: "100%" }}
        />
      </div>

      <div className="card eco-card rounded-4 overflow-hidden">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead className="table-light">
              <tr>
                <th>ID</th>
                <th>Customer</th>
                <th>Waste</th>
                <th>Status</th>
                <th>Driver</th>
                <th>Revenue</th>
                <th>Points</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pickups.map((p) => (
                <tr key={p._id}>
                  <td className="fw-bold text-nowrap">#{p.requestCode}</td>
                  <td>{p.user?.name || "Unknown"}</td>
                  <td>{p.wasteType || p.wasteTypes?.join(", ")}</td>
                  <td>
                    <span className={`badge rounded-pill ${BADGE[p.status] || "text-bg-secondary"}`}>
                      {p.status}
                    </span>
                  </td>
                  <td>{p.driverId?.name || "Unassigned"}</td>
                  <td className="fw-semibold text-primary">
                    {p.revenueAmount > 0 ? `$${p.revenueAmount.toFixed(2)}` : "—"}
                  </td>
                  <td>{p.pointsAwarded ? `+${p.pointsAwarded}` : "—"}</td>
                  <td className="text-end">
                    <div className="d-inline-flex flex-wrap justify-content-end gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setSelected(p);
                          setMode("details");
                        }}
                        className="btn btn-outline-secondary btn-sm rounded-2"
                      >
                        Details
                      </button>
                      {["Pending", "Assigned"].includes(p.status) && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelected(p);
                            setDriverId(p.driverId?._id || "");
                            setFactoryId(p.factoryId?._id || "");
                            setMode("assign");
                          }}
                          className="btn btn-outline-success btn-sm rounded-2"
                        >
                          Assign
                        </button>
                      )}
                      {p.status === "Assigned" && (
                        <button
                          type="button"
                          onClick={() => quickStatus(p._id, "In Progress")}
                          className="btn btn-outline-primary btn-sm rounded-2"
                        >
                          On Way
                        </button>
                      )}
                      {["Assigned", "In Progress"].includes(p.status) && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelected(p);
                            setWeight(p.estimatedWeightKg || 20);
                            setMode("complete");
                          }}
                          className="btn btn-success btn-sm rounded-2"
                        >
                          Complete
                        </button>
                      )}
                      {p.status === "Completed" && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelected(p);
                            setPoints(200);
                            setMode("award");
                          }}
                          className="btn btn-warning btn-sm rounded-2"
                        >
                          Award
                        </button>
                      )}
                      {["Pending", "Assigned"].includes(p.status) && (
                        <button
                          type="button"
                          onClick={() => quickStatus(p._id, "Cancelled")}
                          className="btn btn-outline-danger btn-sm rounded-2"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card-footer border-top d-flex justify-content-between align-items-center small py-2.5">
          <span className="text-muted">
            Page {meta.page} of {meta.totalPages} ({meta.total} total)
          </span>
          <div className="d-flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="btn btn-outline-secondary btn-sm rounded-3"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= meta.totalPages}
              onClick={() => setPage(page + 1)}
              className="btn btn-outline-secondary btn-sm rounded-3"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Modal */}
      {mode && selected && (
        <div className="modal d-block bg-dark bg-opacity-50" onClick={() => setMode("")}>
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header border-0 pb-0">
                <h5 className="modal-title fw-bold text-primary">
                  {mode === "details" && `Pickup #${selected.requestCode}`}
                  {mode === "assign" && "Assign Driver & Factory"}
                  {mode === "complete" && "Complete Pickup"}
                  {mode === "award" && "Award ECO Points"}
                </h5>
                <button type="button" className="btn-close" onClick={() => setMode("")} />
              </div>

              {mode === "details" ? (
                <div className="modal-body small d-grid gap-2">
                  <div className="p-2.5 bg-light rounded-3">
                    <b>Customer:</b> {selected.user?.name} ({selected.user?.email})
                  </div>
                  <div className="p-2.5 bg-light rounded-3">
                    <b>Address:</b> {selected.address?.street || selected.addressSnapshot?.street},{" "}
                    {selected.address?.city || selected.addressSnapshot?.city}
                  </div>
                  <MapPreviewBox
                    lat={selected.address?.lat}
                    lng={selected.address?.lng}
                    query={[
                      selected.address?.street || selected.addressSnapshot?.street,
                      selected.address?.city || selected.addressSnapshot?.city,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                    label={selected.address?.street || selected.addressSnapshot?.street}
                    height={190}
                  />
                  <div className="p-2.5 bg-light rounded-3">
                    <b>Waste:</b> {selected.wasteType || selected.wasteTypes?.join(", ")} (
                    {selected.actualWeightKg || selected.estimatedWeightKg} kg)
                  </div>
                  <div className="p-2.5 bg-light rounded-3">
                    <b>Driver:</b> {selected.driverId?.name || "Unassigned"}
                  </div>
                  <div className="p-2.5 bg-light rounded-3">
                    <b>Factory:</b> {selected.factoryId?.name || "Unassigned"}
                  </div>
                  <button
                    type="button"
                    onClick={() => setMode("")}
                    className="btn btn-primary btn-sm rounded-3 mt-2"
                  >
                    Close
                  </button>
                </div>
              ) : (
                <form onSubmit={handleAction} className="modal-body d-grid gap-3">
                  {mode === "assign" && (
                    <>
                      <select
                        className="form-select rounded-3"
                        value={driverId}
                        onChange={(e) => setDriverId(e.target.value)}
                        required
                      >
                        <option value="">Select active driver...</option>
                        {drivers.map((d) => (
                          <option key={d._id} value={d._id}>
                            {d.name} ({d.vehicleType})
                          </option>
                        ))}
                      </select>
                      <select
                        className="form-select rounded-3"
                        value={factoryId}
                        onChange={(e) => setFactoryId(e.target.value)}
                      >
                        <option value="">Optional factory...</option>
                        {factories.map((f) => (
                          <option key={f._id} value={f._id}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                    </>
                  )}
                  {mode === "complete" && (
                    <div className="d-grid gap-2">
                      <div>
                        <label className="form-label small fw-bold text-muted">Actual Weight (kg)</label>
                        <input
                          type="number"
                          className="form-control rounded-3"
                          value={weight}
                          onChange={(e) => setWeight(e.target.value)}
                          min={1}
                          required
                        />
                      </div>
                      <div className="small text-muted bg-light rounded-3 p-2">
                        Estimated Revenue: <strong className="text-primary">${(Number(weight || 0) * Number(pickupRate || 0)).toFixed(2)}</strong> (${Number(pickupRate || 0).toFixed(2)}/kg)
                      </div>
                    </div>
                  )}
                  {mode === "award" && (
                    <div>
                      <label className="form-label small fw-bold text-muted">ECO Points (10 - 5000)</label>
                      <input
                        type="number"
                        className="form-control rounded-3"
                        value={points}
                        onChange={(e) => setPoints(e.target.value)}
                        min={10}
                        max={5000}
                        required
                      />
                    </div>
                  )}
                  <div className="d-flex justify-content-end gap-2">
                    <button
                      type="button"
                      onClick={() => setMode("")}
                      className="btn btn-outline-secondary btn-sm rounded-3"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary btn-sm px-4 rounded-3">
                      Confirm
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
