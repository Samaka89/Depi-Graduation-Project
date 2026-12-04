// ============================================================================
// OWNER: ZEYAD — ADMIN: CRUD CONSOLE (Users, Drivers, Factories, Smart Bins)
// ============================================================================
import { useEffect, useState } from "react";
import { adminApi } from "../api";
import { useAutoRefresh } from "../sync";
import AddressMapModal from "../components/AddressMapModal";
import MapPreviewBox from "../components/MapPreviewBox";

const CONFIG = {
  // ── ZEYAD: ADMIN Users Management ──────────────────────────────────────────
  users: { title: "Users", cols: ["name", "email", "phone", "points", "status"], canAdd: false },
  // ── ZEYAD: ADMIN Drivers Management ────────────────────────────────────────
  drivers: {
    title: "Drivers",
    cols: ["driverCode", "name", "phone", "vehicleType", "status"],
    addFields: ["name", "email", "phone", "vehicleType"],
    editFields: [
      { key: "name", label: "Name", type: "text" },
      { key: "phone", label: "Phone", type: "text" },
      { key: "vehicleType", label: "Vehicle Type", type: "text" },
      { key: "status", label: "Status", type: "select", options: ["active", "suspended", "pending"] },
    ],
    canAdd: true,
  },
  // ── ZEYAD: ADMIN Factories Management ──────────────────────────────────────
  factories: {
    title: "Recycling Factories",
    cols: ["name", "city", "phone", "capacityLevel", "status"],
    addFields: ["name", "city", "phone", "address"],
    editFields: [
      { key: "name", label: "Name", type: "text" },
      { key: "city", label: "City", type: "text" },
      { key: "phone", label: "Phone", type: "text" },
      { key: "address", label: "Address", type: "text" },
      { key: "capacityLevel", label: "Capacity", type: "select", options: ["low", "medium", "high"] },
      { key: "status", label: "Status", type: "select", options: ["Active", "Inactive"] },
    ],
    canAdd: true,
    hasMap: true,
  },
  // ── ZEYAD: ADMIN Smart Bins Management ─────────────────────────────────────
  bins: {
    title: "Smart Bins",
    cols: ["code", "location", "city", "fillLevel", "status"],
    addFields: ["code", "location", "city", "wasteType"],
    editFields: [
      { key: "location", label: "Location", type: "text" },
      { key: "city", label: "City", type: "text" },
      { key: "wasteType", label: "Waste Type", type: "text" },
      { key: "fillLevel", label: "Fill Level (%)", type: "number", min: 0, max: 100 },
      { key: "status", label: "Status", type: "select", options: ["Active", "Full", "Maintenance", "Inactive"] },
    ],
    canAdd: true,
    hasMap: true,
  },
};

