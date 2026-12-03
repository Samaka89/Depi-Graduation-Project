import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { Crosshair, Layers, MapPin, Trash2, X } from "lucide-react";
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

export default function AddressMapModal({ open, onClose, addresses, onSaved, onDeleted }) {
  const { t } = useLang();
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const tileLayerRef = useRef(null);
  const skipForwardRef = useRef(false);

  const [mapStyle, setMapStyle] = useState("m"); // 'm' = Google Road, 'y' = Google Satellite Hybrid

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
      animate: true,
    });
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
    if (!open || !mapContainerRef.current) return;

    const initialLat = form.lat || DEFAULT_CENTER[0];
    const initialLng = form.lng || DEFAULT_CENTER[1];
    const map = L.map(mapContainerRef.current, {
      center: [initialLat, initialLng],
      zoom: 14,
      zoomControl: true,
    });

    const googleTiles = L.tileLayer(
      `https://mt{s}.google.com/vt/lyrs=${mapStyle}&hl=en&x={x}&y={y}&z={z}`,
      {
        subdomains: "0123",
        attribution: "&copy; Google Maps",
        maxZoom: 20,
      }
    );

    let switchedFallback = false;
    googleTiles.on("tileerror", () => {
      if (switchedFallback) return;
      switchedFallback = true;
      L.tileLayer(
        "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
        { subdomains: "abcd", attribution: "&copy; OpenStreetMap &copy; CARTO", maxZoom: 19 }
      ).addTo(map);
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
    const t1 = setTimeout(() => map.invalidateSize(), 120);
    const t2 = setTimeout(() => map.invalidateSize(), 350);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      if (ro) ro.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      tileLayerRef.current = null;
    };
  }, [open]);

  useEffect(() => {
    if (!tileLayerRef.current) return;
    tileLayerRef.current.setUrl(
      `https://mt{s}.google.com/vt/lyrs=${mapStyle}&hl=en&x={x}&y={y}&z={z}`
    );
  }, [mapStyle]);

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
    setSaving(true);
    try {
      const res = await api("/addresses", {
        method: "POST",
        body: JSON.stringify(form),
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
      onSaved(res.address);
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

  return (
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
          </div>
          <span className="map-coords">
            {geoStatus || `${Number(form.lat).toFixed(4)}, ${Number(form.lng).toFixed(4)}`}
          </span>
        </div>

        <div ref={mapContainerRef} className="gaya-leaflet-box" />

        <form className="form" onSubmit={handleSubmit}>
          <div className="twocol">
            <label>
              {t("addressName")}
              <input
                required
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

          <div className="twocol">
            <label>
              {t("street")}
              <input
                required
                placeholder="128 Tahrir St"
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
              {saving ? "..." : t("saveAddress")}
            </button>
          </div>
        </form>

        {addresses.length > 0 && (
          <div className="saved-mini-list">
            <small>{t("savedListTitle")}</small>
            {addresses.map((a) => (
              <div key={a._id} className="saved-mini-item">
                <div>
                  <b>{a.nickname}</b>
                  <span>
                    {" "}
                    — {a.street}
                    {a.city ? `, ${a.city}` : ""}
                  </span>
                </div>
                <button type="button" className="btn-del-mini" onClick={() => handleDelete(a._id)}>
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
