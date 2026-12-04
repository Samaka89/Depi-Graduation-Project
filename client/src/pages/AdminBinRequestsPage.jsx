// ============================================================================
// OWNER: YOUSSEF — ADMIN: BIN REQUESTS (Approve, Deliver & Inspect Orders)
// ============================================================================
import { useState } from "react";
import { adminApi } from "../api";
import { useAutoRefresh } from "../sync";
import MapPreviewBox from "../components/MapPreviewBox";

const BADGE = {
  Pending: "text-bg-warning",
  Assigned: "text-bg-primary",
  Delivered: "text-bg-success",
  Rejected: "text-bg-danger",
  Cancelled: "text-bg-danger",
};

const DEFAULT_PRICES = { Small: 10, Medium: 18, Large: 25, Smart: 45 };

export default function AdminBinRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [prices, setPrices] = useState(DEFAULT_PRICES);
  const [effectiveFrom, setEffectiveFrom] = useState("");
  const [priceMsg, setPriceMsg] = useState("");
  const [savingPrices, setSavingPrices] = useState(false);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0, pendingCount: 0 });
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [mapItem, setMapItem] = useState(null);

  async function loadBins() {
    const res = await adminApi.get("/admin/bin-requests", { params: { status, search, page } });
    setRequests(res.data.data);
    if (res.data.prices) setPrices(res.data.prices);
    if (res.data.priceEffectiveFrom) setEffectiveFrom(res.data.priceEffectiveFrom);
    setMeta(res.data.meta);
  }

  useAutoRefresh(loadBins, [status, search, page]);

  async function changeStatus(id, nextStatus) {
    const adminNote = window.prompt(`Optional note for "${nextStatus}":`, "") || "";
    await adminApi.patch(`/admin/bin-requests/${id}/status`, { status: nextStatus, adminNote });
    loadBins();
  }

  async function savePrices(e) {
    e.preventDefault();
    setPriceMsg("");
    setSavingPrices(true);
    try {
      const res = await adminApi.put("/admin/bin-prices", prices);
      setPrices(res.data.data);
      if (res.data.effectiveFrom) setEffectiveFrom(res.data.effectiveFrom);
      setPriceMsg("Saved! Applies only to new requests from now on.");
      loadBins();
    } catch (err) {
      setPriceMsg(err.response?.data?.message || "Failed to update prices");
    } finally {
      setSavingPrices(false);
    }
  }

  function calcFallbackTotal(r) {
    if (r.totalPrice > 0) return r.totalPrice;
    if (r.items?.length) {
      return r.items.reduce(
        (sum, it) => sum + (it.quantity || 1) * (it.unitPrice ?? DEFAULT_PRICES[it.binType] ?? 0),
        0
      );
    }
    return (r.binTypes || []).reduce((sum, bt) => sum + (DEFAULT_PRICES[bt] ?? 0), 0);
  }

  return (
    <div className="d-flex flex-column gap-3">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h3 className="fw-bold mb-0">Bin Requests</h3>
          <small className="text-muted">Manage bin unit prices, quantities, and delivery status</small>
        </div>
        <span className="badge rounded-pill text-bg-warning px-3 py-2">
          {meta.pendingCount} pending
        </span>
      </div>

      {/* Live Bin Unit Pricing Control */}
      <form onSubmit={savePrices} className="card eco-card rounded-4 p-3">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <div>
            <strong className="small text-primary">Bin Unit Prices ($ USD) — Applies to New Requests Only</strong>
            {effectiveFrom && (
              <div className="text-muted" style={{ fontSize: "11px" }}>
                Effective from: {new Date(effectiveFrom).toLocaleString()}
              </div>
            )}
          </div>
          {priceMsg && <span className="small text-success fw-semibold">{priceMsg}</span>}
        </div>
        <div className="row g-2 align-items-end">
          {["Small", "Medium", "Large", "Smart"].map((type) => (
            <div className="col-6 col-sm-3 col-md-2" key={type}>
              <label className="form-label small text-muted mb-1">{type} ($)</label>
              <input
                type="number"
                min={0}
                step="0.5"
                required
                className="form-control form-control-sm rounded-3"
                value={prices[type] ?? 0}
                onChange={(e) => setPrices({ ...prices, [type]: Number(e.target.value) })}
              />
            </div>
          ))}
          <div className="col-12 col-md-4 d-flex justify-content-md-end">
            <button
              type="submit"
              disabled={savingPrices}
              className="btn btn-primary btn-sm px-3 rounded-3"
            >
              {savingPrices ? "Saving..." : "Save Prices"}
            </button>
          </div>
        </div>
      </form>

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div className="period-selector border rounded-3 p-1 d-flex flex-wrap gap-1 shadow-sm">
          {["all", "Pending", "Approved", "Delivered", "Rejected"].map((t) => (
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
          placeholder="Search BIN code..."
          className="form-control form-control-sm rounded-3 shadow-sm"
          style={{ maxWidth: "240px", width: "100%" }}
        />
      </div>

      <div className="card eco-card rounded-4 overflow-hidden">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead className="table-light">
              <tr>
                <th>Code</th>
                <th>Customer</th>
                <th>Address</th>
                <th>Items &amp; Qty</th>
                <th>Total Price</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => {
                const total = calcFallbackTotal(r);
                return (
                  <tr key={r._id}>
                    <td className="fw-bold text-nowrap">#{r.requestCode}</td>
                    <td>{r.user?.name || "Unknown"}</td>
                    <td>
                      <div>{r.address?.street || r.addressSnapshot?.street}</div>
                      <button
                        type="button"
                        onClick={() => setMapItem(r)}
                        className="btn btn-link btn-sm p-0 text-primary text-decoration-none fw-semibold"
                      >
                        View on Map
                      </button>
                    </td>
                    <td>
                      {r.items?.length
                        ? r.items.map((it) => `${it.quantity}× ${it.binType}`).join(", ")
                        : (r.binTypes || []).map((bt) => `1× ${bt}`).join(", ")}
                    </td>
                    <td className="fw-bold text-primary">${total}</td>
                    <td>
                      <span className={`badge rounded-pill ${BADGE[r.status] || "text-bg-secondary"}`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="text-end">
                      <div className="d-inline-flex flex-wrap justify-content-end gap-1">
                        {r.status === "Pending" && (
                          <>
                            <button
                              type="button"
                              onClick={() => changeStatus(r._id, "Approved")}
                              className="btn btn-outline-primary btn-sm rounded-2"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => changeStatus(r._id, "Rejected")}
                              className="btn btn-outline-danger btn-sm rounded-2"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {["Pending", "Approved"].includes(r.status) && (
                          <button
                            type="button"
                            onClick={() => changeStatus(r._id, "Delivered")}
                            className="btn btn-success btn-sm rounded-2"
                          >
                            Delivered
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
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

      {mapItem && (
        <div className="modal d-block bg-dark bg-opacity-50" onClick={() => setMapItem(null)}>
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content rounded-4 border-0 shadow p-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <h6 className="fw-bold text-primary mb-0">
                  Delivery Location · #{mapItem.requestCode}
                </h6>
                <button type="button" className="btn-close" onClick={() => setMapItem(null)} />
              </div>
              <MapPreviewBox
                lat={mapItem.address?.lat}
                lng={mapItem.address?.lng}
                query={[
                  mapItem.address?.street || mapItem.addressSnapshot?.street,
                  mapItem.address?.city || mapItem.addressSnapshot?.city,
                ]
                  .filter(Boolean)
                  .join(", ")}
                label={mapItem.address?.street || mapItem.addressSnapshot?.street}
                height={240}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