export default function AdminCrudPage({ resource }) {
  const cfg = CONFIG[resource];
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({});
  const [search, setSearch] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [previewRow, setPreviewRow] = useState(null);
  const [editRow, setEditRow] = useState(null);

  function load() {
    adminApi.get(`/admin/${resource}`).then((res) => setRows(res.data.data || []));
  }

  useEffect(() => {
    setForm({});
    setSearch("");
    setPreviewRow(null);
    setEditRow(null);
  }, [resource]);

  useAutoRefresh(load, [resource]);

  async function handleAdd(e) {
    e.preventDefault();
    await adminApi.post(`/admin/${resource}`, form);
    setForm({});
    load();
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    if (!editRow) return;
    const body = {};
    for (const f of cfg.editFields) {
      body[f.key] = f.type === "number" ? Number(editRow[f.key]) : editRow[f.key];
    }
    await adminApi.patch(`/admin/${resource}/${editRow._id}`, body);
    setEditRow(null);
    load();
  }

  async function handleToggleUserStatus(user) {
    const nextStatus = user.status === "suspended" ? "active" : "suspended";
    await adminApi.patch(`/admin/users/${user._id}/status`, { status: nextStatus });
    load();
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this record?")) return;
    await adminApi.delete(`/admin/${resource}/${id}`);
    load();
  }

  function handleMapPick(loc) {
    if (editRow) {
      setEditRow((prev) => ({
        ...prev,
        city: loc.city || prev.city || "",
        ...(resource === "factories" ? { address: loc.street || prev.address || "" } : {}),
        ...(resource === "bins" ? { location: loc.street || prev.location || "" } : {}),
      }));
      return;
    }
    setForm((prev) => ({
      ...prev,
      city: loc.city || prev.city || "",
      ...(resource === "factories" ? { address: loc.street || prev.address || "" } : {}),
      ...(resource === "bins" ? { location: loc.street || prev.location || "" } : {}),
    }));
  }

  const filteredRows = rows.filter((r) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return cfg.cols.some((c) => String(r[c] ?? "").toLowerCase().includes(q));
  });

  return (
    <div className="d-flex flex-column gap-3">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h3 className="fw-bold mb-0">{cfg.title}</h3>
          <small className="text-muted">Manage {cfg.title.toLowerCase()} records</small>
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={`Search ${cfg.title.toLowerCase()}...`}
          className="form-control form-control-sm rounded-3 shadow-sm"
          style={{ maxWidth: "240px", width: "100%" }}
        />
      </div>

      {cfg.canAdd && (
        <div className="card eco-card rounded-4 p-3">
          <form onSubmit={handleAdd} className="row g-2 align-items-end">
            {cfg.addFields.map((f) => (
              <div key={f} className="col-12 col-sm-6 col-md-3">
                <label className="form-label small text-muted mb-1 text-capitalize">{f}</label>
                <input
                  className="form-control form-control-sm rounded-3"
                  value={form[f] || ""}
                  onChange={(e) => setForm({ ...form, [f]: e.target.value })}
                  required={["name", "code", "location"].includes(f)}
                />
              </div>
            ))}
            {cfg.hasMap && (
              <div className="col-auto">
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="btn btn-outline-success btn-sm px-3 rounded-3"
                >
                  Pick on Map
                </button>
              </div>
            )}
            <div className="col-auto">
              <button type="submit" className="btn btn-primary btn-sm px-3 rounded-3">
                + Add
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card eco-card rounded-4 overflow-hidden">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead className="table-light">
              <tr>
                {cfg.cols.map((c) => (
                  <th key={c} className="text-capitalize">
                    {c}
                  </th>
                ))}
                <th className="text-end">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((r) => (
                <tr key={r._id}>
                  {cfg.cols.map((c) => (
                    <td key={c}>{String(r[c] ?? "—")}</td>
                  ))}
                  <td className="text-end">
                    <div className="d-inline-flex flex-wrap justify-content-end gap-1">
                      {cfg.hasMap && (
                        <button
                          type="button"
                          onClick={() => setPreviewRow(r)}
                          className="btn btn-outline-primary btn-sm rounded-2"
                        >
                          Map
                        </button>
                      )}
                      {resource === "users" && (
                        <button
                          type="button"
                          onClick={() => handleToggleUserStatus(r)}
                          className={`btn btn-sm rounded-2 ${
                            r.status === "suspended" ? "btn-outline-success" : "btn-outline-warning"
                          }`}
                        >
                          {r.status === "suspended" ? "Activate" : "Suspend"}
                        </button>
                      )}
                      {cfg.editFields && (
                        <button
                          type="button"
                          onClick={() => setEditRow({ ...r })}
                          className="btn btn-outline-secondary btn-sm rounded-2"
                        >
                          Edit
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(r._id)}
                        className="btn btn-outline-danger btn-sm rounded-2"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AddressMapModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        pickOnly
        onPickLocation={handleMapPick}
      />

      {editRow && cfg.editFields && (
        <div className="modal d-block bg-dark bg-opacity-50" onClick={() => setEditRow(null)}>
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content rounded-4 border-0 shadow p-3">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="fw-bold text-primary mb-0">
                  Edit {editRow.name || editRow.code}
                </h6>
                <button type="button" className="btn-close" onClick={() => setEditRow(null)} />
              </div>
              <form onSubmit={handleSaveEdit} className="d-grid gap-2">
                {cfg.editFields.map((f) => (
                  <div key={f.key}>
                    <label className="form-label small text-muted mb-1">{f.label}</label>
                    {f.type === "select" ? (
                      <select
                        className="form-select form-select-sm rounded-3"
                        value={editRow[f.key] ?? ""}
                        onChange={(e) => setEditRow({ ...editRow, [f.key]: e.target.value })}
                      >
                        {f.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={f.type}
                        min={f.min}
                        max={f.max}
                        className="form-control form-control-sm rounded-3"
                        value={editRow[f.key] ?? ""}
                        onChange={(e) => setEditRow({ ...editRow, [f.key]: e.target.value })}
                      />
                    )}
                  </div>
                ))}
                <div className="d-flex justify-content-between align-items-center mt-2">
                  {cfg.hasMap ? (
                    <button
                      type="button"
                      onClick={() => setPickerOpen(true)}
                      className="btn btn-outline-success btn-sm rounded-3"
                    >
                      Pick on Map
                    </button>
                  ) : (
                    <span />
                  )}
                  <div className="d-flex gap-2">
                    <button
                      type="button"
                      onClick={() => setEditRow(null)}
                      className="btn btn-outline-secondary btn-sm rounded-3"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary btn-sm px-3 rounded-3">
                      Save
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {previewRow && (
        <div className="modal d-block bg-dark bg-opacity-50" onClick={() => setPreviewRow(null)}>
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content rounded-4 border-0 shadow p-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <h6 className="fw-bold text-primary mb-0">
                  {previewRow.name || previewRow.code}
                </h6>
                <button type="button" className="btn-close" onClick={() => setPreviewRow(null)} />
              </div>
              <MapPreviewBox
                query={[previewRow.address || previewRow.location, previewRow.city]
                  .filter(Boolean)
                  .join(", ")}
                label={[previewRow.address || previewRow.location, previewRow.city]
                  .filter(Boolean)
                  .join(", ")}
                height={240}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
