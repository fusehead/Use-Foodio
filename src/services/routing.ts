/**
 * Real road routes + travel time for the live maps (customer tracking and the rider's navigation map).
 * Uses the public OSRM routing service (no API key). Results are cached for a minute and every call has a
 * timeout, so a slow / blocked service never breaks the screen - the maps simply fall back to a straight line.
 */
import { useEffect, useRef, useState } from 'react';
import { haversineKm } from './orderSync';

export type LatLng = { lat: number; lng: number };

export interface RoadRoute {
  points: LatLng[];
  distanceKm: number;
  /** Realistic minutes on a motorbike in town traffic */
  durationMin: number;
}

const OSRM = 'https://router.project-osrm.org/route/v1/driving';
// OSRM models cars on free-flowing roads; city traffic + stops make a delivery bike slower.
const TRAFFIC_FACTOR = 1.3;

const cache = new Map<string, { t: number; v: RoadRoute }>();

const keyOf = (a: LatLng, b: LatLng) => `${a.lat.toFixed(4)},${a.lng.toFixed(4)}>${b.lat.toFixed(4)},${b.lng.toFixed(4)}`;

export async function fetchRoadRoute(from: LatLng, to: LatLng): Promise<RoadRoute | null> {
  const k = keyOf(from, to);
  const hit = cache.get(k);
  if (hit && Date.now() - hit.t < 60_000) return hit.v;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const url = `${OSRM}/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) return null;
    const json = await res.json();
    const r = json?.routes?.[0];
    if (!r?.geometry?.coordinates?.length) return null;
    const value: RoadRoute = {
      points: r.geometry.coordinates.map((c: number[]) => ({ lat: c[1], lng: c[0] })),
      distanceKm: Math.round((r.distance / 1000) * 10) / 10,
      durationMin: Math.max(1, Math.round((r.duration / 60) * TRAFFIC_FACTOR)),
    };
    cache.set(k, { t: Date.now(), v: value });
    return value;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Keeps a road route up to date. Re-requests when the start moved ~80 m or the destination changed,
 * but never more often than every 12 s (the moving rider would otherwise hammer the service).
 */
export function useRoadRoute(from: LatLng | null | undefined, to: LatLng | null | undefined, enabled = true): RoadRoute | null {
  const [route, setRoute] = useState<RoadRoute | null>(null);
  const last = useRef<{ from: LatLng; to: LatLng; at: number } | null>(null);
  const fLat = from?.lat, fLng = from?.lng, tLat = to?.lat, tLng = to?.lng;

  useEffect(() => {
    if (!enabled || fLat == null || fLng == null || tLat == null || tLng == null) {
      setRoute(null);
      last.current = null;
      return;
    }
    const f = { lat: fLat, lng: fLng };
    const t = { lat: tLat, lng: tLng };
    const prev = last.current;
    const destChanged = !prev || haversineKm(prev.to, t) > 0.02;
    const moved = !prev || haversineKm(prev.from, f) > 0.08;
    if (!destChanged && !moved) return;

    const wait = prev && !destChanged ? Math.max(0, 12_000 - (Date.now() - prev.at)) : 0;
    let cancelled = false;
    const timer = setTimeout(() => {
      last.current = { from: f, to: t, at: Date.now() };
      fetchRoadRoute(f, t).then(r => {
        if (!cancelled && r) setRoute(r);
      });
    }, wait);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [fLat, fLng, tLat, tLng, enabled]);

  return route;
}
