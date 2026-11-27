/**
 * Staff / employee accounts — Firebase Authentication + Firestore.
 *
 * Same design as partner/rider accounts (see portalAuth.ts):
 *  - Each staff member gets a Firebase Auth user with an internal e-mail such as
 *    `s-emp-101-v1@staff.usefoodio.com`. Staff never type it; they sign in on /admin/login with their
 *    Employee ID (e.g. EMP-101) + password.
 *  - The Employee ID -> internal e-mail lookup is `portalLogins/staff_<id>` (one document, no listing).
 *  - The profile (name, role, Active/Suspended) is `staff/{uid}`. Only the Super Admin can write it.
 *  - The Super Admin creates accounts from the browser through a SECOND Firebase app instance, so the admin
 *    stays signed in. "Set new password" rotates the account (-v2, -v3 ...) because changing someone else's
 *    password needs the Admin SDK; the old Auth user is left behind without a profile and is useless.
 */
import { signInWithEmailAndPassword, signOut, User as FbUser } from 'firebase/auth';
import { collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { createAuthUser, loginKey, MIN_PORTAL_PASSWORD, PORTAL_LOGINS_COLLECTION } from './portalAuth';
import type { AdminRole } from '../types/admin';

export const STAFF_EMAIL_DOMAIN = 'staff.usefoodio.com';
export const STAFF_COLLECTION = 'staff';
export const MIN_STAFF_PASSWORD = MIN_PORTAL_PASSWORD;

export type StaffRole = 'Operations Manager' | 'Dispatcher' | 'Customer Support' | 'Finance Manager';
export const STAFF_ROLES: StaffRole[] = ['Dispatcher', 'Customer Support', 'Operations Manager', 'Finance Manager'];

export interface StaffProfile {
  uid: string;
  id: string; // Employee ID, e.g. EMP-101
  name: string;
  email: string; // contact e-mail (not used to sign in)
  phone: string;
  role: StaffRole;
  authEmail: string;
  authVersion: number;
  status: 'Active' | 'Suspended';
  createdAt: string;
}

export function isStaffUser(user: FbUser | null | undefined): boolean {
  return !!user && (user.email || '').toLowerCase().endsWith('@' + STAFF_EMAIL_DOMAIN);
}

/** Map a staff job role to the admin panel's role label. */
export function staffRoleToAdminRole(role: StaffRole): AdminRole {
  switch (role) {
    case 'Customer Support':
      return 'Support Agent';
    case 'Finance Manager':
      return 'Finance Manager';
    default:
      return 'Operations Manager';
  }
}

/** Roles that may see money pages (payments, payouts, revenue, settlements). */
export function staffCanSeeFinance(role: StaffRole | undefined): boolean {
  return role === 'Finance Manager' || role === 'Operations Manager';
}

const todayLabel = () => new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

const slug = (v: string) =>
  (v || 'x').toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'x';

const buildAuthEmail = (id: string, version: number) => `s-${slug(id)}-v${version}@${STAFF_EMAIL_DOMAIN}`;
const loginDocId = (id: string) => `staff_${loginKey(id)}`;

export function normalizeStaffId(raw: string): string {
  return (raw || '').trim().toUpperCase().replace(/\s+/g, '');
}

export function staffErrorMessage(e: any): string {
  switch (e?.code) {
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
    case 'auth/invalid-email':
      return 'Incorrect Employee ID or password.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'auth/network-request-failed':
      return 'Network problem. Check your internet connection and try again.';
    case 'auth/weak-password':
      return `Password must be at least ${MIN_STAFF_PASSWORD} characters.`;
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled in Firebase (Authentication -> Sign-in method).';
    case 'permission-denied':
      return 'Permission denied by Firestore rules. Publish the latest firestore.rules (see ADMIN_SETUP.md).';
  }
  if (e?.message && !String(e.message).startsWith('Firebase:')) return e.message;
  return 'Something went wrong. Please try again.';
}

function assertPassword(password: string) {
  if (!password || password.length < MIN_STAFF_PASSWORD) {
    throw Object.assign(new Error(`Password must be at least ${MIN_STAFF_PASSWORD} characters.`), { code: 'auth/weak-password' });
  }
}

const toProfile = (uid: string, data: any): StaffProfile => ({ ...(data as any), uid });

// ------------------------------------------------------------------ reads

export async function loadStaffProfile(uid: string): Promise<StaffProfile | null> {
  const snap = await getDoc(doc(db, STAFF_COLLECTION, uid));
  return snap.exists() ? toProfile(uid, snap.data()) : null;
}

export async function listStaff(): Promise<StaffProfile[]> {
  const snap = await getDocs(collection(db, STAFF_COLLECTION));
  return snap.docs.map(d => toProfile(d.id, d.data()));
}

/** Super Admin: live list of all staff accounts. */
export function subscribeStaff(onData: (rows: StaffProfile[]) => void, onError?: (e: any) => void): () => void {
  return onSnapshot(
    collection(db, STAFF_COLLECTION),
    snap => onData(snap.docs.map(d => toProfile(d.id, d.data())).sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }))),
    err => {
      console.warn('Staff listener error:', err);
      onError?.(err);
    }
  );
}

