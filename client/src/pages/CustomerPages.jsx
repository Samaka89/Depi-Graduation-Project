import { useEffect, useState } from "react";
import { NavLink, Route, Routes, useNavigate } from "react-router-dom";
import {
  Leaf,
  LayoutDashboard,
  CalendarPlus,
  History,
  MapPin,
  Gift,
  UserRound,
  LogOut,
  Plus,
  Trash2,
  Edit,
  Recycle,
  CheckCircle2,
  Package,
  Menu,
  Bell,
} from "lucide-react";
import { api } from "../api";
import { useAutoRefresh } from "../sync";
import ThemeToggle from "../ThemeToggle";
import NotFoundPage from "./NotFoundPage";

const NAV_LINKS = [
  ["Overview", "/", LayoutDashboard],
  ["Schedule pickup", "/schedule", CalendarPlus],
  ["Bin Requests", "/bin-requests", Package],
  ["Pickup history", "/history", History],
  ["Saved addresses", "/addresses", MapPin],
  ["Rewards & impact", "/rewards", Gift],
  ["My profile", "/profile", UserRound],
];

function Head({ tag, title, desc, action }) {
  return (
    <div className="head">
      <div>
        <small>{tag}</small>
        <h1>{title}</h1>
        <p>{desc}</p>
      </div>
      {action}
    </div>
  );
}

