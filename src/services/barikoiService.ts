/**
 * BariKoi Maps & Location Platform Integration Service
 * Website: https://barikoi.com
 * Developer Portal: https://barikoi.com/developer / https://barikoi.xyz
 * 
 * Provides:
 * 1. Location Autocomplete & Search in Bangladesh 
 * 2. Reverse Geocoding (Coordinates -> Bangladeshi Address)
 * 3. Forward Geocoding (Address -> Coordinates)
 * 4. Distance Matrix Calculation
 * 5. BariKoi Map Tile & Web Visualizer
 */

import { getCloudMapKeys, saveCloudMapKey } from './platformStore';

const STORAGE_BARIKOI_KEY = 'foodio_barikoi_api_key';
const BARIKOI_V2 = 'https://barikoi.xyz/v2/api';

/** Query string with the API key. Sent as `api_key` (v2 docs) and `key` (older accounts). */
function keyParams(apiKey: string): string {
  return `api_key=${encodeURIComponent(apiKey)}&key=${encodeURIComponent(apiKey)}`;
}

// Default center (Dhaka) used when a typed address cannot be geocoded
export const DEFAULT_CENTER = {
  lat: 23.8103,
  lng: 90.4125,
  address: 'Dhaka, Bangladesh',
  district: 'Dhaka',
};

// Divisional headquarters for instant search suggestions (offline fallback)
export const LOCAL_HUBS = [
  { place_name: 'Dhaka', area: 'Dhaka', lat: 23.8103, lng: 90.4125 },
  { place_name: 'Chattogram', area: 'Chattogram', lat: 22.3569, lng: 91.7832 },
  { place_name: 'Rajshahi', area: 'Rajshahi', lat: 24.3745, lng: 88.6042 },
  { place_name: 'Khulna', area: 'Khulna', lat: 22.8456, lng: 89.5403 },
  { place_name: 'Barishal', area: 'Barishal', lat: 22.701, lng: 90.3535 },
  { place_name: 'Sylhet', area: 'Sylhet', lat: 24.8949, lng: 91.8687 },
  { place_name: 'Rangpur', area: 'Rangpur', lat: 25.7439, lng: 89.2752 },
  { place_name: 'Mymensingh', area: 'Mymensingh', lat: 24.7471, lng: 90.4203 },
];

/**
 * Retrieve BariKoi API Key (checks VITE_BARIKOI_API_KEY first, then localStorage)
 */
export function getBariKoiApiKey(): string {
  const envKey = (import.meta as any).env?.VITE_BARIKOI_API_KEY;
  if (envKey && envKey.trim() !== '' && !envKey.includes('PLACEHOLDER')) {
    return envKey.trim();
  }

  const cloud = getCloudMapKeys().barikoiApiKey;
  if (cloud && cloud.trim() !== '') return cloud.trim();

  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem(STORAGE_BARIKOI_KEY);
    if (saved && saved.trim() !== '') {
      return saved.trim();
    }
  }

  return '';
}

/**
 * Save BariKoi API Key from Admin Settings Panel
 */
export function saveBariKoiApiKey(key: string): void {
  if (typeof window === 'undefined') return;
  const clean = key.trim();
  if (!clean) {
    localStorage.removeItem(STORAGE_BARIKOI_KEY);
  } else {
    localStorage.setItem(STORAGE_BARIKOI_KEY, clean);
  }
  window.dispatchEvent(new CustomEvent('foodio_barikoi_key_updated', { detail: clean }));
}

/** Admin: save the key to Firestore so every device uses it. */
export async function saveBariKoiApiKeyCloud(key: string): Promise<void> {
  await saveCloudMapKey('barikoiApiKey', key);
  saveBariKoiApiKey(key);
}

/**
 * Check if a valid BariKoi API Key is configured
 */
export function isBariKoiConfigured(): boolean {
  const key = getBariKoiApiKey();
  return Boolean(key && key.length >= 10);
}

export interface BariKoiPlaceResult {
  id?: string | number;
  place_name: string;
  address?: string;
  area?: string;
  city?: string;
  district?: string;
  latitude?: number;
  longitude?: number;
  postCode?: string;
  pType?: string;
}

/**
 * Search locations using BariKoi Autocomplete API
 * Endpoint: https://barikoi.xyz/v2/api/search/autocomplete?api_key={key}&q={q}&city={city}
 */
