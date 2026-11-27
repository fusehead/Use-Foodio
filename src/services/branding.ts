/**
 * Site branding (logo) managed from Admin Panel -> Settings.
 * Stored in Firestore at settings/branding so every visitor sees the update in real time.
 * Only the admin account may write it (see firestore.rules); everyone can read it.
 */
import { useSyncExternalStore } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from './firebase';

const CACHE_KEY = 'foodio_brand_logo_v1';
const BRANDING_PATH = ['settings', 'branding'] as const;

function readCache(): string | null {
  try {
    const v = localStorage.getItem(CACHE_KEY);
    return v && v.startsWith('data:image/') ? v : null;
  } catch {
    return null;
  }
}

let currentLogo: string | null = readCache();
const listeners = new Set<() => void>();

function setLogo(next: string | null) {
  if (next === currentLogo) return;
  currentLogo = next;
  try {
    if (next) localStorage.setItem(CACHE_KEY, next);
    else localStorage.removeItem(CACHE_KEY);
  } catch {
    /* storage may be unavailable */
  }
  applyFavicon(next);
  listeners.forEach(l => l());
}

function applyFavicon(logo: string | null) {
  if (typeof document === 'undefined') return;
  const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) return;
  if (!link.dataset.defaultHref) link.dataset.defaultHref = link.getAttribute('href') || '';
  if (logo) {
    link.setAttribute('href', logo);
    link.removeAttribute('type');
  } else {
    link.setAttribute('href', link.dataset.defaultHref || '/brand/favicon.png');
    link.setAttribute('type', 'image/png');
  }
}

let started = false;
function startSync() {
  if (started) return;
  started = true;
  applyFavicon(currentLogo);
  try {
    onSnapshot(
      doc(db, ...BRANDING_PATH),
      snap => {
        const url = snap.exists() ? (snap.data() as { logoUrl?: string }).logoUrl : '';
        // Only ever accept raster data URLs we created ourselves.
        setLogo(url && url.startsWith('data:image/') ? url : null);
      },
      err => console.warn('Branding listener failed:', err)
    );
  } catch (e) {
    console.warn('Could not start branding sync:', e);
  }
}
startSync();

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** Current custom logo (data URL) or null when the default Foodio logo should be shown. */
export function useBrandLogo(): string | null {
  return useSyncExternalStore(subscribe, () => currentLogo, () => null);
}

/** Admin only (enforced by Firestore rules). Pass null to go back to the default logo. */
export async function saveBrandLogo(dataUrl: string | null): Promise<void> {
  await setDoc(
    doc(db, ...BRANDING_PATH),
    { logoUrl: dataUrl || '', updatedAt: Date.now() },
    { merge: true }
  );
}
