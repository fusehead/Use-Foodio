/**
 * Where customers can download the Foodio app. Set in Admin Panel -> Settings -> "Mobile app download (QR code)".
 * Stored in Firestore at settings/appLinks: everyone can read, only the admin can write (firestore.rules, settings/{id}).
 * Nothing is shown to customers unless its link is real.
 */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from './firebase';

export interface AppLinks {
  /** Google Play page of the app. Empty = no Google Play button. */
  playStore: string;
  /** App Store page of the app. Empty = no App Store button. */
  appStore: string;
  /** Direct link to the Android APK (any https link). Empty = use the file uploaded to this server at DEFAULT_APK_PATH. */
  apkUrl: string;
  /** Link the QR code opens. Empty = automatic (Google Play, else the APK, else the App Store, else this website). */
  qrUrl: string;
}

export const DEFAULT_APP_LINKS: AppLinks = { playStore: '', appStore: '', apkUrl: '', qrUrl: '' };

/** The APK uploaded to the server (see CHANGES note): https://usefoodio.com/download/foodio.apk */
export const DEFAULT_APK_PATH = '/download/foodio.apk';

const CACHE_KEY = 'foodio_app_links_v1';
const FIELDS = Object.keys(DEFAULT_APP_LINKS) as (keyof AppLinks)[];

/** Only normal web links are accepted (no javascript: or data: links). */
export function isSafeUrl(u: string): boolean {
  return /^https?:\/\/[^\s]+$/i.test(u) && u.length <= 500;
}

/** '' when fine, otherwise the problem in words (used by the admin form). */
export function validateAppLink(u: string): string {
  const v = u.trim();
  if (!v) return '';
  if (!isSafeUrl(v)) return 'Must be a full link starting with https://';
  return '';
}

function clean(input: any): AppLinks {
  const out: AppLinks = { ...DEFAULT_APP_LINKS };
  if (input && typeof input === 'object') {
    FIELDS.forEach(k => {
      const v = typeof input[k] === 'string' ? input[k].trim() : '';
      out[k] = isSafeUrl(v) ? v : '';
    });
  }
  return out;
}

function readCache(): AppLinks {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) return clean(JSON.parse(raw));
  } catch {
    /* ignore */
  }
  return DEFAULT_APP_LINKS;
}

let current: AppLinks = readCache();
const listeners = new Set<() => void>();

function setCurrent(next: AppLinks) {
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
      doc(db, 'settings', 'appLinks'),
      snap => {
        if (snap.exists()) setCurrent(clean(snap.data()));
        // "no document" only counts when it comes from the server; from the empty local cache (bad network) it means "not known yet"
        else if (!snap.metadata.fromCache) setCurrent(DEFAULT_APP_LINKS);
      },
      err => console.warn('App links listener failed:', err)
    );
  } catch (e) {
    console.warn('Could not start app links sync:', e);
  }
}
startSync();

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useAppLinks(): AppLinks {
  return useSyncExternalStore(subscribe, () => current, () => DEFAULT_APP_LINKS);
}

/** Admin only (enforced by Firestore rules). */
export async function saveAppLinks(values: AppLinks): Promise<void> {
  await setDoc(doc(db, 'settings', 'appLinks'), { ...clean(values), updatedAt: Date.now() });
}

/* ------------------------------------------------------------------ the APK file on this server */
let serverApk: boolean | null = null;

/** true when /download/foodio.apk really exists on this server (a missing file would otherwise return the website page). */
async function checkServerApk(): Promise<boolean> {
  if (serverApk !== null) return serverApk;
  try {
    const r = await fetch(DEFAULT_APK_PATH, { method: 'HEAD', cache: 'no-store' });
    const type = (r.headers.get('content-type') || '').toLowerCase();
    serverApk = r.ok && !type.includes('text/html');
  } catch {
    serverApk = false;
  }
  return serverApk;
}

/** null while checking, then true / false */
export function useServerApk(enabled = true): boolean | null {
  const [ok, setOk] = useState<boolean | null>(serverApk);
  useEffect(() => {
    if (!enabled || serverApk !== null) return;
    let alive = true;
    checkServerApk().then(v => alive && setOk(v));
    return () => {
      alive = false;
    };
  }, [enabled]);
  return ok;
}

/* ------------------------------------------------------------------ what to show */
export const toAbsoluteUrl = (u: string) => (/^https?:\/\//i.test(u) ? u : `${window.location.origin}${u}`);

/** The Android APK link to offer: the one the admin typed, else the file on this server (if it exists), else ''. */
export function resolveApkHref(links: AppLinks, serverHasApk: boolean | null): string {
  if (links.apkUrl) return links.apkUrl;
  return serverHasApk ? DEFAULT_APK_PATH : '';
}

/** What the QR code opens. */
export function resolveQrTarget(links: AppLinks, apkHref: string): string {
  if (links.qrUrl) return links.qrUrl;
  if (links.playStore) return links.playStore;
  if (apkHref) return toAbsoluteUrl(apkHref);
  if (links.appStore) return links.appStore;
  return window.location.origin;
}
