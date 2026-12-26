import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Maximize2 } from 'lucide-react';
import { addBaseLayer } from './tiles';
import { pinIcon } from './pins';

export interface MapMarker {
  lat: number;
  lng: number;
  label: string;
  kind: 'restaurant' | 'customer' | 'rider';
}

interface LeafletMapProps {
  markers: MapMarker[];
  /** Draw a line through the markers in order (pickup -> dropoff). */
  showRoute?: boolean;
  /** Explicit route to draw (e.g. rider -> customer). Defaults to all markers in order. */
  route?: { lat: number; lng: number }[];
  /** 'road' = real road route (solid), 'dashed' = straight-line estimate */
  routeStyle?: 'road' | 'dashed';
  /** Keep the map centred on the rider as they move (rider can switch it off by dragging the map) */
  defaultFollow?: boolean;
  className?: string;
  /** Height in px of the part of the map that a bottom sheet covers: pins are kept inside the visible part above it. */
  bottomInset?: number;
  /** 'top' puts the follow / fit buttons at the top right (when a sheet covers the bottom). */
  controlsPosition?: 'bottom' | 'top';
  /** The +/- buttons. Off on phones (pinch to zoom). */
  zoomControl?: boolean;
}

const bearing = (a: L.LatLng, b: L.LatLng) => {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const y = Math.sin(toRad(b.lng - a.lng)) * Math.cos(toRad(b.lat));
  const x = Math.cos(toRad(a.lat)) * Math.sin(toRad(b.lat)) - Math.sin(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.cos(toRad(b.lng - a.lng));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
};

let pulseCssAdded = false;
function ensurePulseCss() {
  if (pulseCssAdded || typeof document === 'undefined') return;
  pulseCssAdded = true;
  const st = document.createElement('style');
  st.textContent = '@keyframes foodioPulse{0%{transform:scale(.6);opacity:.45}100%{transform:scale(1.6);opacity:0}}@keyframes foodioDash{to{stroke-dashoffset:-16}}.foodio-route-dash{animation:foodioDash 1.2s linear infinite}';
  document.head.appendChild(st);
}

/** OpenStreetMap tiles via Leaflet. No API key needed. Markers glide smoothly instead of jumping. */
export const LeafletMap: React.FC<LeafletMapProps> = ({
  markers,
  showRoute = true,
  route,
  routeStyle = 'dashed',
  defaultFollow = false,
  className,
  bottomInset = 0,
  controlsPosition = 'bottom',
  zoomControl = true,
}) => {
  const elRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const markerRefs = useRef<Map<string, L.Marker>>(new Map());
  const labelRefs = useRef<Map<string, string>>(new Map());
  const anims = useRef<Map<L.Marker, number>>(new Map());
  const lastFit = useRef('');
  const [follow, setFollow] = useState(defaultFollow);
  const followRef = useRef(follow);
  followRef.current = follow;

  const hasRider = markers.some(m => m.kind === 'rider');

  // Create the map once
  useEffect(() => {
    if (!elRef.current || mapRef.current) return;
    ensurePulseCss();
    const map = L.map(elRef.current, { zoomControl, attributionControl: true }).setView([23.9193, 90.7176], 14);
    addBaseLayer(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    // dragging the map yourself switches "follow" off
    map.on('dragstart', () => setFollow(false));

    const t = setTimeout(() => map.invalidateSize(), 200);
    const markersMap = markerRefs.current;
    const animMap = anims.current;
    return () => {
      clearTimeout(t);
      animMap.forEach(id => cancelAnimationFrame(id));
      animMap.clear();
      markersMap.clear();
      labelRefs.current.clear();
      map.remove();
      mapRef.current = null;
      routeLayerRef.current = null;
    };
  }, []);

  const glide = (m: L.Marker, to: L.LatLng, ms = 1600) => {
    const from = m.getLatLng();
    const dist = from.distanceTo(to);
    if (dist < 1) return;
    const prev = anims.current.get(m);
    if (prev) cancelAnimationFrame(prev);
    // heading arrow for the rider (only when it really moved)
    if (dist > 8) {
      const hd = m.getElement()?.querySelector('.hd') as HTMLElement | null;
      if (hd) {
        hd.style.opacity = '1';
        hd.style.transform = `rotate(${bearing(from, to)}deg)`;
      }
    }
    if (dist > 2500) {
      m.setLatLng(to);
      return;
    }
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      m.setLatLng([from.lat + (to.lat - from.lat) * e, from.lng + (to.lng - from.lng) * e]);
      if (k < 1) anims.current.set(m, requestAnimationFrame(step));
      else anims.current.delete(m);
    };
    anims.current.set(m, requestAnimationFrame(step));
  };

  const fitAll = () => {
    const map = mapRef.current;
    if (!map) return;
    const pts: L.LatLngTuple[] = markers.map(m => [m.lat, m.lng]);
    route?.forEach(r => pts.push([r.lat, r.lng]));
    if (pts.length === 1) map.setView(pts[0], 15);
    else if (pts.length > 1) {
      const b = L.latLngBounds(pts);
      if (bottomInset > 0) map.fitBounds(b, { paddingTopLeft: [70, 70], paddingBottomRight: [70, 30 + bottomInset], maxZoom: 16 });
      else map.fitBounds(b, { padding: [40, 40], maxZoom: 16 });
    }
  };

  // Re-fit the view only when the fixed pins change (not on every rider GPS tick), so people can pan/zoom freely.
  const fitKey = JSON.stringify([markers.filter(m => m.kind !== 'rider'), hasRider]);

  // Markers: create / glide / remove
  const markersKey = JSON.stringify(markers);
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const seen = new Set<string>();
    const counters: Record<string, number> = {};
    markers.forEach(m => {
      counters[m.kind] = (counters[m.kind] || 0) + 1;
      const id = `${m.kind}:${counters[m.kind]}`;
      seen.add(id);
      const pos = L.latLng(m.lat, m.lng);
      let mk = markerRefs.current.get(id);
      if (!mk) {
        mk = L.marker(pos, { icon: pinIcon(m.kind, m.label), zIndexOffset: m.kind === 'rider' ? 1000 : 0 }).addTo(map);
        markerRefs.current.set(id, mk);
        labelRefs.current.set(id, m.label);
        if (m.kind === 'rider' && followRef.current) map.setView(pos, 16);
      } else {
        if (labelRefs.current.get(id) !== m.label) {
          labelRefs.current.set(id, m.label);
          const oldHd = mk.getElement()?.querySelector('.hd') as HTMLElement | null;
          const keep = oldHd ? { opacity: oldHd.style.opacity, transform: oldHd.style.transform } : null;
          mk.setIcon(pinIcon(m.kind, m.label));
          const newHd = mk.getElement()?.querySelector('.hd') as HTMLElement | null;
          if (keep && newHd) {
            newHd.style.transition = 'none';
            newHd.style.opacity = keep.opacity;
            newHd.style.transform = keep.transform;
          }
        }
        if (m.kind === 'rider') glide(mk, pos);
        else mk.setLatLng(pos);
      }
      if (m.kind === 'rider' && followRef.current) map.panTo(pos, { animate: true, duration: 1.2 });
    });
    markerRefs.current.forEach((mk, id) => {
      if (!seen.has(id)) {
        mk.remove();
        markerRefs.current.delete(id);
        labelRefs.current.delete(id);
      }
    });

    if (lastFit.current !== fitKey) {
      lastFit.current = fitKey;
      if (!followRef.current) fitAll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markersKey, fitKey]);

  // Route line
  const routeKey = JSON.stringify([route?.length, route?.[0], route?.[route.length - 1], routeStyle, showRoute, markers.map(m => [m.lat, m.lng])]);
  useEffect(() => {
    const layer = routeLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    const line: L.LatLngTuple[] = route ? route.map(r => [r.lat, r.lng] as L.LatLngTuple) : markers.map(m => [m.lat, m.lng] as L.LatLngTuple);
    if (!showRoute || line.length < 2) return;
    if (routeStyle === 'road') {
      L.polyline(line, { color: '#ffffff', weight: 9, opacity: 0.9, lineCap: 'round', lineJoin: 'round' }).addTo(layer);
      L.polyline(line, { color: '#FF3B14', weight: 5, opacity: 0.95, lineCap: 'round', lineJoin: 'round' }).addTo(layer);
    } else {
      L.polyline(line, { color: '#FF3B14', weight: 4, opacity: 0.85, dashArray: '8 8', className: 'foodio-route-dash' }).addTo(layer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey]);

  const toggleFollow = () => {
    const next = !follow;
    setFollow(next);
    const rider = markers.find(m => m.kind === 'rider');
    if (next && rider && mapRef.current) mapRef.current.setView([rider.lat, rider.lng], Math.max(mapRef.current.getZoom(), 16), { animate: true });
  };

  return (
    <div className="relative w-full h-full" style={{ minHeight: 240 }}>
      <div ref={elRef} className={className || 'w-full h-full'} style={{ minHeight: 240, zIndex: 0 }} />
      <div
        className={`absolute right-3 z-[500] flex flex-col gap-2 ${controlsPosition === 'top' ? '' : 'bottom-8'}`}
        style={controlsPosition === 'top' ? { top: 'calc(var(--sat, env(safe-area-inset-top, 0px)) + 64px)' } : undefined}
      >
        {hasRider && (
          <button
            type="button"
            onClick={toggleFollow}
            aria-label="Follow rider"
            className={`w-10 h-10 rounded-full shadow-lg flex items-center justify-center border ${
              follow ? 'bg-[#0EA5E9] text-white border-[#0EA5E9]' : 'bg-white text-neutral-700 border-neutral-200'
            }`}
          >
            <Crosshair className="w-5 h-5" />
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setFollow(false);
            fitAll();
          }}
          aria-label="Show whole route"
          className="w-10 h-10 rounded-full bg-white text-neutral-700 shadow-lg border border-neutral-200 flex items-center justify-center"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
