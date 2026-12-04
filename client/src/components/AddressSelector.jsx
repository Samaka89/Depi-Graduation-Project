// ============================================================================
// OWNER: HABIBA — CLIENT: MAP (Address Dropdown + Live Map Preview + Picker)
// ============================================================================
import { MapPin } from "lucide-react";
import { useLang } from "../i18n";
import MapPreviewBox from "./MapPreviewBox";
import AddressMapModal from "./AddressMapModal";

export default function AddressSelector({
  label,
  addresses,
  value,
  onChange,
  mapOpen,
  setMapOpen,
  onAddressSaved,
  onAddressDeleted,
  showEmptyHint = false,
}) {
  const { t } = useLang();
  const selected = addresses.find((a) => a._id === value);
  const query = selected
    ? [selected.street, selected.city, selected.governorate].filter(Boolean).join(", ")
    : "";

  return (
    <>
      <div>
        <div className="addr-label-row">
          <label style={{ margin: 0 }}>{label}</label>
          <button type="button" className="btn-map-open" onClick={() => setMapOpen(true)}>
            <MapPin size={14} /> {t("addPickAddress")}
          </button>
        </div>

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
      </div>

      {showEmptyHint && !addresses.length && (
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
          <button type="button" className="btn-map-open" onClick={() => setMapOpen(true)}>
            <MapPin size={14} /> {t("addPickAddress")}
          </button>
        </div>
      )}

      <AddressMapModal
        open={mapOpen}
        onClose={() => setMapOpen(false)}
        addresses={addresses}
        onSaved={onAddressSaved}
        onDeleted={onAddressDeleted}
      />
    </>
  );
}
