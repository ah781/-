import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, Marker } from "leaflet";
import "leaflet/dist/leaflet.css";

type Point = { lat: number; lng: number };
interface Props { pin: Point | null; onPick: (point: Point) => void }

export function DeliveryMap({ pin, onPick }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const marker = useRef<Marker | null>(null);
  const callback = useRef(onPick);
  const initial = useRef(pin);
  const [failed, setFailed] = useState(false);
  callback.current = onPick;

  useEffect(() => {
    let alive = true;
    let instance: LeafletMap | undefined;
    void import("leaflet").then((L) => {
      if (!alive || !container.current) return;
      instance = L.map(container.current, { zoomControl: true, attributionControl: true });
      map.current = instance;
      const start = initial.current;
      instance.setView(start ? [start.lat, start.lng] : [14.5425, 49.1242], start ? 16 : 7);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
      }).addTo(instance);
      const icon = L.divIcon({className: "suntree-map-pin", html: '<span aria-hidden="true">●</span>', iconSize: [26, 26], iconAnchor: [13, 13]});
      if (start) marker.current = L.marker([start.lat, start.lng], { icon }).addTo(instance);
      instance.on("click", (event) => callback.current({ lat: event.latlng.lat, lng: event.latlng.lng }));
      window.setTimeout(() => instance?.invalidateSize(), 100);
    }).catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; marker.current = null; map.current = null; instance?.remove(); };
  }, []);

  useEffect(() => {
    if (!pin || !map.current) return;
    const activeMap = map.current;
    void import("leaflet").then((L) => {
      if (map.current !== activeMap) return;
      const icon = L.divIcon({className: "suntree-map-pin", html: '<span aria-hidden="true">●</span>', iconSize: [26, 26], iconAnchor: [13, 13]});
      if (!marker.current) marker.current = L.marker([pin.lat, pin.lng], { icon }).addTo(activeMap);
      else marker.current.setLatLng([pin.lat, pin.lng]);
      activeMap.setView([pin.lat, pin.lng], Math.max(activeMap.getZoom(), 15));
    });
  }, [pin?.lat, pin?.lng]);

  return <div className="relative h-full w-full" dir="ltr"><div ref={container} className="h-full w-full" aria-label="خريطة اختيار موقع التوصيل" />{failed && <p className="absolute inset-0 flex items-center justify-center bg-surface text-sm text-foreground" dir="rtl">تعذر تحميل الخريطة. يمكنك لصق الإحداثيات أدناه.</p>}<style>{`.suntree-map-pin{display:flex;align-items:center;justify-content:center;border:3px solid #fff;border-radius:50%;background:#008f42;color:#fff;box-shadow:0 2px 8px #0007;font-size:10px}.leaflet-container{z-index:0}`}</style></div>;
}
