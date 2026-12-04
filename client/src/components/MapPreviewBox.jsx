// ============================================================================
// OWNER: HABIBA — CLIENT: MAP (Embedded Location Preview Card)
// ============================================================================
import { ExternalLink, MapPin } from "lucide-react";

export default function MapPreviewBox({ lat, lng, query = "", label = "", height = 185 }) {
  const hasCoords = typeof lat === "number" && typeof lng === "number";
  const target = hasCoords ? `${lat},${lng}` : String(query || "").trim();
  if (!target) return null;

  const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(target)}&z=15&output=embed`;
  const externalUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(target)}`;

  return (
    <div className="gaya-map-preview">
      <div className="gaya-map-preview-head">
        <span>
          <MapPin size={14} /> {label || target}
        </span>
        <a href={externalUrl} target="_blank" rel="noopener noreferrer" className="gaya-map-ext">
          Google Maps <ExternalLink size={12} />
        </a>
      </div>
      <iframe
        title={label || "Location Map"}
        src={embedUrl}
        style={{ width: "100%", height: `${height}px`, border: 0, display: "block" }}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
    </div>
  );
}
