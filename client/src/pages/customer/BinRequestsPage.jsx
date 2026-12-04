// ============================================================================
// OWNER: HABIBA — CLIENT: BIN REQUEST (Customer Bin Orders & Smart Bins)
// ============================================================================
import { useState } from "react";
import { Package } from "lucide-react";
import { api } from "../../api";
import { useAutoRefresh } from "../../sync";
import { useLang } from "../../i18n";
import { PageHead, Panel, StatusBadge } from "../../components/CustomerUI";
import AddressSelector, {
  EMPTY_MANUAL_ADDRESS,
  saveManualAddress,
} from "../../components/AddressSelector";
import SmartBinPicker from "../../components/SmartBinPicker";

const DEFAULT_BIN_PRICES = { Small: 10, Medium: 18, Large: 25, Smart: 45 };

export default function BinRequestsPage() {
  const { t } = useLang();
  const [addresses, setAddresses] = useState([]);
  const [smartBins, setSmartBins] = useState([]);
  const [binPrices, setBinPrices] = useState(DEFAULT_BIN_PRICES);
  const [rows, setRows] = useState([]);
  const [mapOpen, setMapOpen] = useState(false);
  const [manualAddress, setManualAddress] = useState(EMPTY_MANUAL_ADDRESS);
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
      setForm((prev) => {
        const stillExists = addrRes.addresses.some((a) => a._id === prev.address);
        return {
          ...prev,
          address: stillExists ? prev.address : addrRes.addresses[0]?._id || "",
        };
      });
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

  const selectedItems = catalog
    .filter((b) => quantities[b.type] > 0)
    .map((b) => ({ binType: b.type, quantity: quantities[b.type], unitPrice: b.price }));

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
      let targetAddressId = form.address;
      if (manualAddress.open && manualAddress.street.trim()) {
        const saved = await saveManualAddress(manualAddress);
        setAddresses((prev) => [saved, ...prev.filter((a) => a._id !== saved._id)]);
        targetAddressId = saved._id;
        setForm((prev) => ({ ...prev, address: saved._id }));
        setManualAddress(EMPTY_MANUAL_ADDRESS);
      }
      await api("/bin-requests", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          address: targetAddressId,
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
      <PageHead tag={t("binDelivery")} title={t("binTitle")} desc={t("binDesc")} />
      <Panel title={t("newBinRequest")}>
        <form className="form" onSubmit={handleSubmit}>
          <AddressSelector
            label={t("deliveryAddress")}
            addresses={addresses}
            value={form.address}
            onChange={(address) => setForm({ ...form, address })}
            mapOpen={mapOpen}
            setMapOpen={setMapOpen}
            manualDraft={manualAddress}
            onManualDraftChange={setManualAddress}
            showEmptyHint
            onAddressSaved={(addr) => {
              setAddresses((prev) => [addr, ...prev.filter((a) => a._id !== addr._id)]);
              setForm((prev) => ({ ...prev, address: addr._id }));
            }}
            onAddressDeleted={(id) => {
              setAddresses((prev) => {
                const next = prev.filter((a) => a._id !== id);
                if (form.address === id) setForm((f) => ({ ...f, address: next[0]?._id || "" }));
                return next;
              });
            }}
          />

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
                <option value="Morning">{t("slotMorning")}</option>
                <option value="Afternoon">{t("slotAfternoon")}</option>
                <option value="Evening">{t("slotEvening")}</option>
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

          <button
            className="primary"
            disabled={
              (!addresses.length && !(manualAddress.open && manualAddress.street.trim())) ||
              !selectedItems.length
            }
          >
            {t("submitRequest")} {totalPrice > 0 ? `($${totalPrice})` : ""}
          </button>
        </form>
      </Panel>

      <Panel title={t("myBinRequests")}>
        {!rows.length ? (
          <div className="empty">
            <Package />
            <b>{t("noBinRequests")}</b>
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
    </>
  );
}
