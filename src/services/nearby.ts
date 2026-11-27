/**
 * "Restaurants near me": the customer's current position + distance helpers.
 * Position comes from the browser (GPS / Wi-Fi). Barikoi turns it into a district and
 * geocodes restaurant addresses; distances are straight-line (haversine) kilometres.
 */
import type { Restaurant } from '../types';
import { coordsForDistrict } from '../data/bangladeshLocations';

export interface LatLng {
  lat: number;
  lng: number;
}

export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const x =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

/** Ask the browser for the current position. Rejects with a friendly message. */
export function getCurrentPosition(): Promise<LatLng> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Your browser does not support location.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      err => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('Location permission was blocked. Allow location access and try again.'));
        } else if (err.code === err.TIMEOUT) {
          reject(new Error('Could not get your location in time. Please try again.'));
        } else {
          reject(new Error('Could not find your location. Please try again.'));
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  });
}

function jitter(seed: string): { dLat: number; dLng: number } {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return {
    dLat: ((h & 0xffff) / 0xffff - 0.5) * 0.04,
    dLng: (((h >> 16) & 0xffff) / 0xffff - 0.5) * 0.04,
  };
}

/** Restaurant map point: its exact pin if known, otherwise its district centre (approximate). */
export function restaurantPoint(r: Restaurant): LatLng & { approx: boolean } {
  if (typeof r.lat === 'number' && typeof r.lng === 'number') {
    return { lat: r.lat, lng: r.lng, approx: false };
  }
  const base = coordsForDistrict(r.location || r.area);
  const j = jitter(r.id);
  return { lat: base.lat + j.dLat, lng: base.lng + j.dLng, approx: true };
}

export interface RestaurantWithDistance {
  restaurant: Restaurant;
  distanceKm: number;
  approx: boolean;
}

export function withDistances(list: Restaurant[], from: LatLng): RestaurantWithDistance[] {
  return list.map(restaurant => {
    const p = restaurantPoint(restaurant);
    return {
      restaurant,
      distanceKm: Math.round(haversineKm(from, p) * 10) / 10,
      approx: p.approx,
    };
  });
}

export function formatDistance(km: number): string {
  return km < 1 ? `${Math.max(100, Math.round((km * 1000) / 50) * 50)} m` : `${km.toFixed(1)} km`;
}
