// ============================================================================
// OWNER: HABIBA — CLIENT: MAP (Saved Selector, Manual Address Entry & Map Picker)
// ============================================================================
import { useState } from "react";
import { MapPin, PencilLine } from "lucide-react";
import { api } from "../api";
import { useLang } from "../i18n";
import MapPreviewBox from "./MapPreviewBox";
import AddressMapModal from "./AddressMapModal";

export const EMPTY_MANUAL_ADDRESS = {
  open: false,
  nickname: "",
  type: "Home",
  street: "",
  city: "",
  governorate: "",
};

/** Persist a manually typed address and return the created record. */
export async function saveManualAddress(draft) {
  const street = String(draft?.street || "").trim();
  if (!street) throw new Error("Street address is required.");
  const nickname = String(draft?.nickname || "").trim() || draft?.type || "Home";
  const res = await api("/addresses", {
    method: "POST",
    body: JSON.stringify({
      nickname,
      type: draft?.type || "Home",
      street,
      city: String(draft?.city || "").trim(),
      governorate: String(draft?.governorate || "").trim(),
    }),
  });
  return res.address;
}

export default function AddressSelector({
  label,
  addresses,
  value,
  onChange,
  mapOpen,
  setMapOpen,
  onAddressSaved,
  onAddressDeleted,
  manualDraft,
  onManualDraftChange,
  showEmptyHint = false,
}) {
  const { t } = useLang();
  const [savingManual, setSavingManual] = useState(false);
  const [manualErr, setManualErr] = useState("");
  const [internalManual, setInternalManual] = useState(EMPTY_MANUAL_ADDRESS);

  const manual = manualDraft || internalManual;
  const setManual = (updater) => {
    const next = typeof updater === "function" ? updater(manual) : updater;
    if (onManualDraftChange) onManualDraftChange(next);
    else setInternalManual(next);
  };

  const selected = addresses.find((a) => a._id === value);
  const query = selected
    ? [selected.street, selected.city, selected.governorate].filter(Boolean).join(", ")
    : "";

  async function handleSaveManualClick() {
    setManualErr("");
    setSavingManual(true);
    try {
      const saved = await saveManualAddress(manual);
      onAddressSaved?.(saved);
      onChange?.(saved._id);
      setManual(EMPTY_MANUAL_ADDRESS);
    } catch (err) {
      setManualErr(err.message);
    } finally {
      setSavingManual(false);
    }
  }

  return (
    <>
      <div>
        <div className="addr-label-row">
          <label style={{ margin: 0 }}>{label}</label>
          <div className="addr-actions-row">
            <button
              type="button"
              className={`btn-manual-open ${manual.open ? "active" : ""}`}
              onClick={() => {
                setManualErr("");
                setManual({ ...manual, open: !manual.open });
              }}
            >
              <PencilLine size={14} /> {manual.open ? t("savedAddressesTab") : t("writeManually")}
            </button>
            <button type="button" className="btn-map-open" onClick={() => setMapOpen(true)}>
              <MapPin size={14} /> {t("addPickAddress")}
            </button>
          </div>
        </div>

        {manual.open ? (
          <div className="addr-manual-box">
            <div className="twocol">
              <label>
                {t("addressName")}
                <input
                  placeholder="Home"
                  value={manual.nickname}
                  onChange={(e) => setManual({ ...manual, nickname: e.target.value })}
                />
              </label>
              <label>
                {t("type")}
                <select
                  value={manual.type}
                  onChange={(e) => setManual({ ...manual, type: e.target.value })}
                >
                  <option value="Home">Home</option>
                  <option value="Work">Work</option>
                  <option value="Other">Other</option>
                </select>
              </label>
            </div>
            <div className="twocol">
              <label>
                {t("street")}
                <input
                  required={!value}
                  placeholder="128 Tahrir St"
                  value={manual.street}
                  onChange={(e) => setManual({ ...manual, street: e.target.value })}
                />
              </label>
              <label>
                {t("city")}
                <input
                  placeholder="Cairo"
                  value={manual.city}
                  onChange={(e) => setManual({ ...manual, city: e.target.value })}
                />
              </label>
            </div>
            <label>
              {t("governorate")}
              <input
                placeholder="Cairo"
                value={manual.governorate}
                onChange={(e) => setManual({ ...manual, governorate: e.target.value })}
              />
            </label>
            {manualErr && <p className="error">{manualErr}</p>}
            <div className="addr-manual-actions">
              <button
                type="button"
                className="secondary"
                onClick={handleSaveManualClick}
                disabled={savingManual || !manual.street.trim()}
              >
                {savingManual ? "..." : t("saveUseAddress")}
              </button>
            </div>
          </div>
        ) : (
          <>
            <select required value={value} onChange={(e) => onChange(e.target.value)}>
              <option value="">{t("selectAddress")}</option>
              {addresses.map((a) => (
                <option value={a._id} key={a._id}>
                  {a.nickname} — {a.street}
                  {a.city ? `, ${a.city}` : ""}
                </option>
              ))}
            </select>

            {selected && (
              <div style={{ marginTop: "10px" }}>
                <MapPreviewBox
                  lat={selected.lat}
                  lng={selected.lng}
                  query={query}
                  label={`${selected.nickname} — ${query}`}
                  height={175}
                />
              </div>
            )}
          </>
        )}
      </div>

      {showEmptyHint && !addresses.length && !manual.open && (
        <div
          className="hint"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "10px",
            flexWrap: "wrap",
          }}
        >
          <span>{t("noAddressHint")}</span>
          <div className="addr-actions-row">
            <button
              type="button"
              className="btn-manual-open"
              onClick={() => setManual({ ...manual, open: true })}
            >
              <PencilLine size={14} /> {t("writeManually")}
            </button>
            <button type="button" className="btn-map-open" onClick={() => setMapOpen(true)}>
              <MapPin size={14} /> {t("addPickAddress")}
            </button>
          </div>
        </div>
      )}

      <AddressMapModal
        open={mapOpen}
        onClose={() => setMapOpen(false)}
        addresses={addresses}
        onSaved={(addr) => {
          setManual(EMPTY_MANUAL_ADDRESS);
          onAddressSaved?.(addr);
        }}
        onDeleted={onAddressDeleted}
        onSelectSaved={(id) => {
          setManual(EMPTY_MANUAL_ADDRESS);
          onChange?.(id);
        }}
      />
    </>
  );
}
