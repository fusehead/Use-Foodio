/**
 * One person = one rider application.
 *
 * An e-mail, a phone number and an NID number can each be used by ONE application only. Every application also writes
 * one tiny "key" document per value into Firestore collection `riderIdentity` (document id = field + SHA-256 of the
 * normalised value, so no real e-mail / phone / NID is stored there). Writing the application and its keys is ONE
 * atomic batch; firestore.rules allow a key only to be CREATED, never changed, so a second application with the same
 * value is refused by the database itself (not just by this page).
 *
 * When the admin rejects an application its keys are deleted, so that person can apply again with correct details.
 */
import { doc, getDoc, deleteDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';

export const RIDER_IDENTITY_COLLECTION = 'riderIdentity';

export type IdentityField = 'email' | 'phone' | 'nid';

export interface ApplicantIdentity {
  email?: string;
  phone?: string;
  nid?: string;
}

export interface IdentityKey {
  field: IdentityField;
  key: string;
}

export const DUPLICATE_MESSAGES: Record<IdentityField, string> = {
  email: 'This e-mail address has already been used for a rider application. Please use a different e-mail.',
  phone: 'This phone number has already been used for a rider application. Please use a different number.',
  nid: 'This NID number has already been used for a rider application.',
};

export function normalizeEmail(v: string | undefined | null): string {
  return String(v || '').trim().toLowerCase();
}

/** 01XXXXXXXXX (also accepts +880 / 880 / spaces / dashes). */
export function normalizePhoneValue(v: string | undefined | null): string {
  let d = String(v || '').replace(/[^0-9]/g, '');
  if (d.startsWith('880')) d = '0' + d.slice(3);
  if (d.length === 10 && d.startsWith('1')) d = '0' + d;
  return d;
}

/** Digits only (spaces / dashes removed). */
export function normalizeNidValue(v: string | undefined | null): string {
  return String(v || '').replace(/[^0-9]/g, '');
}

/** Bangladesh NID / smart card / birth certificate registration numbers have 10, 13 or 17 digits. */
export function isValidNidNumber(v: string | undefined | null): boolean {
  return /^(\d{10}|\d{13}|\d{17})$/.test(normalizeNidValue(v));
}

function fallbackHex64(input: string): string {
  // Only used where crypto.subtle does not exist (plain http during development). Deterministic, 64 hex chars.
  let out = '';
  for (let seed = 0; seed < 8; seed++) {
    let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    out += ((h1 >>> 0).toString(16).padStart(8, '0'));
    void h2;
  }
  return out.slice(0, 64);
}

async function sha256Hex(input: string): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
      return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    // fall through
  }
  return fallbackHex64(input);
}

/** The keys (one per value that was given) for an applicant. */
export async function identityKeysFor(id: ApplicantIdentity): Promise<IdentityKey[]> {
  const items: [IdentityField, string][] = [
    ['email', normalizeEmail(id.email)],
    ['phone', normalizePhoneValue(id.phone)],
    ['nid', normalizeNidValue(id.nid)],
  ];
  const keys: IdentityKey[] = [];
  for (const [field, value] of items) {
    if (!value) continue;
    keys.push({ field, key: `${field}_${await sha256Hex(`foodio-rider:${field}:${value}`)}` });
  }
  return keys;
}

/** The first field (email, phone, nid) that is already used by another application, or null. */
export async function findDuplicateField(keys: IdentityKey[]): Promise<IdentityField | null> {
  for (const k of keys) {
    const snap = await getDoc(doc(db, RIDER_IDENTITY_COLLECTION, k.key));
    if (snap.exists()) return k.field;
  }
  return null;
}

export function duplicateError(field: IdentityField): Error {
  return Object.assign(new Error(DUPLICATE_MESSAGES[field]), { code: 'duplicate-applicant', field });
}

/**
 * Before the application is sent: is any of these values already used? Throws a friendly error if so.
 * (Network problems are ignored here; the database rules still enforce it when the application is saved.)
 */
export async function assertApplicantAvailable(id: ApplicantIdentity): Promise<void> {
  let dup: IdentityField | null = null;
  try {
    dup = await findDuplicateField(await identityKeysFor(id));
  } catch (e) {
    console.warn('Could not pre-check the applicant:', e);
    return;
  }
  if (dup) throw duplicateError(dup);
}

/** Admin: free the keys of a rejected application so the person can apply again. */
export async function releaseApplicantKeys(id: ApplicantIdentity): Promise<void> {
  const keys = await identityKeysFor(id);
  await Promise.all(keys.map(k => deleteDoc(doc(db, RIDER_IDENTITY_COLLECTION, k.key)).catch(() => {})));
}

/**
 * Admin: applications that were sent BEFORE this system existed have no keys yet. Create the missing ones (once per
 * application, remembered on this device) so that their e-mail / phone / NID are protected too.
 */
export async function backfillApplicantKeys(
  apps: { id: string; status: string; email?: string; phone?: string; nidNumber?: string }[]
): Promise<void> {
  const DONE_KEY = 'foodio_identity_backfill_v1';
  let done: string[] = [];
  try {
    done = JSON.parse(localStorage.getItem(DONE_KEY) || '[]');
  } catch {
    done = [];
  }
  const doneSet = new Set(done);
  for (const a of apps) {
    if (doneSet.has(a.id) || a.status === 'Rejected') continue;
    try {
      const keys = await identityKeysFor({ email: a.email, phone: a.phone, nid: a.nidNumber });
      for (const k of keys) {
        const ref = doc(db, RIDER_IDENTITY_COLLECTION, k.key);
        const snap = await getDoc(ref);
        if (!snap.exists()) await setDoc(ref, { appId: a.id, field: k.field, createdAt: Date.now() });
      }
      doneSet.add(a.id);
    } catch (e) {
      console.warn('Identity key backfill failed for', a.id, e);
      break; // try again next time (e.g. rules not published yet)
    }
  }
  try {
    localStorage.setItem(DONE_KEY, JSON.stringify(Array.from(doneSet)));
  } catch {}
}