/** Next free Employee ID: EMP-101, EMP-102, ... */
export function nextStaffId(existing: Pick<StaffProfile, 'id'>[]): string {
  let max = 100;
  for (const s of existing) {
    const m = /^EMP-(\d+)$/i.exec(s.id);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return `EMP-${max + 1}`;
}

// ------------------------------------------------------------------ super admin: create / update

async function createStaffAuthUser(id: string, startVersion: number, password: string) {
  let version = startVersion;
  for (let i = 0; i < 6; i++, version++) {
    const authEmail = buildAuthEmail(id, version);
    try {
      const uid = await createAuthUser(authEmail, password);
      return { uid, authEmail, authVersion: version };
    } catch (e: any) {
      if (e?.code !== 'auth/email-already-in-use') throw e;
    }
  }
  throw new Error('Could not create the login. Please try again.');
}

async function saveProfile(p: StaffProfile) {
  const { uid, ...rest } = p;
  await setDoc(doc(db, STAFF_COLLECTION, uid), rest);
}

export interface StaffInput {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: StaffRole;
  password: string;
}

/** Super Admin: create a new employee login. Throws if the Employee ID is already taken. */
export async function provisionStaff(input: StaffInput): Promise<StaffProfile> {
  const id = normalizeStaffId(input.id);
  if (!/^[A-Z0-9][A-Z0-9._-]{2,30}$/.test(id)) {
    throw new Error('Employee ID must be 3-31 characters: letters, numbers, dash (e.g. EMP-101).');
  }
  if (!input.name.trim()) throw new Error('Please enter the employee name.');
  assertPassword(input.password);

  const taken = await getDoc(doc(db, PORTAL_LOGINS_COLLECTION, loginDocId(id)));
  if (taken.exists()) throw new Error(`Employee ID ${id} already exists. Choose another ID.`);

  const { uid, authEmail, authVersion } = await createStaffAuthUser(id, 1, input.password);
  const profile: StaffProfile = {
    uid,
    id,
    name: input.name.trim(),
    email: input.email.trim(),
    phone: input.phone.trim(),
    role: input.role,
    authEmail,
    authVersion,
    status: 'Active',
    createdAt: todayLabel(),
  };
  await saveProfile(profile);
  await setDoc(doc(db, PORTAL_LOGINS_COLLECTION, loginDocId(id)), {
    role: 'staff',
    email: authEmail,
    uid,
    updatedAt: Date.now(),
  });
  return profile;
}

export async function setStaffStatus(profile: StaffProfile, status: StaffProfile['status']): Promise<void> {
  await saveProfile({ ...profile, status });
}

export async function updateStaffDetails(
  profile: StaffProfile,
  changes: Partial<Pick<StaffProfile, 'name' | 'email' | 'phone' | 'role'>>
): Promise<void> {
  await saveProfile({ ...profile, ...changes });
}

/** Super Admin: set a new password (rotates the login, see file header). Returns the updated profile. */
export async function setStaffPassword(profile: StaffProfile, newPassword: string): Promise<StaffProfile> {
  assertPassword(newPassword);
  const { uid, authEmail, authVersion } = await createStaffAuthUser(profile.id, (profile.authVersion || 1) + 1, newPassword);
  const next: StaffProfile = { ...profile, uid, authEmail, authVersion };
  await saveProfile(next);
  await setDoc(doc(db, PORTAL_LOGINS_COLLECTION, loginDocId(profile.id)), {
    role: 'staff',
    email: authEmail,
    uid,
    updatedAt: Date.now(),
  });
  if (profile.uid !== uid) await deleteDoc(doc(db, STAFF_COLLECTION, profile.uid)).catch(() => {});
  return next;
}

/** Super Admin: delete the employee (profile + Employee ID lookup). The Auth user can be removed in Firebase Console. */
export async function removeStaff(profile: StaffProfile): Promise<void> {
  await deleteDoc(doc(db, PORTAL_LOGINS_COLLECTION, loginDocId(profile.id))).catch(() => {});
  await deleteDoc(doc(db, STAFF_COLLECTION, profile.uid));
}

// ------------------------------------------------------------------ staff sign in

/** Sign in with an Employee ID (or the internal staff e-mail) + password. Only ACTIVE staff get in. */
export async function staffSignIn(identifier: string, password: string): Promise<{ user: FbUser; profile: StaffProfile }> {
  const raw = (identifier || '').trim();
  const invalid = () => Object.assign(new Error('Invalid'), { code: 'auth/invalid-credential' });
  if (!raw || !password) throw invalid();

  let email: string;
  if (raw.includes('@')) {
    email = raw.toLowerCase();
    if (!email.endsWith('@' + STAFF_EMAIL_DOMAIN)) {
      throw new Error('Staff sign in with their Employee ID (for example EMP-101), not with an email address.');
    }
  } else {
    const snap = await getDoc(doc(db, PORTAL_LOGINS_COLLECTION, loginDocId(raw)));
    const found = snap.exists() ? (snap.data() as any).email : '';
    // Same message as a wrong password, so the page does not reveal which IDs exist.
    if (!found) throw invalid();
    email = found;
  }

  const cred = await signInWithEmailAndPassword(auth, email, password);
  let profile: StaffProfile | null = null;
  try {
    profile = await loadStaffProfile(cred.user.uid);
  } catch {
    profile = null;
  }
  if (!profile) {
    await signOut(auth);
    throw invalid();
  }
  if (profile.status === 'Suspended') {
    await signOut(auth);
    throw new Error('This staff account is suspended. Contact the Super Admin.');
  }
  return { user: cred.user, profile };
}
