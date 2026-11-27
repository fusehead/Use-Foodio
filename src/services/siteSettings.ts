/**
 * Public site details (footer contact info, platform name) edited in Admin Panel -> Settings.
 * Stored in Firestore at settings/general: everyone can read, only the admin can write (firestore.rules).
 */
import { useSyncExternalStore } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from './firebase';

export interface SiteContact {
  platformName: string;
  supportPhone: string;
  supportEmail: string;
  supportAddress: string;
  emergencyHotline: string;
  maintenanceMode: boolean;
}

export const DEFAULT_SITE_CONTACT: SiteContact = {
  platformName: 'Foodio',
  supportPhone: '+880 1700-366346',
  supportEmail: 'support@foodio.com.bd',
  supportAddress: 'Serving all 64 districts of Bangladesh',
  emergencyHotline: '',
  maintenanceMode: false,
};

const CACHE_KEY = 'foodio_site_contact_v1';
const FIELDS = Object.keys(DEFAULT_SITE_CONTACT) as (keyof SiteContact)[];

function clean(input: any): Partial<SiteContact> {
  const out: Partial<SiteContact> = {};
  if (input && typeof input === 'object') {
    FIELDS.forEach(k => {
      if (k === 'maintenanceMode') {
        if (typeof input[k] === 'boolean') out[k] = input[k];
      } else if (typeof input[k] === 'string') {
        (out as Record<string, unknown>)[k] = input[k].slice(0, 200);
      }
    });
  }
  return out;
}

function readCache(): SiteContact {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) return { ...DEFAULT_SITE_CONTACT, ...clean(JSON.parse(raw)) };
  } catch {
    /* ignore */
  }
  return DEFAULT_SITE_CONTACT;
}

let current: SiteContact = readCache();
/** What is actually stored in Firestore (null until/unless a saved doc exists). */
let remote: SiteContact | null = null;
const listeners = new Set<() => void>();

function setCurrent(next: SiteContact) {
  if (JSON.stringify(next) === JSON.stringify(current)) return;
  current = next;
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  listeners.forEach(l => l());
}

let started = false;
function startSync() {
  if (started) return;
  started = true;
  try {
    onSnapshot(
      doc(db, 'settings', 'general'),
      snap => {
        if (snap.exists()) {
          remote = { ...DEFAULT_SITE_CONTACT, ...clean(snap.data()) };
          setCurrent(remote);
          listeners.forEach(l => l());
        }
      },
      err => console.warn('Site settings listener failed:', err)
    );
  } catch (e) {
    console.warn('Could not start site settings sync:', e);
  }
}
startSync();

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useSiteContact(): SiteContact {
  return useSyncExternalStore(subscribe, () => current, () => DEFAULT_SITE_CONTACT);
}

/** The published values from Firestore, or null if nothing has been published yet. */
export function useRemoteSiteContact(): SiteContact | null {
  return useSyncExternalStore(subscribe, () => remote, () => null);
}

/** Admin only (enforced by Firestore rules). */
export async function saveSiteContact(values: Partial<SiteContact>): Promise<void> {
  const data = clean(values);
  await setDoc(doc(db, 'settings', 'general'), { ...data, updatedAt: Date.now() }, { merge: true });
}