export async function searchBariKoiLocations(
  query: string,
  city: string = ''
): Promise<BariKoiPlaceResult[]> {
  const clean = query.trim();
  if (!clean || clean.length < 2) return [];

  const apiKey = getBariKoiApiKey();

  // If live key is configured, call official BariKoi API
  if (apiKey) {
    try {
      const url = `${BARIKOI_V2}/search/autocomplete?${keyParams(apiKey)}&q=${encodeURIComponent(clean)}${
        city ? `&city=${encodeURIComponent(city)}` : ''
      }&bangla=false`;

      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        if (json && Array.isArray(json.places)) {
          return json.places.map((p: any) => ({
            id: p.id || Math.random(),
            place_name: p.address || p.name || clean,
            address: p.address,
            area: p.area || city,
            city: p.city || city,
            latitude: parseFloat(p.latitude) || DEFAULT_CENTER.lat,
            longitude: parseFloat(p.longitude) || DEFAULT_CENTER.lng,
            postCode: p.postCode,
            pType: p.pType,
          }));
        }
      }
    } catch (err) {
      console.warn('BariKoi live API error, utilizing local directory fallback:', err);
    }
  }

  // Graceful fallback matching local hubs when waiting for key entry
  const q = clean.toLowerCase();
  const matched = LOCAL_HUBS.filter(
    h => h.place_name.toLowerCase().includes(q) || h.area.toLowerCase().includes(q)
  );

  if (matched.length > 0) {
    return matched.map(m => ({
      place_name: m.place_name,
      address: m.place_name,
      area: m.area,
      city: m.area,
      district: m.area,
      latitude: m.lat,
      longitude: m.lng,
    }));
  }

  // Generative fallback for any typed address
  return [
    {
      place_name: `${clean}, Bangladesh`,
      address: clean,
      area: '',
      city: '',
      district: '',
      latitude: DEFAULT_CENTER.lat,
      longitude: DEFAULT_CENTER.lng,
    },
  ];
}

/**
 * Reverse Geocode via BariKoi API
 * Endpoint: https://barikoi.xyz/v2/api/search/reverse/geocode?api_key={key}&latitude={lat}&longitude={lng}&district=true
 */
export async function reverseGeocodeBariKoi(
  lat: number,
  lng: number
): Promise<{ address: string; area: string; city: string; district: string }> {
  const apiKey = getBariKoiApiKey();

  if (apiKey) {
    try {
      const url = `${BARIKOI_V2}/search/reverse/geocode?${keyParams(apiKey)}&latitude=${lat}&longitude=${lng}&district=true&bangla=false`;

      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        if (json && json.place) {
          const p = json.place;
          return {
            address: p.address || `${p.area || ''}, Bangladesh`,
            area: p.area || '',
            city: p.city || '',
            district: p.district || '',
          };
        }
      }
    } catch (err) {
      console.warn('BariKoi reverse geocode error:', err);
    }
  }

  return {
    address: 'Bangladesh',
    area: '',
    city: '',
    district: '',
  };
}

/**
 * Get BariKoi Web Map Tile or Interactive Embed URL
 */
export function getBariKoiMapTileUrl(z: number, x: number, y: number): string {
  const apiKey = getBariKoiApiKey();
  if (apiKey) {
    return `https://map.barikoi.com/tile/osm-liberty/${z}/${x}/${y}.png?key=${apiKey}`;
  }
  // Standard OpenStreetMap tile fallback
  return `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
}

/**
 * Forward-geocode a typed address to map coordinates using Barikoi.
 * Returns null when no key is configured, nothing matches, or the request fails.
 */
export async function geocodeAddressBariKoi(
  address: string,
  district = ''
): Promise<{ lat: number; lng: number } | null> {
  const apiKey = getBariKoiApiKey();
  const q = [address, district].filter(Boolean).join(', ').trim();
  if (!apiKey || q.length < 3) return null;

  try {
    const res = await fetch(
      `${BARIKOI_V2}/search/autocomplete?${keyParams(apiKey)}&q=${encodeURIComponent(q)}&bangla=false`
    );
    if (!res.ok) return null;
    const json = await res.json();
    const hit = Array.isArray(json?.places)
      ? json.places.find((p: any) => isFinite(parseFloat(p.latitude)) && isFinite(parseFloat(p.longitude)))
      : null;
    if (!hit) return null;
    return { lat: parseFloat(hit.latitude), lng: parseFloat(hit.longitude) };
  } catch (err) {
    console.warn('BariKoi geocode error:', err);
    return null;
  }
}
