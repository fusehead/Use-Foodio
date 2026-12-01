import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Loader2 } from 'lucide-react';
import { coordsForDistrict } from '../../data/bangladeshLocations';
import { getCurrentPosition, LatLng } from '../../services/nearby';

interface Props {
  /** District name, used to centre the map before a pin exists. */
  district: string;
  value: LatLng | null;
  onChange: (p: LatLng) => void;
  className?: string;
}

const pin = L.divIcon({
  className: '',
  iconSize: [34, 34],
  iconAnchor: [17, 17],
  html: `<div style="width:34px;height:34px;border-radius:9999px;background:#111;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;font-size:16px;line-height:1">📍</div>`,
});

/** Tap the map or drag the pin to mark where the food should be delivered. OpenStreetMap, no key needed. */
export const AddressPinPicker: React.FC<Props> = ({ district, value, onChange, className }) => {
  const elRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const [locating, setLocating] = useState(false);
  const [err, setErr] = useState('');

  const place = (p: LatLng, fly = false) => {
    const map = mapRef.current;
    if (!map) return;
    if (!markerRef.current) {
      const m = L.marker([p.lat, p.lng], { icon: pin, draggable: true }).addTo(map);
      m.on('dragend', () => {
        const ll = m.getLatLng();
        onChangeRef.current({ lat: ll.lat, lng: ll.lng });
      });
      markerRef.current = m;
    } else {
      markerRef.current.setLatLng([p.lat, p.lng]);
    }
    if (fly) map.setView([p.lat, p.lng], 16);
  };

  useEffect(() => {
    if (!elRef.current || mapRef.current) return;
    const start = value || coordsForDistrict(district);
    const map = L.map(elRef.current, { zoomControl: true }).setView([start.lat, start.lng], value ? 16 : 13);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);
    map.on('click', (e: L.LeafletMouseEvent) => {
      const p = { lat: e.latlng.lat, lng: e.latlng.lng };
      place(p);
      onChangeRef.current(p);
    });
    mapRef.current = map;
    if (value) place(value);
    setTimeout(() => map.invalidateSize(), 200);
    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Parent changed the pin (saved address picked) or the district: follow it.
  useEffect(() => {
    if (value) place(value, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value?.lat, value?.lng]);

  useEffect(() => {
    if (!value && mapRef.current) {
      const c = coordsForDistrict(district);
      mapRef.current.setView([c.lat, c.lng], 13);
    }
  }, [district, value]);

  const useMyLocation = async () => {
    setLocating(true);
    setErr('');
    try {
      const p = await getCurrentPosition();
      place(p, true);
      onChangeRef.current(p);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not get your location.');
    } finally {
      setLocating(false);
    }
  };

  return (
    <div className={className}>
      <div ref={elRef} className="w-full h-56 rounded-2xl overflow-hidden border border-neutral-200 z-0" />
      <div className="flex items-center justify-between gap-3 mt-2">
        <button
          type="button"
          onClick={useMyLocation}
          disabled={locating}
          className="flex items-center gap-1.5 text-xs font-bold text-[#FF3B14] disabled:opacity-60"
        >
          {locating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Crosshair className="w-3.5 h-3.5" />}
          Use my current location
        </button>
        <span className="text-[11px] text-neutral-500">Tap the map or drag the pin</span>
      </div>
      {err && <p className="text-[11px] text-red-600 mt-1">{err}</p>}
    </div>
  );
};