function Panel({ title, children }) {
  return (
    <section className="panel">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function StatusBadge({ status }) {
  return <span className={"status " + status.toLowerCase().replaceAll(" ", "-")}>{status}</span>;
}

function PickupRows({ rows }) {
  if (!rows.length) {
    return (
      <div className="empty">
        <Package />
        <b>No pickup requests yet</b>
        <p>Your collection requests will appear here.</p>
      </div>
    );
  }

  return (
    <div className="tablebox">
      <table>
        <thead>
          <tr>
            <th>Request</th>
            <th>Date</th>
            <th>Waste types</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row._id}>
              <td>#{row.requestCode || row._id.slice(-6).toUpperCase()}</td>
              <td>
                {new Date(row.pickupDate).toLocaleDateString()} · {row.pickupTime}
              </td>
              <td>{row.wasteTypes?.join(", ") || row.wasteType}</td>
              <td>
                <StatusBadge status={row.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Dashboard({ user }) {
  const [data, setData] = useState({ pickups: [], points: 0, addresses: [] });
  const [error, setError] = useState("");

  useAutoRefresh(() => {
    Promise.all([api("/pickups"), api("/rewards"), api("/addresses")])
      .then(([p, r, a]) => {
        setError("");
        setData({ pickups: p.pickups, points: r.points, addresses: a.addresses });
      })
      .catch((err) => setError(err.message));
  }, []);

  return (
    <>
      <Head
        tag="YOUR GREEN JOURNEY"
        title={`Hello, ${user.name.split(" ")[0]} 👋`}
        desc="Here's what's happening with your recycling activity."
        action={
          <NavLink className="primary" to="/schedule">
            <Plus size={16} /> Schedule pickup
          </NavLink>
        }
      />
      {error && <p className="error">{error}</p>}
      <div className="stats">
        <div>
          <Recycle />
          <small>Total pickups</small>
          <b>{data.pickups.length}</b>
        </div>
        <div>
          <CheckCircle2 />
          <small>Completed</small>
          <b>{data.pickups.filter((x) => ["Completed", "Awarded"].includes(x.status)).length}</b>
        </div>
        <div>
          <Gift />
          <small>Eco points</small>
          <b>{data.points}</b>
        </div>
        <div>
          <MapPin />
          <small>Saved addresses</small>
          <b>{data.addresses.length}</b>
        </div>
      </div>
      <Panel title="Recent pickup requests">
        <PickupRows rows={data.pickups.slice(0, 6)} />
      </Panel>
    </>
  );
}

function Schedule() {
  const [addresses, setAddresses] = useState([]);
  const [form, setForm] = useState({
    address: "",
    wasteTypes: [],
    pickupDate: "",
    pickupTime: "Morning",
    instructions: "",
  });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  useAutoRefresh(() => {
    api("/addresses")
      .then((res) => {
        setAddresses(res.addresses);
        if (res.addresses[0]) {
          setForm((prev) => ({ ...prev, address: prev.address || res.addresses[0]._id }));
        }
      })
      .catch((err) => setError(err.message));
  }, []);

  function toggleWaste(type) {
    setForm((prev) => ({
      ...prev,
      wasteTypes: prev.wasteTypes.includes(type)
        ? prev.wasteTypes.filter((x) => x !== type)
        : [...prev.wasteTypes, type],
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMsg("");
    try {
      await api("/pickups", { method: "POST", body: JSON.stringify(form) });
      setMsg("Pickup request submitted successfully.");
      setForm((prev) => ({ ...prev, wasteTypes: [], instructions: "" }));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <Head
        tag="COLLECTION SERVICE"
        title="Schedule a pickup"
        desc="Choose recyclable materials and your preferred collection time."
      />
      <Panel title="Pickup details">
        <form className="form" onSubmit={handleSubmit}>
          <label>
            Pickup address
            <select
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            >
              <option value="">Select saved address</option>
              {addresses.map((a) => (
                <option value={a._id} key={a._id}>
                  {a.nickname} — {a.street}, {a.city}
                </option>
              ))}
            </select>
          </label>

          {!addresses.length && <p className="hint">Add an address in Saved addresses first.</p>}

          <label>Waste categories</label>
          <div className="choices">
            {["Plastics", "Paper & Cardboard", "Metals", "Glass", "Electronics", "Organic"].map(
              (type) => (
                <button
                  type="button"
                  key={type}
                  className={form.wasteTypes.includes(type) ? "choice chosen" : "choice"}
                  onClick={() => toggleWaste(type)}
                >
                  <Recycle size={16} />
                  {type}
                </button>
              )
            )}
          </div>

          <div className="twocol">
            <label>
              Pickup date
              <input
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                required
                value={form.pickupDate}
                onChange={(e) => setForm({ ...form, pickupDate: e.target.value })}
              />
            </label>
            <label>
              Preferred time
              <select
                value={form.pickupTime}
                onChange={(e) => setForm({ ...form, pickupTime: e.target.value })}
              >
                <option>Morning</option>
                <option>Afternoon</option>
                <option>Evening</option>
              </select>
            </label>
          </div>

          <label>
            Instructions
            <textarea
              rows="3"
              maxLength={500}
              value={form.instructions}
              onChange={(e) => setForm({ ...form, instructions: e.target.value })}
            />
          </label>

          {error && <p className="error">{error}</p>}
          {msg && <p className="success">{msg}</p>}

          <button className="primary" disabled={!addresses.length}>
            Submit pickup request
          </button>
        </form>
      </Panel>
    </>
  );
}

function BinRequests() {
  const [addresses, setAddresses] = useState([]);
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({
    address: "",
    binTypes: [],
    deliveryDate: "",
    deliveryTime: "Morning",
    notes: "",
  });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  async function load() {
    try {
      const [addrRes, binRes] = await Promise.all([api("/addresses"), api("/bin-requests")]);
      setAddresses(addrRes.addresses);
      setRows(binRes.requests);
      if (addrRes.addresses[0]) {
        setForm((prev) => ({ ...prev, address: prev.address || addrRes.addresses[0]._id }));
      }
    } catch (err) {
      setError(err.message);
    }
  }

  useAutoRefresh(load, []);

  function toggleBin(type) {
    setForm((prev) => ({
      ...prev,
      binTypes: prev.binTypes.includes(type)
        ? prev.binTypes.filter((v) => v !== type)
        : [...prev.binTypes, type],
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMsg("");
    try {
      await api("/bin-requests", { method: "POST", body: JSON.stringify(form) });
      setMsg("Bin delivery request submitted.");
      setForm((prev) => ({ ...prev, binTypes: [], notes: "" }));
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <Head
        tag="BIN DELIVERY"
        title="Request recycling bins"
        desc="Choose the bin types and arrange delivery to your saved address."
      />
      <Panel title="New bin request">
        <form className="form" onSubmit={handleSubmit}>
          <label>
            Delivery address
            <select
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            >
              {addresses.map((a) => (
                <option value={a._id} key={a._id}>
                  {a.nickname} — {a.street}
                </option>
              ))}
            </select>
          </label>

          <label>Bin types</label>
          <div className="choices">
            {["Small", "Medium", "Large", "Smart"].map((type) => (
              <button
                type="button"
                key={type}
                className={form.binTypes.includes(type) ? "choice chosen" : "choice"}
                onClick={() => toggleBin(type)}
              >
                {type}
              </button>
            ))}
          </div>

          <div className="twocol">
            <label>
              Delivery date
              <input
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                required
                value={form.deliveryDate}
                onChange={(e) => setForm({ ...form, deliveryDate: e.target.value })}
              />
            </label>
            <label>
              Time
              <select
                value={form.deliveryTime}
                onChange={(e) => setForm({ ...form, deliveryTime: e.target.value })}
              >
                <option>Morning</option>
                <option>Afternoon</option>
                <option>Evening</option>
              </select>
            </label>
          </div>

          <label>
            Notes
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </label>

          {error && <p className="error">{error}</p>}
          {msg && <p className="success">{msg}</p>}

          <button className="primary" disabled={!addresses.length || !form.binTypes.length}>
            Submit request
          </button>
        </form>
      </Panel>

      <Panel title="My bin requests">
        {!rows.length ? (
          <div className="empty">
            <Package />
            <b>No bin requests yet</b>
          </div>
        ) : (
          rows.map((x) => (
            <div className="address" key={x._id}>
              <Package />
              <div>
                <b>
                  #{x.requestCode || x._id.slice(-6).toUpperCase()} · {x.binTypes.join(", ")}
                </b>
                <p>
                  {new Date(x.deliveryDate).toLocaleDateString()} · {x.deliveryTime}
                  {x.adminNote ? ` · Note: ${x.adminNote}` : ""}
                </p>
              </div>
              <StatusBadge status={x.status} />
            </div>
          ))
        )}
      </Panel>
    </>
  );
}

function HistoryPage() {
  const [rows, setRows] = useState([]);
  const [filter, setFilter] = useState("All");
  const [error, setError] = useState("");

  async function load() {
    try {
      const res = await api("/pickups");
      setRows(res.pickups);
    } catch (err) {
      setError(err.message);
    }
  }

  useAutoRefresh(load, []);

  async function cancel(id) {
    if (!confirm("Cancel this pickup?")) return;
    try {
      await api(`/pickups/${id}/cancel`, { method: "PATCH" });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  const list = rows.filter((x) => filter === "All" || x.status === filter);

  return (
    <>
      <Head
        tag="YOUR ACTIVITY"
        title="Pickup history"
        desc="Review and manage your collection requests."
      />
      <Panel title="All requests">
        <div className="filter">
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            {["All", "Pending", "Assigned", "In Progress", "Completed", "Awarded", "Cancelled"].map(
              (s) => (
                <option key={s}>{s}</option>
              )
            )}
          </select>
        </div>
        {error && <p className="error">{error}</p>}
        {!list.length ? (
          <div className="empty">
            <History />
            <b>No requests found</b>
          </div>
        ) : (
          <div className="tablebox">
            <table>
              <thead>
                <tr>
                  <th>Request</th>
                  <th>Date / time</th>
                  <th>Address</th>
                  <th>Waste</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {list.map((x) => (
                  <tr key={x._id}>
                    <td>#{x.requestCode || x._id.slice(-6).toUpperCase()}</td>
                    <td>
                      {new Date(x.pickupDate).toLocaleDateString()}
                      <br />
                      {x.pickupTime}
                    </td>
                    <td>{x.address?.nickname || x.address?.street || "—"}</td>
                    <td>{x.wasteTypes?.join(", ") || x.wasteType}</td>
                    <td>
                      <StatusBadge status={x.status} />
                    </td>
                    <td>
                      {["Pending", "Confirmed"].includes(x.status) && (
                        <button type="button" className="btn-cancel" onClick={() => cancel(x._id)}>
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}

function Addresses() {
  const emptyForm = {
    nickname: "",
    type: "Home",
    street: "",
    suite: "",
    city: "",
    governorate: "",
    zip: "",
  };
  const [rows, setRows] = useState([]);
  const [editId, setEditId] = useState("");
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [form, setForm] = useState(emptyForm);

  async function load() {
    try {
      const res = await api("/addresses");
      setRows(res.addresses);
    } catch (err) {
      setError(err.message);
    }
  }

  useAutoRefresh(load, []);

  async function handleSave(e) {
    e.preventDefault();
    setError("");
    setMsg("");
    try {
      await api(editId ? `/addresses/${editId}` : "/addresses", {
        method: editId ? "PATCH" : "POST",
        body: JSON.stringify(form),
      });
      setMsg(editId ? "Address updated." : "Address added.");
      setEditId("");
      setForm(emptyForm);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    if (!confirm("Delete this address?")) return;
    try {
      await api(`/addresses/${id}`, { method: "DELETE" });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <Head
        tag="PICKUP LOCATIONS"
        title="Saved addresses"
        desc="Manage collection locations for your account."
      />
      <div className="cols">
        <Panel title={editId ? "Edit address" : "Add an address"}>
          <form className="form" onSubmit={handleSave}>
            <label>
              Address name
              <input
                required
                value={form.nickname}
                onChange={(e) => setForm({ ...form, nickname: e.target.value })}
              />
            </label>
            <label>
              Type
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                <option>Home</option>
                <option>Work</option>
                <option>Other</option>
              </select>
            </label>
            <label>
              Street
              <input
                required
                value={form.street}
                onChange={(e) => setForm({ ...form, street: e.target.value })}
              />
            </label>
            <label>
              Apartment / Suite
              <input
                value={form.suite}
                onChange={(e) => setForm({ ...form, suite: e.target.value })}
              />
            </label>
            <label>
              City
              <input
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </label>
            <label>
              Governorate
              <input
                value={form.governorate}
                onChange={(e) => setForm({ ...form, governorate: e.target.value })}
              />
            </label>
            <label>
              Postal code
              <input value={form.zip} onChange={(e) => setForm({ ...form, zip: e.target.value })} />
            </label>

            {error && <p className="error">{error}</p>}
            {msg && <p className="success">{msg}</p>}

            <button className="primary">{editId ? "Save changes" : "Add address"}</button>
            {editId && (
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  setEditId("");
                  setForm(emptyForm);
                }}
              >
                Cancel edit
              </button>
            )}
          </form>
        </Panel>

        <Panel title="Your saved addresses">
          {!rows.length ? (
            <div className="empty">
              <MapPin />
              <b>No addresses saved</b>
            </div>
          ) : (
            rows.map((x) => (
              <div className="address" key={x._id}>
                <MapPin />
                <div>
                  <b>{x.nickname}</b>
                  <p>{[x.street, x.suite, x.city, x.governorate].filter(Boolean).join(", ")}</p>
                </div>
                <button
                  onClick={() => {
                    setEditId(x._id);
                    setForm({ ...x });
                  }}
                >
                  <Edit size={17} />
                </button>
                <button className="danger" onClick={() => handleDelete(x._id)}>
                  <Trash2 size={17} />
                </button>
              </div>
            ))
          )}
        </Panel>
      </div>
    </>
  );
}

function Rewards() {
  const [data, setData] = useState({
    points: 0,
    totalRecycledKg: 0,
    co2SavedKg: 0,
    completedPickups: 0,
    rewards: [],
    transactions: [],
  });
  const [busyId, setBusyId] = useState("");
  const [voucherBanner, setVoucherBanner] = useState(null);
  const [copied, setCopied] = useState("");
  const [error, setError] = useState("");

  function loadRewards() {
    api("/rewards")
      .then((res) => {
        setError("");
        setData({
          points: res.points || 0,
          totalRecycledKg: res.totalRecycledKg || 0,
          co2SavedKg: res.co2SavedKg || 0,
          completedPickups: res.completedPickups || 0,
          rewards: res.rewards || [],
          transactions: res.transactions || [],
        });
      })
      .catch((err) => setError(err.message));
  }

  useAutoRefresh(loadRewards, []);

  async function handleRedeem(reward) {
    setError("");
    setBusyId(reward.id);
    try {
      const res = await api("/rewards/redeem", {
        method: "POST",
        body: JSON.stringify({ rewardId: reward.id }),
      });
      setVoucherBanner({ title: reward.title, code: res.voucherCode });
      loadRewards();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId("");
    }
  }

  function copyCode(code) {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(code);
    setTimeout(() => setCopied(""), 2000);
  }

  const tier =
    data.points >= 1000
      ? "Planet Hero"
      : data.points >= 500
        ? "Green Champion"
        : data.points >= 200
          ? "Eco Explorer"
          : "Seedling";

  return (
    <>
      <Head
        tag="REWARDS & IMPACT"
        title="Your green rewards"
        desc="Redeem ECO points for real perks and track your environmental impact."
      />

      <div className="rewards-hero">
        <div className="points">
          <div>
            <span className="tier-pill">{tier}</span>
            <span>AVAILABLE ECO POINTS</span>
            <strong>{data.points}</strong>
            <small className="points-sub">Earn more points from every completed pickup</small>
          </div>
          <Gift size={54} />
        </div>

        <div className="panel impact-card">
          <h2>Environmental impact</h2>
          <div className="impact-grid">
            <div>
              <strong>{data.totalRecycledKg} kg</strong>
              <span>Recycled waste</span>
            </div>
            <div>
              <strong>{data.co2SavedKg} kg</strong>
              <span>CO2 prevented</span>
            </div>
            <div>
              <strong>{data.completedPickups}</strong>
              <span>Completed pickups</span>
            </div>
          </div>
        </div>
      </div>

      {voucherBanner && (
        <div className="voucher-banner">
          <div>
            <b>Reward Unlocked: {voucherBanner.title}</b>
            <p>Present this voucher code at checkout or partner stores:</p>
          </div>
          <div className="voucher-code-box">
            <code>{voucherBanner.code}</code>
            <button type="button" className="secondary" onClick={() => copyCode(voucherBanner.code)}>
              {copied === voucherBanner.code ? "Copied!" : "Copy"}
            </button>
          </div>
        </div>
      )}

      {error && <p className="error">{error}</p>}

      <h2 className="subhead">Rewards catalogue</h2>
      <div className="rewards">
        {data.rewards.map((x) => {
          const canRedeem = data.points >= x.points;
          const pct = Math.min(100, Math.round((data.points / x.points) * 100));
          return (
            <div className="panel reward-card" key={x.id}>
              <div className="reward-top">
                <span className="reward-cat">{x.category || "Eco Perk"}</span>
                <Gift size={24} />
              </div>
              <h3>{x.title}</h3>
              <p>{x.description}</p>
              <div className="reward-footer">
                <div className="reward-cost">
                  <b>{x.points} ECO pts</b>
                  {!canRedeem && (
                    <small className="muted">Need {x.points - data.points} more pts</small>
                  )}
                </div>
                {!canRedeem && (
                  <div className="reward-bar">
                    <div style={{ width: `${pct}%` }} />
                  </div>
                )}
                <button
                  type="button"
                  className={canRedeem ? "primary reward-btn" : "secondary reward-btn"}
                  disabled={!canRedeem || busyId === x.id}
                  onClick={() => handleRedeem(x)}
                >
                  {busyId === x.id
                    ? "Redeeming..."
                    : canRedeem
                      ? "Redeem Reward"
                      : "Locked"}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: "26px" }}>
        <Panel title="Points & voucher history">
          {!data.transactions.length ? (
            <div className="empty">
              <Gift />
              <b>No reward transactions yet</b>
              <p>Complete pickups to earn ECO points or redeem rewards above.</p>
            </div>
          ) : (
            <div className="tx-list">
              {data.transactions.map((tx) => {
                const isEarned = tx.type === "earned";
                return (
                  <div className="tx-row" key={tx._id}>
                    <div>
                      <b>{tx.title}</b>
                      <p className="muted">
                        {new Date(tx.createdAt).toLocaleString()}
                        {tx.reason ? ` · ${tx.reason}` : ""}
                      </p>
                    </div>
                    <div className="tx-right">
                      {tx.voucherCode && (
                        <button
                          type="button"
                          className="voucher-chip"
                          onClick={() => copyCode(tx.voucherCode)}
                          title="Copy voucher code"
                        >
                          {copied === tx.voucherCode ? "Copied!" : tx.voucherCode}
                        </button>
                      )}
                      <span className={isEarned ? "tx-pts earned" : "tx-pts redeemed"}>
                        {isEarned ? `+${tx.points}` : `-${tx.points}`} pts
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}

function Profile({ user, setUser }) {
  const [form, setForm] = useState({
    name: user.name,
    email: user.email,
    phone: user.phone || "",
  });
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  async function handleSave(e) {
    e.preventDefault();
    setError("");
    setMsg("");
    try {
      const res = await api("/auth/me", {
        method: "PATCH",
        body: JSON.stringify({ name: form.name, phone: form.phone }),
      });
      setUser(res.user);
      setMsg("Profile updated.");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <Head tag="ACCOUNT SETTINGS" title="My profile" desc="Manage your personal information." />
      <Panel title="Personal information">
        <form className="form narrow" onSubmit={handleSave}>
          <label>
            Full name
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>
          <label>
            Email
            <input disabled value={form.email} />
          </label>
          <label>
            Phone number
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </label>
          {error && <p className="error">{error}</p>}
          {msg && <p className="success">{msg}</p>}
          <button className="primary">Save changes</button>
        </form>
      </Panel>
    </>
  );
}

export default function CustomerShell({ user, setUser, dark, toggleDark }) {
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [bellOpen, setBellOpen] = useState(false);

  useAutoRefresh(async () => {
    try {
      const d = await api("/notifications");
      const payload = d?.data || d;
      if (payload) {
        setNotifications(payload.notifications || []);
        setUnreadCount(payload.unreadCount || 0);
      }
    } catch {
      // Ignore transient notification fetch error
    }
  }, [user?.id, user?._id]);

  async function markAllRead() {
    try {
      await api("/notifications/read-all", { method: "PATCH" });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // Ignore transient error
    }
  }

  async function logout() {
    localStorage.removeItem("gaya_user_token");
    setUser(null);
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    navigate("/", { replace: true });
  }

  return (
    <div className="layout gaya-app">
      {mobileOpen && (
        <div className="gaya-backdrop" onClick={() => setMobileOpen(false)} />
      )}
      <aside className={mobileOpen ? "side show" : "side"}>
        <div className="brand">
          <Leaf /> Gaya<span>Loop</span>
        </div>
        <small>WORKSPACE</small>
        {NAV_LINKS.map(([label, path, Icon]) => (
          <NavLink
            end={path === "/"}
            to={path}
            key={path}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) => (isActive ? "nav active" : "nav")}
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
        <button className="nav logout" onClick={logout}>
          <LogOut size={18} />
          Sign out
        </button>
      </aside>

      <main>
        <header>
          <button
            type="button"
            className="hamb"
            aria-label="Open menu"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            <Menu />
          </button>
          <span className="header-welcome">
            Welcome back, <b>{user.name}</b>
          </span>
          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
            <div className="notif-wrap">
              <button
                type="button"
                className="notif-bell"
                onClick={() => setBellOpen((o) => !o)}
                aria-label="Notifications"
                title="Notifications"
              >
                <Bell size={18} />
                {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
              </button>
              {bellOpen && (
                <div className="notif-dropdown">
                  <div className="notif-head">
                    <strong>Notifications</strong>
                    {unreadCount > 0 && (
                      <button type="button" className="notif-mark" onClick={markAllRead}>
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="notif-list">
                    {notifications.length === 0 ? (
                      <div className="notif-empty">No notifications yet.</div>
                    ) : (
                      notifications.map((n) => (
                        <div key={n._id} className={`notif-item${n.isRead ? "" : " unread"}`}>
                          <div className="notif-title">{n.title}</div>
                          <div className="notif-msg">{n.message}</div>
                          <div className="notif-time">
                            {new Date(n.createdAt).toLocaleString()}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            <ThemeToggle dark={dark} onToggle={toggleDark} />
            <span className="userchip">{user.name[0].toUpperCase()}</span>
          </div>
        </header>

        <div className="content">
          <Routes>
            <Route path="/" element={<Dashboard user={user} />} />
            <Route path="/schedule" element={<Schedule />} />
            <Route path="/bin-requests" element={<BinRequests />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/addresses" element={<Addresses />} />
            <Route path="/rewards" element={<Rewards />} />
            <Route path="/profile" element={<Profile user={user} setUser={setUser} />} />
            <Route path="*" element={<NotFoundPage user={user} dark={dark} toggleDark={toggleDark} />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
