/**
 * Google Maps Platform Configuration & Helper
 * Handles API key storage, validation, and embed URL generation for Bangladesh Foodio.
 */

import { getCloudMapKeys, saveCloudMapKey } from './platformStore';

const STORAGE_MAPS_KEY = 'foodio_google_maps_api_key';

// Default map center (Dhaka); override per district with coordsForDistrict()
export const DEFAULT_MAP_LOCATION = {
  lat: 23.8103,
  lng: 90.4125,
  address: 'Dhaka, Bangladesh',
};

/**
 * Get active Google Maps API Key from environment or local admin settings
 */
export function getGoogleMapsApiKey(): string {
  // Check env first
  const envKey = (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY;
  if (envKey && envKey.trim() !== '' && envKey !== 'MY_GOOGLE_MAPS_API_KEY') {
    return envKey.trim();
  }

  // Key saved by the admin in Firestore (settings/integrations) - the same for every visitor
  const cloud = getCloudMapKeys().googleMapsApiKey;
  if (cloud && cloud.trim() !== '') return cloud.trim();

  // Old per-browser fallback
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem(STORAGE_MAPS_KEY);
    if (saved && saved.trim() !== '') {
      return saved.trim();
    }
  }

  return '';
}

/**
 * Save Google Maps API Key from Admin Settings panel
 */
export function saveGoogleMapsApiKey(key: string): void {
  if (typeof window === 'undefined') return;
  const clean = key.trim();
  if (!clean) {
    localStorage.removeItem(STORAGE_MAPS_KEY);
  } else {
    localStorage.setItem(STORAGE_MAPS_KEY, clean);
  }
  window.dispatchEvent(new CustomEvent('foodio_maps_key_updated', { detail: clean }));
}

/** Admin: save the key to Firestore so every device uses it. */
export async function saveGoogleMapsApiKeyCloud(key: string): Promise<void> {
  await saveCloudMapKey('googleMapsApiKey', key);
  saveGoogleMapsApiKey(key);
}

/**
 * Check if a valid Google Maps API Key is active
 */
export function isGoogleMapsConfigured(): boolean {
  const key = getGoogleMapsApiKey();
  return Boolean(key && key.length > 10 && !key.includes('MY_'));
}

/**
 * Generate Google Maps Embed iframe URL for an address or area
 */
export function getGoogleMapsEmbedUrl(locationQuery: string = 'Dhaka, Bangladesh'): string {
  const apiKey = getGoogleMapsApiKey();
  const query = encodeURIComponent(locationQuery.includes('Bangladesh') ? locationQuery : `${locationQuery}, Bangladesh`);

  if (apiKey) {
    return `https://www.google.com/maps/embed/v1/place?key=${apiKey}&q=${query}&zoom=15`;
  }

  // Fallback embed for open viewing
  return `https://maps.google.com/maps?q=${query}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
}
