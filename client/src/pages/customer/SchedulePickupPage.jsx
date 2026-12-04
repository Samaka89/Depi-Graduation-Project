// ============================================================================
// OWNER: SAMA — CLIENT: PICK UP (Schedule Pickup & Eco Estimator)
// ============================================================================
import { useState } from "react";
import { Recycle, Sparkles } from "lucide-react";
import { api } from "../../api";
import { useAutoRefresh } from "../../sync";
import { useLang } from "../../i18n";
import { PageHead, Panel } from "../../components/CustomerUI";
import { WASTE_POINT_RATES } from "../../components/PickupTimeline";
import AddressSelector, {
  EMPTY_MANUAL_ADDRESS,
  saveManualAddress,
} from "../../components/AddressSelector";

const WASTE_TYPES = [
  "Plastics",
  "Paper & Cardboard",
  "Metals",
  "Glass",
  "Electronics",
  "Organic",
];

export default function SchedulePickupPage() {
  const { t } = useLang();
  const [addresses, setAddresses] = useState([]);
  const [mapOpen, setMapOpen] = useState(false);
  const [manualAddress, setManualAddress] = useState(EMPTY_MANUAL_ADDRESS);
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

  useAutoRefresh(() => {
    api("/addresses")
      .then((res) => {
        setAddresses(res.addresses);
        setForm((prev) => {
          const stillExists = res.addresses.some((a) => a._id === prev.address);
          return {
            ...prev,
            address: stillExists ? prev.address : res.addresses[0]?._id || "",
          };
        });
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

  const avgRate = form.wasteTypes.length
    ? form.wasteTypes.reduce((sum, w) => sum + (WASTE_POINT_RATES[w] || 12), 0) /
      form.wasteTypes.length
    : 12;
  const estPoints = Math.round(form.estimatedWeightKg * avgRate);
  const estCo2 = (form.estimatedWeightKg * 1.8).toFixed(1);
  const estTrees = (Number(estCo2) / 21).toFixed(2);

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
      await api("/pickups", {
        method: "POST",
        body: JSON.stringify({ ...form, address: targetAddressId }),
      });
      setMsg(t("pickupSuccess"));
      setForm((prev) => ({ ...prev, wasteTypes: [], instructions: "" }));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <PageHead tag={t("collectionService")} title={t("scheduleTitle")} desc={t("scheduleDesc")} />
      <Panel title={t("pickupDetails")}>
        <form className="form" onSubmit={handleSubmit}>
          <AddressSelector
            label={t("pickupAddress")}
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

          <label>{t("wasteCategories")}</label>
          <div className="choices">
            {WASTE_TYPES.map((type) => (
              <button
                type="button"
                key={type}
                className={form.wasteTypes.includes(type) ? "choice chosen" : "choice"}
                onClick={() => toggleWaste(type)}
              >
                <Recycle size={16} />
                {type}
              </button>
            ))}
          </div>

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
                <option value="Morning">{t("slotMorning")}</option>
                <option value="Afternoon">{t("slotAfternoon")}</option>
                <option value="Evening">{t("slotEvening")}</option>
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

          <button
            className="primary"
            disabled={!addresses.length && !(manualAddress.open && manualAddress.street.trim())}
          >
            {t("submitPickup")}
          </button>
        </form>
      </Panel>
    </>
  );
}
