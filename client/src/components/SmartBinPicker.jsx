// ============================================================================
// OWNER: HABIBA — CLIENT: BIN REQUEST (Smart Bins Strip Selector)
// ============================================================================
import { MapPin, Recycle } from "lucide-react";
import { useLang } from "../i18n";

export default function SmartBinPicker({ bins, selectedAddress, addresses, onPickBin }) {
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
