import { useState } from "react";
import { adminApi } from "../api";
import { useAutoRefresh } from "../sync";

const BADGE = {
  Pending: "text-bg-warning",
  Approved: "text-bg-primary",
  Delivered: "text-bg-success",
  Rejected: "text-bg-danger",
  Cancelled: "text-bg-danger",
};

export default function AdminBinRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0, pendingCount: 0 });
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  async function loadBins() {
    const res = await adminApi.get("/admin/bin-requests", { params: { status, search, page } });
    setRequests(res.data.data);
    setMeta(res.data.meta);
  }

  useAutoRefresh(loadBins, [status, search, page]);

  async function changeStatus(id, nextStatus) {
    const adminNote = window.prompt(`Optional note for "${nextStatus}":`, "") || "";
    await adminApi.patch(`/admin/bin-requests/${id}/status`, { status: nextStatus, adminNote });
    loadBins();
  }

  return (
    <div className="d-flex flex-column gap-3">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h3 className="fw-bold mb-0">Bin Requests</h3>
          <small className="text-muted">Approve, deliver, or reject smart bin requests</small>
        </div>
        <span className="badge rounded-pill text-bg-warning px-3 py-2">
          {meta.pendingCount} pending
        </span>
      </div>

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
                <th>Bin Types</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r._id}>
                  <td className="fw-bold text-nowrap">#{r.requestCode}</td>
                  <td>{r.user?.name || "Unknown"}</td>
                  <td>{r.address?.street || r.addressSnapshot?.street}</td>
                  <td>
                    {r.items?.length
                      ? r.items.map((it) => `${it.quantity}× ${it.binType}`).join(", ")
                      : (r.binTypes || []).join(", ")}
                    {r.totalPrice > 0 && (
                      <span className="ms-2 badge rounded-pill text-bg-success bg-opacity-10 text-success">
                        ${r.totalPrice}
                      </span>
                    )}
                  </td>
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
    </div>
  );
}
