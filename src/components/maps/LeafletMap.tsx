import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface MapMarker {
  lat: number;
  lng: number;
  label: string;
  kind: 'restaurant' | 'customer' | 'rider';
}

interface LeafletMapProps {
  markers: MapMarker[];
  /** Draw a dashed line through the markers in order (pickup -> dropoff). */
  showRoute?: boolean;
  /** Explicit route to draw (e.g. rider -> customer). Defaults to all markers in order. */
  route?: { lat: number; lng: number }[];
  className?: string;
}

const COLORS: Record<MapMarker['kind'], string> = {
  restaurant: '#FF3B14',
  customer: '#111111',
  rider: '#0EA5E9',
};

const EMOJI: Record<MapMarker['kind'], string> = {
  restaurant: '🍔',
  customer: '📍',
  rider: '🛵',
};

function pinIcon(kind: MapMarker['kind']): L.DivIcon {
  return L.divIcon({
    className: '',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    html: `<div style="width:34px;height:34px;border-radius:9999px;background:${COLORS[kind]};
      border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.35);display:flex;align-items:center;
      justify-content:center;font-size:16px;line-height:1">${EMOJI[kind]}</div>`,
  });
}

/** OpenStreetMap tiles via Leaflet. No API key needed. */
export const LeafletMap: React.FC<LeafletMapProps> = ({ markers, showRoute = true, route, className }) => {
  const elRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  // Create the map once
  useEffect(() => {
    if (!elRef.current || mapRef.current) return;
    const map = L.map(elRef.current, { zoomControl: true, attributionControl: true }).setView(
      [23.9193, 90.7176],
      14
    );
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    // Leaflet needs a size recalculation when mounted inside animated/hidden containers
    const t = setTimeout(() => map.invalidateSize(), 200);
    return () => {
      clearTimeout(t);
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  // Re-fit the view only when the fixed pins change (not on every rider GPS tick), so the customer can pan/zoom freely.
  const fitKey = JSON.stringify([markers.filter(m => m.kind !== 'rider'), markers.some(m => m.kind === 'rider')]);
  const lastFit = useRef('');

  // Redraw markers/route when they change
  const key = JSON.stringify([markers, route]);
  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();

    const pts: L.LatLngTuple[] = [];
    markers.forEach(m => {
      const p: L.LatLngTuple = [m.lat, m.lng];
      pts.push(p);
      L.marker(p, { icon: pinIcon(m.kind), zIndexOffset: m.kind === 'rider' ? 1000 : 0 })
        .bindTooltip(m.label, { direction: 'top', offset: [0, -14] })
        .addTo(layer);
    });
    const line: L.LatLngTuple[] = route ? route.map(r => [r.lat, r.lng] as L.LatLngTuple) : pts;
    if (showRoute && line.length >= 2) {
      L.polyline(line, { color: '#FF3B14', weight: 4, opacity: 0.8, dashArray: '8 8' }).addTo(layer);
    }
    if (lastFit.current !== fitKey) {
      lastFit.current = fitKey;
      if (pts.length === 1) map.setView(pts[0], 15);
      else if (pts.length > 1) map.fitBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: 16 });
    }
  }, [key, showRoute, fitKey]);

  return <div ref={elRef} className={className || 'w-full h-full'} style={{ minHeight: 240, zIndex: 0 }} />;
};
