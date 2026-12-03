import { useEffect, useState } from "react";
import { NavLink, Navigate, Route, Routes, useNavigate } from "react-router-dom";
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
  Recycle,
  CheckCircle2,
  Package,
  Menu,
  Bell,
  Languages,
  CalendarClock,
  Truck,
  Sparkles,
  Clock,
  UserCheck,
  Award,
  XCircle,
  Check,
} from "lucide-react";
import { api } from "../api";
import { useAutoRefresh } from "../sync";
import { useLang } from "../i18n";
import ThemeToggle from "../ThemeToggle";
import AddressMapModal from "../components/AddressMapModal";
import MapPreviewBox from "../components/MapPreviewBox";
import NotFoundPage from "./NotFoundPage";

const NAV_LINKS = [
  ["overview", "/", LayoutDashboard],
  ["schedule", "/schedule", CalendarPlus],
  ["binRequests", "/bin-requests", Package],
  ["history", "/history", History],
  ["rewards", "/rewards", Gift],
  ["profile", "/profile", UserRound],
];

const WASTE_POINT_RATES = {
  Electronics: 25,
  Metals: 20,
  Plastics: 15,
  Glass: 12,
  "Paper & Cardboard": 10,
  Organic: 8,
};

const PICKUP_STEPS = [
  { key: "Pending", label: "Pending", color: "amber", Icon: Clock },
  { key: "Assigned", label: "Assigned", color: "blue", Icon: UserCheck },
  { key: "In Progress", label: "In Progress", color: "cyan", Icon: Truck },
  { key: "Completed", label: "Completed", color: "green", Icon: CheckCircle2 },
  { key: "Awarded", label: "Awarded", color: "emerald", Icon: Award },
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

function PickupTimeline({ status, driver }) {
  const { t } = useLang();
  if (status === "Cancelled") {
    return (
      <div className="timeline-cancelled-bar">
        <XCircle size={15} /> Request Cancelled
      </div>
    );
  }
  const normalized = status === "Confirmed" ? "Pending" : status;
  const activeIdx = Math.max(
    PICKUP_STEPS.findIndex((s) => s.key === normalized),
    0
  );
  const currentStep = PICKUP_STEPS[activeIdx];
  const progressPct = Math.round(((activeIdx + 1) / PICKUP_STEPS.length) * 100);
  const trackFillPct = (activeIdx / (PICKUP_STEPS.length - 1)) * 100;

  return (
    <div className="pickup-timeline-pro">
      <div className={`timeline-stage-banner tone-${currentStep.color}`}>
        <span className="timeline-banner-left">
          <span className="timeline-pulse" />
          <strong>
            {t("currentStage")}: {currentStep.label}
          </strong>
        </span>
        <span className="timeline-banner-right">
          {t("stepOf")} {activeIdx + 1} {t("ofTotal")} {PICKUP_STEPS.length} · {progressPct}%
        </span>
      </div>

      <div className="timeline-track-wrap">
        <div className="timeline-track-bg" />
        <div className="timeline-track-fill" style={{ width: `${trackFillPct}%` }} />
        <div className="timeline-nodes">
          {PICKUP_STEPS.map((step, idx) => {
            const StepIcon = step.Icon;
            const state = idx < activeIdx ? "done" : idx === activeIdx ? "current" : "upcoming";
            return (
              <div key={step.key} className={`timeline-node ${state} tone-${step.color}`}>
                <span className="timeline-badge">
                  {state === "done" ? <Check size={14} strokeWidth={2.8} /> : <StepIcon size={14} />}
                </span>
                <span className="timeline-label">{step.label}</span>
                {state === "current" && <span className="timeline-now-tag">{t("nowBadge")}</span>}
              </div>
            );
          })}
        </div>
      </div>

      {driver?.name && (
        <div className="timeline-driver">
          <Truck size={14} /> <span>{driver.name}</span>
          {driver.vehicleType ? <small>· {driver.vehicleType}</small> : null}
        </div>
      )}
    </div>
  );
}

function PickupRows({ rows, renderActions }) {
  const { t } = useLang();
  const [mapRowId, setMapRowId] = useState("");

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
    <div className="pickup-cards-list">
      {rows.map((row) => {
        const addrText =
          [row.address?.street || row.addressSnapshot?.street, row.address?.city || row.addressSnapshot?.city]
            .filter(Boolean)
            .join(", ") || "";
        const showMap = mapRowId === row._id;
        return (
          <div className="pickup-card" key={row._id}>
            <div className="pickup-card-top">
              <div className="pickup-card-meta">
                <strong className="pickup-code">
                  #{row.requestCode || row._id.slice(-6).toUpperCase()}
                </strong>
                <span className="pickup-waste-pill">
                  <Recycle size={13} /> {row.wasteTypes?.join(", ") || row.wasteType}
                  {row.estimatedWeightKg ? ` · ${row.estimatedWeightKg} kg` : ""}
                </span>
                <span className="pickup-date-chip">
                  {new Date(row.pickupDate).toLocaleDateString()} · {row.pickupTime}
                </span>
                {(addrText || row.address?.lat) && (
                  <button
                    type="button"
                    className="pickup-map-btn"
                    onClick={() => setMapRowId(showMap ? "" : row._id)}
                  >
                    <MapPin size={12} /> {row.address?.nickname || addrText || t("viewMap")}
                  </button>
                )}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <StatusBadge status={row.status} />
                {renderActions?.(row)}
              </div>
            </div>
            <PickupTimeline status={row.status} driver={row.driverId} />
            {showMap && (
              <MapPreviewBox
                lat={row.address?.lat}
                lng={row.address?.lng}
                query={addrText}
                label={addrText || row.address?.nickname}
                height={175}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

function Dashboard({ user }) {
  const { t } = useLang();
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
        tag={t("greenJourney")}
        title={`${t("hello")} ${user.name.split(" ")[0]} 👋`}
        desc={t("dashDesc")}
        action={
          <NavLink className="primary" to="/schedule">
            <Plus size={16} /> {t("schedule")}
          </NavLink>
        }
      />
      {error && <p className="error">{error}</p>}
      <div className="stats">
        <div>
          <Recycle />
          <small>{t("totalPickups")}</small>
          <b>{data.pickups.length}</b>
        </div>
        <div>
          <CheckCircle2 />
          <small>{t("completed")}</small>
          <b>{data.pickups.filter((x) => ["Completed", "Awarded"].includes(x.status)).length}</b>
        </div>
        <div>
          <Gift />
          <small>{t("ecoPoints")}</small>
          <b>{data.points}</b>
        </div>
        <div>
          <MapPin />
          <small>{t("savedAddresses")}</small>
          <b>{data.addresses.length}</b>
        </div>
      </div>
      <Panel title={t("recentPickups")}>
        <PickupRows rows={data.pickups.slice(0, 6)} />
      </Panel>
    </>
  );
}

function SmartBinPicker({ bins, selectedAddress, addresses, onPickBin }) {
  const { t } = useLang();
  if (!bins.length) return null;

  return (
    <div className="smart-bin-picker">
      <small className="smart-bin-hint">
        <Recycle size={14} /> {t("pickBinHint")}
      </small>
      <div className="smart-bins-strip">
        {bins.map((bin) => {
          const matchedAddr = addresses.find(
            (a) => a.nickname === `Smart Bin ${bin.code}` || a.street === bin.location
          );
          const isSelected = matchedAddr && selectedAddress === matchedAddr._id;
          const barColor =
            bin.fillLevel >= 85 ? "#dc2626" : bin.fillLevel >= 60 ? "#d97706" : "#16a34a";
          return (
            <button
              type="button"
              key={bin._id}
              className={`smart-bin-chip ${isSelected ? "selected" : ""}`}
              onClick={() => onPickBin(bin)}
            >
              <div className="smart-bin-chip-top">
                <b>{bin.code}</b>
                <span style={{ color: barColor }}>{bin.fillLevel}%</span>
              </div>
              <div className="smart-bin-chip-loc">
                <MapPin size={12} /> {bin.location}
                {bin.city ? `, ${bin.city}` : ""}
              </div>
              <div className="smart-bin-track">
                <div
                  style={{
                    width: `${Math.min(Math.max(bin.fillLevel, 5), 100)}%`,
                    backgroundColor: barColor,
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Schedule() {
  const { t } = useLang();
  const [addresses, setAddresses] = useState([]);
  const [mapOpen, setMapOpen] = useState(false);
  const [form, setForm] = useState({
    address: "",
    wasteTypes: [],
    estimatedWeightKg: 10,
    pickupDate: "",
    pickupTime: "Morning",
    instructions: "",
  });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  function loadAddresses() {
    api("/addresses")
      .then((res) => {
        setAddresses(res.addresses);
        if (res.addresses[0]) {
          setForm((prev) => ({ ...prev, address: prev.address || res.addresses[0]._id }));
        }
      })
      .catch((err) => setError(err.message));
  }

  useAutoRefresh(loadAddresses, []);

  function toggleWaste(type) {
    setForm((prev) => ({
      ...prev,
      wasteTypes: prev.wasteTypes.includes(type)
        ? prev.wasteTypes.filter((x) => x !== type)
        : [...prev.wasteTypes, type],
    }));
  }

  const avgRate = form.wasteTypes.length
    ? form.wasteTypes.reduce((sum, w) => sum + (WASTE_POINT_RATES[w] || 12), 0) / form.wasteTypes.length
    : 12;
  const estPoints = Math.round(form.estimatedWeightKg * avgRate);
  const estCo2 = (form.estimatedWeightKg * 1.8).toFixed(1);
  const estTrees = (Number(estCo2) / 21).toFixed(2);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMsg("");
    try {
      await api("/pickups", { method: "POST", body: JSON.stringify(form) });
      setMsg(t("pickupSuccess"));
      setForm((prev) => ({ ...prev, wasteTypes: [], instructions: "" }));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <Head tag={t("collectionService")} title={t("scheduleTitle")} desc={t("scheduleDesc")} />
      <Panel title={t("pickupDetails")}>
        <form className="form" onSubmit={handleSubmit}>
          <div>
            <div className="addr-label-row">
              <label style={{ margin: 0 }}>{t("pickupAddress")}</label>
              <button
                type="button"
                className="btn-map-open"
                onClick={() => setMapOpen(true)}
              >
                <MapPin size={14} /> {t("addPickAddress")}
              </button>
            </div>
            <select
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            >
              <option value="">{t("selectAddress")}</option>
              {addresses.map((a) => (
                <option value={a._id} key={a._id}>
                  {a.nickname} — {a.street}
                  {a.city ? `, ${a.city}` : ""}
                </option>
              ))}
            </select>
            {(() => {
              const sel = addresses.find((a) => a._id === form.address);
              if (!sel) return null;
              const q = [sel.street, sel.city, sel.governorate].filter(Boolean).join(", ");
              return (
                <div style={{ marginTop: "10px" }}>
                  <MapPreviewBox lat={sel.lat} lng={sel.lng} query={q} label={`${sel.nickname} — ${q}`} height={175} />
                </div>
              );
            })()}
          </div>

          {!addresses.length && (
            <div className="hint" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <span>{t("noAddressHint")}</span>
              <button type="button" className="btn-map-open" onClick={() => setMapOpen(true)}>
                <MapPin size={14} /> {t("addPickAddress")}
              </button>
            </div>
          )}

          <label>{t("wasteCategories")}</label>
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

          {/* Eco Impact & Points Estimator */}
          <div className="eco-estimator">
            <div className="eco-est-head">
              <span>
                <Sparkles size={15} /> {t("ecoEstimator")}
              </span>
              <strong>{form.estimatedWeightKg} kg</strong>
            </div>
            <label style={{ margin: "6px 0 10px 0" }}>
              {t("estimatedWeight")}
              <input
                type="range"
                min="1"
                max="100"
                value={form.estimatedWeightKg}
                onChange={(e) => setForm({ ...form, estimatedWeightKg: Number(e.target.value) })}
              />
            </label>
            <div className="eco-est-grid">
              <div>
                <small>{t("estPoints")}</small>
                <b>+{estPoints} pts</b>
              </div>
              <div>
                <small>{t("estCo2")}</small>
                <b>{estCo2} kg</b>
              </div>
              <div>
                <small>{t("estTrees")}</small>
                <b>{estTrees}</b>
              </div>
            </div>
          </div>

          <div className="twocol">
            <label>
              {t("pickupDate")}
              <input
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                required
                value={form.pickupDate}
                onChange={(e) => setForm({ ...form, pickupDate: e.target.value })}
              />
            </label>
            <label>
              {t("preferredTime")}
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
            {t("instructions")}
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
            {t("submitPickup")}
          </button>
        </form>
      </Panel>

      <AddressMapModal
        open={mapOpen}
        onClose={() => setMapOpen(false)}
        addresses={addresses}
        onSaved={(addr) => {
          setAddresses((prev) => [addr, ...prev]);
          setForm((prev) => ({ ...prev, address: addr._id }));
        }}
        onDeleted={(id) => {
          setAddresses((prev) => {
            const next = prev.filter((a) => a._id !== id);
            if (form.address === id) setForm((f) => ({ ...f, address: next[0]?._id || "" }));
            return next;
          });
        }}
      />
    </>
  );
}

const DEFAULT_BIN_PRICES = { Small: 10, Medium: 18, Large: 25, Smart: 45 };

function BinRequests() {
  const { t } = useLang();
  const [addresses, setAddresses] = useState([]);
  const [smartBins, setSmartBins] = useState([]);
  const [binPrices, setBinPrices] = useState(DEFAULT_BIN_PRICES);
  const [rows, setRows] = useState([]);
  const [mapOpen, setMapOpen] = useState(false);
  const [quantities, setQuantities] = useState({ Small: 0, Medium: 0, Large: 0, Smart: 0 });
  const [form, setForm] = useState({
    address: "",
    deliveryDate: "",
    deliveryTime: "Morning",
    notes: "",
  });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  async function load() {
    try {
      const [addrRes, binRes, hubsRes] = await Promise.all([
        api("/addresses"),
        api("/bin-requests"),
        api("/bins").catch(() => ({ bins: [] })),
      ]);
      setAddresses(addrRes.addresses);
      setRows(binRes.requests);
      if (binRes.prices) setBinPrices({ ...DEFAULT_BIN_PRICES, ...binRes.prices });
      setSmartBins((hubsRes.bins || []).filter((b) => b.status === "Active"));
      if (addrRes.addresses[0]) {
        setForm((prev) => ({ ...prev, address: prev.address || addrRes.addresses[0]._id }));
      }
    } catch (err) {
      setError(err.message);
    }
  }

  useAutoRefresh(load, []);

  function updateQty(type, delta) {
    setQuantities((prev) => ({
      ...prev,
      [type]: Math.min(Math.max((prev[type] || 0) + delta, 0), 50),
    }));
  }

  async function handlePickSmartBin(bin) {
    setError("");
    const existing = addresses.find(
      (a) => a.nickname === `Smart Bin ${bin.code}` || a.street === bin.location
    );
    let targetId = existing?._id;
    if (!targetId) {
      try {
        const res = await api("/addresses", {
          method: "POST",
          body: JSON.stringify({
            nickname: `Smart Bin ${bin.code}`,
            type: "Other",
            street: bin.location,
            city: bin.city || "",
          }),
        });
        setAddresses((prev) => [res.address, ...prev]);
        targetId = res.address._id;
      } catch (err) {
        setError(err.message);
        return;
      }
    }
    setForm((prev) => ({ ...prev, address: targetId }));
  }

  const catalog = ["Small", "Medium", "Large", "Smart"].map((type) => ({
    type,
    price: Number(binPrices[type] ?? DEFAULT_BIN_PRICES[type]),
  }));

  const selectedItems = catalog.filter((b) => quantities[b.type] > 0).map((b) => ({
    binType: b.type,
    quantity: quantities[b.type],
    unitPrice: b.price,
  }));
  const totalPrice = Number(
    selectedItems.reduce((sum, x) => sum + x.quantity * x.unitPrice, 0).toFixed(2)
  );

  async function cancelBinRequest(id) {
    if (!confirm("Cancel this bin request?")) return;
    setError("");
    try {
      await api(`/bin-requests/${id}/cancel`, { method: "PATCH" });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMsg("");
    try {
      await api("/bin-requests", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          items: selectedItems,
          binTypes: selectedItems.map((x) => x.binType),
        }),
      });
      setMsg("Bin delivery request submitted.");
      setQuantities({ Small: 0, Medium: 0, Large: 0, Smart: 0 });
      setForm((prev) => ({ ...prev, notes: "" }));
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <Head tag={t("binDelivery")} title={t("binTitle")} desc={t("binDesc")} />
      <Panel title={t("newBinRequest")}>
        <form className="form" onSubmit={handleSubmit}>
          <div>
            <div className="addr-label-row">
              <label style={{ margin: 0 }}>{t("deliveryAddress")}</label>
              <button type="button" className="btn-map-open" onClick={() => setMapOpen(true)}>
                <MapPin size={14} /> {t("addPickAddress")}
              </button>
            </div>
            <select
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            >
              <option value="">{t("selectAddress")}</option>
              {addresses.map((a) => (
                <option value={a._id} key={a._id}>
                  {a.nickname} — {a.street}
                  {a.city ? `, ${a.city}` : ""}
                </option>
              ))}
            </select>
            {(() => {
              const sel = addresses.find((a) => a._id === form.address);
              if (!sel) return null;
              const q = [sel.street, sel.city, sel.governorate].filter(Boolean).join(", ");
              return (
                <div style={{ marginTop: "10px" }}>
                  <MapPreviewBox lat={sel.lat} lng={sel.lng} query={q} label={`${sel.nickname} — ${q}`} height={175} />
                </div>
              );
            })()}
          </div>

          <label>{t("binTypes")}</label>
          <div className="bin-qty-grid">
            {catalog.map((b) => {
              const qty = quantities[b.type] || 0;
              const active = qty > 0;
              return (
                <div
                  key={b.type}
                  className={`bin-qty-card ${active ? "chosen" : ""}`}
                  onClick={() => updateQty(b.type, active ? 0 : 1)}
                >
                  <div className="bin-qty-head">
                    <strong>{b.type}</strong>
                    <span className="bin-price-tag">${b.price}</span>
                  </div>
                  <div className="bin-qty-controls" onClick={(e) => e.stopPropagation()}>
                    <button type="button" onClick={() => updateQty(b.type, -1)} disabled={qty === 0}>
                      −
                    </button>
                    <span>{qty}</span>
                    <button type="button" onClick={() => updateQty(b.type, 1)}>
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {quantities.Smart > 0 && (
            <SmartBinPicker
              bins={smartBins}
              selectedAddress={form.address}
              addresses={addresses}
              onPickBin={handlePickSmartBin}
            />
          )}

          {selectedItems.length > 0 && (
            <div className="bin-price-summary">
              <div className="bin-summary-title">{t("binsSelected")}</div>
              <div className="bin-summary-rows">
                {selectedItems.map((it) => (
                  <div key={it.binType} className="bin-summary-row">
                    <span>
                      {it.quantity} × {it.binType} (${it.unitPrice})
                    </span>
                    <b>${it.quantity * it.unitPrice}</b>
                  </div>
                ))}
              </div>
              <div className="bin-summary-total">
                <span>{t("totalPriceLabel")}</span>
                <strong>${totalPrice}</strong>
              </div>
            </div>
          )}

          <div className="twocol">
            <label>
              {t("deliveryDate")}
              <input
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                required
                value={form.deliveryDate}
                onChange={(e) => setForm({ ...form, deliveryDate: e.target.value })}
              />
            </label>
            <label>
              {t("time")}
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
            {t("notes")}
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </label>

          {error && <p className="error">{error}</p>}
          {msg && <p className="success">{msg}</p>}

          <button className="primary" disabled={!addresses.length || !selectedItems.length}>
            {t("submitRequest")} {totalPrice > 0 ? `($${totalPrice})` : ""}
          </button>
        </form>
      </Panel>

      <Panel title={t("myBinRequests")}>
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
                  #{x.requestCode || x._id.slice(-6).toUpperCase()} ·{" "}
                  {x.items?.length
                    ? x.items.map((it) => `${it.quantity}× ${it.binType}`).join(", ")
                    : x.binTypes.join(", ")}
                  {x.totalPrice > 0 ? ` · $${x.totalPrice}` : ""}
                </b>
                <p>
                  {x.address?.street || x.addressSnapshot?.street || ""}
                  {x.address?.city || x.addressSnapshot?.city
                    ? `, ${x.address?.city || x.addressSnapshot?.city}`
                    : ""}{" "}
                  · {new Date(x.deliveryDate).toLocaleDateString()} · {x.deliveryTime}
                  {x.adminNote ? ` · Note: ${x.adminNote}` : ""}
                </p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <StatusBadge status={x.status} />
                {x.status === "Pending" && (
                  <button
                    type="button"
                    className="btn-cancel"
                    onClick={() => cancelBinRequest(x._id)}
                  >
                    {t("cancel")}
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </Panel>

      <AddressMapModal
        open={mapOpen}
        onClose={() => setMapOpen(false)}
        addresses={addresses}
        onSaved={(addr) => {
          setAddresses((prev) => [addr, ...prev]);
          setForm((prev) => ({ ...prev, address: addr._id }));
        }}
        onDeleted={(id) => {
          setAddresses((prev) => {
            const next = prev.filter((a) => a._id !== id);
            if (form.address === id) setForm((f) => ({ ...f, address: next[0]?._id || "" }));
            return next;
          });
        }}
      />
    </>
  );
}

function HistoryPage() {
  const { t } = useLang();
  const [rows, setRows] = useState([]);
  const [filter, setFilter] = useState("All");
  const [editing, setEditing] = useState(null);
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

  async function saveReschedule(e) {
    e.preventDefault();
    if (!editing) return;
    setError("");
    try {
      await api(`/pickups/${editing.id}/reschedule`, {
        method: "PATCH",
        body: JSON.stringify({
          pickupDate: editing.pickupDate,
          pickupTime: editing.pickupTime,
        }),
      });
      setEditing(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  const list = rows.filter((x) => filter === "All" || x.status === filter);

  return (
    <>
      <Head tag={t("yourActivity")} title={t("historyTitle")} desc={t("historyDesc")} />
      <Panel title={t("allRequests")}>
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

        {editing && (
          <form className="reschedule-box" onSubmit={saveReschedule}>
            <b>
              <CalendarClock size={15} /> {t("reschedule")} #{editing.code}
            </b>
            <input
              type="date"
              min={new Date().toISOString().slice(0, 10)}
              required
              value={editing.pickupDate}
              onChange={(e) => setEditing({ ...editing, pickupDate: e.target.value })}
            />
            <select
              value={editing.pickupTime}
              onChange={(e) => setEditing({ ...editing, pickupTime: e.target.value })}
            >
              <option>Morning</option>
              <option>Afternoon</option>
              <option>Evening</option>
            </select>
            <button type="submit" className="primary">
              {t("save")}
            </button>
            <button type="button" className="secondary" onClick={() => setEditing(null)}>
              {t("close")}
            </button>
          </form>
        )}

        {!list.length ? (
          <div className="empty">
            <History />
            <b>No requests found</b>
          </div>
        ) : (
          <PickupRows
            rows={list}
            renderActions={(x) =>
              ["Pending", "Confirmed"].includes(x.status) && (
                <>
                  <button
                    type="button"
                    className="btn-resched"
                    onClick={() =>
                      setEditing({
                        id: x._id,
                        code: x.requestCode || x._id.slice(-6).toUpperCase(),
                        pickupDate: new Date(x.pickupDate).toISOString().slice(0, 10),
                        pickupTime: x.pickupTime || "Morning",
                      })
                    }
                  >
                    {t("reschedule")}
                  </button>
                  <button type="button" className="btn-cancel" onClick={() => cancel(x._id)}>
                    {t("cancel")}
                  </button>
                </>
              )
            }
          />
        )}
      </Panel>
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
  const { t } = useLang();
  const [form, setForm] = useState({
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    currentPassword: "",
    newPassword: "",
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
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          phone: form.phone,
          currentPassword: form.currentPassword,
          newPassword: form.newPassword || undefined,
        }),
      });
      setUser(res.user);
      setForm((prev) => ({ ...prev, currentPassword: "", newPassword: "" }));
      setMsg(res.message || "Profile updated.");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <Head tag={t("accountSettings")} title={t("profileTitle")} desc={t("profileDesc")} />
      <Panel title="Personal information">
        <form className="form narrow" onSubmit={handleSave}>
          <label>
            {t("fullName")}
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>
          <label>
            {t("email")}
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </label>
          <label>
            {t("phone")}
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </label>
          <label>
            {t("newPassword")}
            <input
              type="password"
              minLength={8}
              placeholder="Optional — 8+ chars (A-Z, a-z, 0-9)"
              value={form.newPassword}
              onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
            />
          </label>
          <label>
            {t("currentPassword")}
            <input
              type="password"
              required
              placeholder="Enter current password to save"
              value={form.currentPassword}
              onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
            />
          </label>
          {error && <p className="error">{error}</p>}
          {msg && <p className="success">{msg}</p>}
          <button className="primary">{t("saveChanges")}</button>
        </form>
      </Panel>
    </>
  );
}

export default function CustomerShell({ user, setUser, dark, toggleDark }) {
  const { lang, toggleLang, t } = useLang();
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
        <small>{t("workspace")}</small>
        {NAV_LINKS.map(([key, path, Icon]) => (
          <NavLink
            end={path === "/"}
            to={path}
            key={path}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) => (isActive ? "nav active" : "nav")}
          >
            <Icon size={18} />
            {t(key)}
          </NavLink>
        ))}
        <button className="nav logout" onClick={logout}>
          <LogOut size={18} />
          {t("signOut")}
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
            {t("welcomeBack")} <b>{user.name}</b>
          </span>
          <div style={{ marginInlineStart: "auto", display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
            <button
              type="button"
              className="lang-toggle"
              onClick={toggleLang}
              title="Switch language"
            >
              <Languages size={15} /> {lang === "ar" ? "EN" : "عربي"}
            </button>
            <div className="notif-wrap">
              <button
                type="button"
                className="notif-bell"
                onClick={() => setBellOpen((o) => !o)}
                aria-label={t("notifications")}
                title={t("notifications")}
              >
                <Bell size={18} />
                {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
              </button>
              {bellOpen && (
                <div className="notif-dropdown">
                  <div className="notif-head">
                    <strong>{t("notifications")}</strong>
                    {unreadCount > 0 && (
                      <button type="button" className="notif-mark" onClick={markAllRead}>
                        {t("markAllRead")}
                      </button>
                    )}
                  </div>
                  <div className="notif-list">
                    {notifications.length === 0 ? (
                      <div className="notif-empty">{t("noNotifications")}</div>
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
            <Route path="/smart-bins" element={<Navigate to="/schedule" replace />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/addresses" element={<Navigate to="/schedule" replace />} />
            <Route path="/rewards" element={<Rewards />} />
            <Route path="/profile" element={<Profile user={user} setUser={setUser} />} />
            <Route path="*" element={<NotFoundPage user={user} dark={dark} toggleDark={toggleDark} />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
