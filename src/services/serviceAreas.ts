/**
 * City on/off switches (Admin Panel -> Service Areas).
 * Stored in Firestore at settings/serviceAreas so customers see the same switch as the admin:
 *   { cities: { "Sylhet": { open: false }, ... }, updatedAt }
 * Everyone can READ it, only the admin / staff can WRITE it (firestore.rules).
 * A city with no entry is OPEN, so nothing is blocked until the admin pauses it.
 */
import { useSyncExternalStore } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { districtOf } from '../data/bangladeshLocations';

export type CityStates = Record<string, { open: boolean }>;

const CACHE_KEY = 'foodio_city_switches_v1';

function clean(input: any): CityStates {
  const out: CityStates = {};
  if (input && typeof input === 'object') {
    Object.keys(input).forEach(k => {
      const v = input[k];
      if (v && typeof v === 'object' && typeof v.open === 'boolean') out[k] = { open: v.open };
    });
  }
  return out;
}

function readCache(): CityStates {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) return clean(JSON.parse(raw));
  } catch {
    /* ignore */
  }
  return {};
}

let current: CityStates = readCache();
const listeners = new Set<() => void>();
let started = false;

function setCurrent(next: CityStates) {
  if (JSON.stringify(next) === JSON.stringify(current)) return;
  current = next;
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  listeners.forEach(l => l());
}

function startSync() {
  if (started) return;
  started = true;
  try {
    onSnapshot(
      doc(db, 'settings', 'serviceAreas'),
      snap => setCurrent(snap.exists() ? clean((snap.data() as any).cities) : {}),
      err => console.warn('City switches listener error:', err)
    );
  } catch (e) {
    console.warn('Could not start city switches listener:', e);
  }
}

function subscribe(cb: () => void) {
  startSync();
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/** Live city switches (re-renders when the admin changes one). */
export function useCityStates(): CityStates {
  return useSyncExternalStore(subscribe, () => current, () => current);
}

/** Non-React read of the latest known switches. */
export function getCityStates(): CityStates {
  startSync();
  return current;
}

/** True unless the admin paused this city. Accepts a district name or any address text. */
export function isCityOpen(location: string | undefined | null, states: CityStates = current): boolean {
  const district = districtOf(location);
  const s = states[district];
  return s ? s.open : true;
}

/** Admin: switch a city on or off for every customer. */
export async function saveCityOpen(district: string, open: boolean): Promise<void> {
  const next: CityStates = { ...current, [district]: { open } };
  await setDoc(doc(db, 'settings', 'serviceAreas'), { cities: next, updatedAt: Date.now() }, { merge: true });
  setCurrent(next);
}
