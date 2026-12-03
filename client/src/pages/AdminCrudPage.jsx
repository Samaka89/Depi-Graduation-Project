import { useEffect, useState } from "react";
import { adminApi } from "../api";
import { useAutoRefresh } from "../sync";
import AddressMapModal from "../components/AddressMapModal";
import MapPreviewBox from "../components/MapPreviewBox";

const CONFIG = {
  users: { title: "Users", cols: ["name", "email", "phone", "points"], canAdd: false },
  drivers: {
    title: "Drivers",
    cols: ["driverCode", "name", "phone", "vehicleType", "status"],
    addFields: ["name", "email", "phone", "vehicleType"],
    canAdd: true,
  },
  factories: {
    title: "Recycling Factories",
    cols: ["name", "city", "phone", "capacityLevel", "status"],
    addFields: ["name", "city", "phone", "address"],
    canAdd: true,
    hasMap: true,
  },
  bins: {
    title: "Smart Bins",
    cols: ["code", "location", "city", "fillLevel", "status"],
    addFields: ["code", "location", "city", "wasteType"],
    canAdd: true,
    hasMap: true,
  },
};

export default function AdminCrudPage({ resource }) {
  const cfg = CONFIG[resource];
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({});
  const [pickerOpen, setPickerOpen] = useState(false);
  const [previewRow, setPreviewRow] = useState(null);

  function load() {
    adminApi.get(`/admin/${resource}`).then((res) => setRows(res.data.data || []));
  }

  useEffect(() => {
    setForm({});
    setPreviewRow(null);
  }, [resource]);

  useAutoRefresh(load, [resource]);

  async function handleAdd(e) {
    e.preventDefault();
    await adminApi.post(`/admin/${resource}`, form);
    setForm({});
    load();
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this record?")) return;
    await adminApi.delete(`/admin/${resource}/${id}`);
    load();
  }

  function handleMapPick(loc) {
    setForm((prev) => ({
      ...prev,
      city: loc.city || prev.city || "",
      ...(resource === "factories" ? { address: loc.street || prev.address || "" } : {}),
      ...(resource === "bins" ? { location: loc.street || prev.location || "" } : {}),
    }));
  }

  return (
    <div className="d-flex flex-column gap-3">
      <div>
        <h3 className="fw-bold mb-0">{cfg.title}</h3>
        <small className="text-muted">Manage {cfg.title.toLowerCase()} records</small>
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
              {rows.map((r) => (
                <tr key={r._id}>
                  {cfg.cols.map((c) => (
                    <td key={c}>{String(r[c] ?? "—")}</td>
                  ))}
                  <td className="text-end">
                    <div className="d-inline-flex gap-1">
                      {cfg.hasMap && (
                        <button
                          type="button"
                          onClick={() => setPreviewRow(r)}
                          className="btn btn-outline-primary btn-sm rounded-2"
                        >
                          Map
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
