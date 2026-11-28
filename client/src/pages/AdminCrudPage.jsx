import { useEffect, useState } from "react";
import { adminApi } from "../api";
import { useAutoRefresh } from "../sync";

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
  },
  bins: {
    title: "Smart Bins",
    cols: ["code", "location", "city", "fillLevel", "status"],
    addFields: ["code", "location", "city", "wasteType"],
    canAdd: true,
  },
};

export default function AdminCrudPage({ resource }) {
  const cfg = CONFIG[resource];
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({});

  function load() {
    adminApi.get(`/admin/${resource}`).then((res) => setRows(res.data.data || []));
  }

  useEffect(() => {
    setForm({});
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
                    <button
                      type="button"
                      onClick={() => handleDelete(r._id)}
                      className="btn btn-outline-danger btn-sm rounded-2"
                    >
                      Delete
                    </button>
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
