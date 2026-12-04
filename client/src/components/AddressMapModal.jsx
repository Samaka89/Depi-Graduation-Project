// ============================================================================
// OWNER: HABIBA — CLIENT: MAP (Interactive Leaflet + Google Tile Picker Modal)
// ============================================================================
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import L from "leaflet";
import { Crosshair, Globe, Layers, MapPin, Trash2, X } from "lucide-react";
import { api } from "../api";
import { useLang } from "../i18n";

const DEFAULT_CENTER = [30.0444, 31.2357]; // Cairo

function makePinIcon() {
  return L.divIcon({
    className: "eco-map-pin-wrap",
    html: '<div class="eco-map-pin"></div>',
    iconSize: [24, 24],
    iconAnchor: [12, 24],
  });
}

export default function AddressMapModal({
  open,
  onClose,
  addresses = [],
  onSaved,
  onDeleted,
  onSelectSaved,
  pickOnly = false,
  onPickLocation,
}) {
  const { t } = useLang();
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const tileLayerRef = useRef(null);
  const skipForwardRef = useRef(false);

  const [mapStyle, setMapStyle] = useState("m"); // 'm' = Road, 'y' = Satellite
  const [embedMode, setEmbedMode] = useState(false);
  const [form, setForm] = useState({
    nickname: "",
    type: "Home",
    street: "",
    suite: "",
    city: "",
    governorate: "",
    zip: "",
    lat: DEFAULT_CENTER[0],
    lng: DEFAULT_CENTER[1],
  });
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [geoStatus, setGeoStatus] = useState("");

  function movePin(lat, lng, zoom) {
    if (!mapRef.current || !markerRef.current) return;
    markerRef.current.setLatLng([lat, lng]);
    mapRef.current.setView([lat, lng], zoom || Math.max(mapRef.current.getZoom(), 14), {
      animate: false,
    });
    mapRef.current.invalidateSize();
  }

  async function reverseGeocode(lat, lng) {
    setGeoStatus(t("locating"));
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=en`;
      const res = await fetch(url);
      if (!res.ok) return;
      const data = await res.json();
      const addr = data.address || {};
      const road = [addr.house_number, addr.road || addr.neighbourhood || addr.suburb]
        .filter(Boolean)
        .join(" ");
      const city = addr.city || addr.town || addr.village || addr.county || "";
      const gov = addr.state || "";
      const zip = addr.postcode || "";

      skipForwardRef.current = true;
      setForm((prev) => ({
        ...prev,
        lat: Number(lat.toFixed(6)),
        lng: Number(lng.toFixed(6)),
        street: road || data.display_name?.split(",")[0] || prev.street,
        city: city || prev.city,
        governorate: gov || prev.governorate,
        zip: zip || prev.zip,
      }));
    } catch {
      // Allow manual typing if offline/blocked
    } finally {
      setGeoStatus("");
    }
  }

  useEffect(() => {
    if (!open || embedMode || !mapContainerRef.current) return;

    const initialLat = form.lat || DEFAULT_CENTER[0];
    const initialLng = form.lng || DEFAULT_CENTER[1];
    const map = L.map(mapContainerRef.current, {
      center: [initialLat, initialLng],
      zoom: 14,
      zoomControl: true,
      fadeAnimation: false,
      zoomAnimation: false,
      markerZoomAnimation: false,
    });

    let tileLoaded = false;
    let fallbackTried = false;

    const googleTiles = L.tileLayer(
      `https://mt{s}.google.com/vt/lyrs=${mapStyle}&hl=en&x={x}&y={y}&z={z}`,
      {
        subdomains: "0123",
        attribution: "&copy; Google Maps",
        maxZoom: 20,
      }
    );

    googleTiles.on("load", () => {
      tileLoaded = true;
    });
    googleTiles.on("tileload", () => {
      tileLoaded = true;
    });
    googleTiles.on("tileerror", () => {
      if (fallbackTried) return;
      fallbackTried = true;
      const carto = L.tileLayer(
        "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
        { subdomains: "abcd", attribution: "&copy; OpenStreetMap &copy; CARTO", maxZoom: 19 }
      );
      carto.on("tileload", () => {
        tileLoaded = true;
      });
      carto.on("tileerror", () => {
        if (!tileLoaded) setEmbedMode(true);
      });
      carto.addTo(map);
    });
    googleTiles.addTo(map);
    tileLayerRef.current = googleTiles;

    const marker = L.marker([initialLat, initialLng], {
      draggable: true,
      icon: makePinIcon(),
    }).addTo(map);

    map.on("click", (e) => {
      const { lat, lng } = e.latlng;
      marker.setLatLng([lat, lng]);
      setForm((prev) => ({ ...prev, lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) }));
      reverseGeocode(lat, lng);
    });

    marker.on("dragend", () => {
      const { lat, lng } = marker.getLatLng();
      setForm((prev) => ({ ...prev, lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) }));
      reverseGeocode(lat, lng);
    });

    mapRef.current = map;
    markerRef.current = marker;

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => map.invalidateSize()) : null;
    if (ro) ro.observe(mapContainerRef.current);
    const t1 = setTimeout(() => map.invalidateSize(), 100);
    const t2 = setTimeout(() => map.invalidateSize(), 350);
    const fallbackTimer = setTimeout(() => {
      if (!tileLoaded) setEmbedMode(true);
    }, 3500);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(fallbackTimer);
      if (ro) ro.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      tileLayerRef.current = null;
    };
  }, [open, embedMode]);

  useEffect(() => {
    if (!tileLayerRef.current || embedMode) return;
    tileLayerRef.current.setUrl(
      `https://mt{s}.google.com/vt/lyrs=${mapStyle}&hl=en&x={x}&y={y}&z={z}`
    );
  }, [mapStyle, embedMode]);

  // Forward geocode when user types street / city manually
  useEffect(() => {
    if (!open) return;
    if (skipForwardRef.current) {
      skipForwardRef.current = false;
      return;
    }
    const query = [form.street, form.city, form.governorate].map((s) => s.trim()).filter(Boolean).join(", ");
    if (query.length < 5) return;

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(query)}`
        );
        if (!res.ok) return;
        const hits = await res.json();
        if (hits?.[0]) {
          const lat = Number(hits[0].lat);
          const lng = Number(hits[0].lon);
          if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
            movePin(lat, lng, 15);
            setForm((prev) => ({ ...prev, lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) }));
          }
        }
      } catch {
        // Ignore network errors during typing
      }
    }, 750);

    return () => clearTimeout(timer);
  }, [form.street, form.city, form.governorate, open]);

  function handleUseGps() {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }
    setLocating(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        movePin(latitude, longitude, 16);
        setForm((prev) => ({
          ...prev,
          lat: Number(latitude.toFixed(6)),
          lng: Number(longitude.toFixed(6)),
        }));
        reverseGeocode(latitude, longitude);
        setLocating(false);
      },
      () => {
        setError("Could not access your GPS location. Please click directly on the map.");
        setLocating(false);
      },
      { timeout: 8000 }
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const safeStreet =
      form.street.trim() ||
      `Pinned Location (${Number(form.lat).toFixed(4)}, ${Number(form.lng).toFixed(4)})`;
    const safeNickname = form.nickname.trim() || form.type || "Home";

    if (pickOnly && onPickLocation) {
      onPickLocation({
        street: safeStreet,
        city: form.city.trim(),
        governorate: form.governorate.trim(),
        lat: form.lat,
        lng: form.lng,
      });
      onClose();
      return;
    }
    setSaving(true);
    try {
      const res = await api("/addresses", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          nickname: safeNickname,
          street: safeStreet,
        }),
      });
      setForm({
        nickname: "",
        type: "Home",
        street: "",
        suite: "",
        city: "",
        governorate: "",
        zip: "",
        lat: DEFAULT_CENTER[0],
        lng: DEFAULT_CENTER[1],
      });
      onSaved?.(res.address);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    try {
      await api(`/addresses/${id}`, { method: "DELETE" });
      onDeleted?.(id);
    } catch (err) {
      setError(err.message);
    }
  }

  if (!open) return null;

  const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(
    `${form.lat},${form.lng}`
  )}&t=${mapStyle === "y" ? "k" : "m"}&z=15&output=embed`;

  const modalNode = (
    <div className="gaya-modal-backdrop" onClick={onClose}>
      <div className="gaya-modal" onClick={(e) => e.stopPropagation()}>
        <div className="gaya-modal-head">
          <div>
            <h3>
              <MapPin size={18} /> {t("mapModalTitle")}
            </h3>
            <p>{t("mapHint")}</p>
          </div>
          <button type="button" className="gaya-modal-close" onClick={onClose} aria-label={t("close")}>
            <X size={18} />
          </button>
        </div>

        <div className="gaya-map-toolbar">
          <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
            <button type="button" className="secondary" onClick={handleUseGps} disabled={locating}>
              <Crosshair size={15} /> {locating ? t("locating") : t("useGps")}
            </button>
            <button
              type="button"
              className="secondary"
              onClick={() => setMapStyle((s) => (s === "m" ? "y" : "m"))}
            >
              <Layers size={15} /> {mapStyle === "m" ? "Satellite" : "Road Map"}
            </button>
            <button
              type="button"
              className="secondary"
              onClick={() => setEmbedMode((v) => !v)}
            >
              <Globe size={15} /> {embedMode ? "Pin Map" : "Google Embed"}
            </button>
          </div>
          <span className="map-coords">
            {geoStatus || `${Number(form.lat).toFixed(4)}, ${Number(form.lng).toFixed(4)}`}
          </span>
        </div>

        {embedMode ? (
          <iframe
            title="Google Maps Location"
            src={embedUrl}
            className="gaya-leaflet-box"
            style={{ border: 0 }}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        ) : (
          <div ref={mapContainerRef} className="gaya-leaflet-box" />
        )}

        <form className="form" onSubmit={handleSubmit}>
          {!pickOnly && (
            <div className="twocol">
              <label>
                {t("addressName")}
                <input
                  placeholder="Home"
                  value={form.nickname}
                  onChange={(e) => setForm({ ...form, nickname: e.target.value })}
                />
              </label>
              <label>
                {t("type")}
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option>Home</option>
                  <option>Work</option>
                  <option>Other</option>
                </select>
              </label>
            </div>
          )}

          <div className="twocol">
            <label>
              {t("street")}
              <input
                placeholder="128 Tahrir St (or tap on map)"
                value={form.street}
                onChange={(e) => setForm({ ...form, street: e.target.value })}
              />
            </label>
            <label>
              {t("city")}
              <input
                placeholder="Cairo"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </label>
          </div>

          <div className="twocol">
            <label>
              {t("governorate")}
              <input
                value={form.governorate}
                onChange={(e) => setForm({ ...form, governorate: e.target.value })}
              />
            </label>
            <label>
              {t("suite")}
              <input
                value={form.suite}
                onChange={(e) => setForm({ ...form, suite: e.target.value })}
              />
            </label>
          </div>

          {error && <p className="error">{error}</p>}

          <div className="gaya-modal-actions">
            <button type="button" className="secondary" onClick={onClose}>
              {t("close")}
            </button>
            <button type="submit" className="primary" disabled={saving}>
              {saving ? "..." : pickOnly ? "Use This Location" : t("saveAddress")}
            </button>
          </div>
        </form>

        {!pickOnly && addresses.length > 0 && (
          <div className="saved-mini-list">
            <small>{t("savedListTitle")}</small>
            {addresses.map((a) => (
              <div
                key={a._id}
                className="saved-mini-item clickable"
                onClick={() => {
                  onSelectSaved?.(a._id);
                  onClose();
                }}
              >
                <div>
                  <b>{a.nickname}</b>
                  <span>
                    {" "}
                    — {a.street}
                    {a.city ? `, ${a.city}` : ""}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn-del-mini"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(a._id);
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(modalNode, document.body) : modalNode;
}
