// ============================================================================
// OWNER: SAMA — CLIENT: OVERVIEW & PICK UP HISTORY (Pickup Cards List)
// ============================================================================
import { useState } from "react";
import { MapPin, Package, Recycle } from "lucide-react";
import { useLang } from "../i18n";
import { StatusBadge } from "./CustomerUI";
import PickupTimeline from "./PickupTimeline";
import MapPreviewBox from "./MapPreviewBox";

export default function PickupList({ rows, renderActions }) {
  const { t } = useLang();
  const [mapRowId, setMapRowId] = useState("");

  if (!rows.length) {
    return (
      <div className="empty">
        <Package />
        <b>{t("noPickupsYet")}</b>
        <p>{t("noPickupsDesc")}</p>
      </div>
    );
  }

  return (
    <div className="pickup-cards-list">
      {rows.map((row) => {
        const addrText = [
          row.address?.street || row.addressSnapshot?.street,
          row.address?.city || row.addressSnapshot?.city,
        ]
          .filter(Boolean)
          .join(", ");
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
