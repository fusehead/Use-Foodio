/**
 * Partner (restaurant) & Rider portal accounts — Firebase Authentication + Firestore.
 *
 * Why this replaces the old browser-stored accounts (authStorage.ts):
 *  - Passwords are no longer kept in localStorage in plain text. Firebase Authentication stores
 *    them hashed; nobody (not even the admin) can read them back.
 *  - Accounts live in the cloud, so they work from any phone / browser / device.
 *  - Firestore security rules can now tell WHO is writing (partner of restaurant X, a rider, admin).
 *
 * How it works
 *  - Each account gets a Firebase Auth user with an internal login e-mail such as
 *    `m-<restaurantId>-v1@partner.usefoodio.com` (partners) or `r-<riderId>-v1@rider.usefoodio.com`.
 *    These addresses are only identifiers; owners never type them.
 *  - Owners sign in with their Restaurant/Rider ID, phone number or login ID. We look that up in
 *    `portalLogins/{role}_{key}` (one document lookup, no listing) to find the internal e-mail.
 *  - The profile (restaurant, status Active/Suspended, ...) is `merchants/{uid}` or `riders/{uid}`.
 *  - The admin creates accounts from the browser using a SECOND Firebase app instance, so creating a
 *    user does not sign the admin out.
 *  - Admin cannot change another user's password from the browser (that needs the Admin SDK), so
 *    "set new password" rotates the account: a fresh Auth user (`...-v2`) is created and the profile
 *    and login keys are moved to it. The old Auth user is left behind with no profile, so it is
 *    useless; it can be deleted any time in Firebase Console -> Authentication.
 */
import { unregisterPush } from './pushNotifications';
import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  onAuthStateChanged,
  User as FbUser,
} from 'firebase/auth';
import { collection, doc, getDoc, getDocs, onSnapshot, query, setDoc, deleteDoc, where } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { auth, db } from './firebase';
import { normalizePhone } from './customerAuth';
import { getMerchantAccounts, getRiderAccounts, clearLegacyPortalAccounts } from './authStorage';
import { RIDER_KYC_COLLECTION } from './riderKyc';

export type PortalRole = 'partner' | 'rider';

export const PARTNER_EMAIL_DOMAIN = 'partner.usefoodio.com';
export const RIDER_EMAIL_DOMAIN = 'rider.usefoodio.com';

export const MERCHANTS_COLLECTION = 'merchants';
export const RIDERS_COLLECTION = 'riders';
export const PORTAL_LOGINS_COLLECTION = 'portalLogins';

export const MIN_PORTAL_PASSWORD = 6; // Firebase Authentication minimum

export interface MerchantProfile {
  uid: string;
  id: string; // e.g. REST-101
  restaurantId: string;
  restaurantName: string;
  loginId: string;
  ownerName: string;
  phone: string;
  email: string; // contact e-mail (not used to sign in)
  /** true while the restaurant still uses the one-time password from the welcome / reset e-mail: they must set their own first. */
  mustChangePassword?: boolean;
  authEmail: string;
  authVersion: number;
  status: 'Active' | 'Suspended';
  createdAt: string;
}

export interface RiderProfile {
  uid: string;
  id: string; // e.g. RIDER-101
  riderId: string;
  name: string;
  phone: string;
  vehicleType: 'motorcycle' | 'bicycle' | 'scooter';
  vehicleNumber: string;
  area: string;
  avatar?: string; // the rider's own profile photo (data URL), uploaded from the rider portal
  // Details the rider gave on the application / edits in their own profile (shown to the admin too)
  email?: string;
  vehicleModel?: string;
  address?: string;
  emergencyName?: string;
  emergencyRelationship?: string;
  emergencyPhone?: string;
  /** true while the rider still uses the one-time password from the admin / welcome e-mail: they must set their own first. */
  mustChangePassword?: boolean;
  authEmail: string;
  authVersion: number;
  status: 'Active' | 'Suspended';
  createdAt: string;
}

export type PortalProfile = MerchantProfile | RiderProfile;

// ------------------------------------------------------------------ helpers

const collectionFor = (role: PortalRole) => (role === 'partner' ? MERCHANTS_COLLECTION : RIDERS_COLLECTION);
const domainFor = (role: PortalRole) => (role === 'partner' ? PARTNER_EMAIL_DOMAIN : RIDER_EMAIL_DOMAIN);

const todayLabel = () =>
  new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

/** Which portal does this Firebase user belong to (null = customer or admin)? */
export function portalRoleOfUser(user: FbUser | null | undefined): PortalRole | null {
  const email = (user?.email || '').toLowerCase();
  if (email.endsWith('@' + PARTNER_EMAIL_DOMAIN)) return 'partner';
  if (email.endsWith('@' + RIDER_EMAIL_DOMAIN)) return 'rider';
  return null;
}

/** Normalise whatever the owner typed (ID / phone) into a Firestore-safe lookup key. */
export function loginKey(raw: string): string {
  const v = (raw || '').trim().toLowerCase();
  if (!v) return '';
  if (/^[+0-9()\s-]+$/.test(v)) {
    const phone = normalizePhone(v);
    if (phone) return phone;
  }
  return v.replace(/\s+/g, '').replace(/[^a-z0-9._-]/g, '_').slice(0, 120);
}

function slug(v: string): string {
  return (v || 'x').toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'x';
}

function buildAuthEmail(role: PortalRole, baseId: string, version: number): string {
  return `${role === 'partner' ? 'm' : 'r'}-${slug(baseId)}-v${version}@${domainFor(role)}`;
}

/** The keys an owner may type to sign in. */
function keysFor(role: PortalRole, p: Pick<MerchantProfile, 'id' | 'loginId' | 'phone'> | Pick<RiderProfile, 'id' | 'phone'>): string[] {
  const keys = [loginKey(p.id), loginKey(p.phone)];
  if ('loginId' in p) keys.push(loginKey(p.loginId));
  return Array.from(new Set(keys.filter(Boolean))).map(k => `${role}_${k}`);
}

async function writeLoginKeys(role: PortalRole, profile: PortalProfile): Promise<void> {
  const keys = keysFor(role, profile as any);
  await Promise.all(
    keys.map(k =>
      setDoc(doc(db, PORTAL_LOGINS_COLLECTION, k), {
        role,
        email: profile.authEmail,
        uid: profile.uid,
        updatedAt: Date.now(),
      })
    )
  );
}

async function deleteLoginKeys(role: PortalRole, profile: PortalProfile): Promise<void> {
  const keys = keysFor(role, profile as any);
  await Promise.all(keys.map(k => deleteDoc(doc(db, PORTAL_LOGINS_COLLECTION, k)).catch(() => {})));
}

/** Create a Firebase Auth user WITHOUT touching the current (admin) session. */
export async function createAuthUser(email: string, password: string): Promise<string> {
  const app = getApps().find(a => a.name === 'provisioner') || initializeApp(firebaseConfig, 'provisioner');
  const secondary = getAuth(app);
  try {
    const cred = await createUserWithEmailAndPassword(secondary, email, password);
    return cred.user.uid;
  } finally {
    try {
      await signOut(secondary);
    } catch {
      // ignore
    }
  }
}

/** Create an Auth user; if the internal e-mail is taken (leftover from an earlier attempt) use the next version. */
async function createAuthUserWithVersion(
  role: PortalRole,
  baseId: string,
  startVersion: number,
  password: string
): Promise<{ uid: string; authEmail: string; authVersion: number }> {
  let version = startVersion;
  for (let i = 0; i < 6; i++, version++) {
    const authEmail = buildAuthEmail(role, baseId, version);
    try {
      const uid = await createAuthUser(authEmail, password);
      return { uid, authEmail, authVersion: version };
    } catch (e: any) {
      if (e?.code !== 'auth/email-already-in-use') throw e;
    }
  }
  throw new Error('Could not create the login. Please try again.');
}

function assertPassword(password: string) {
  if (!password || password.length < MIN_PORTAL_PASSWORD) {
    throw Object.assign(new Error(`Password must be at least ${MIN_PORTAL_PASSWORD} characters.`), {
      code: 'auth/weak-password',
    });
  }
}

export function portalErrorMessage(e: any): string {
  switch (e?.code) {
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
    case 'auth/invalid-email':
      return 'Incorrect ID or password.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'auth/network-request-failed':
      return 'Network problem. Check your internet connection and try again.';
    case 'auth/weak-password':
      return `Password must be at least ${MIN_PORTAL_PASSWORD} characters.`;
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled in Firebase (Authentication -> Sign-in method).';
    case 'auth/requires-recent-login':
      return 'For security, please sign out, sign in again, then retry.';
    case 'permission-denied':
      return 'Permission denied by Firestore rules. Publish the latest firestore.rules (see ADMIN_SETUP.md).';
  }
  if (e?.message && !String(e.message).startsWith('Firebase:')) return e.message;
  return 'Something went wrong. Please try again.';
}

// ------------------------------------------------------------------ profile lookups

export async function loadPortalProfile(role: PortalRole, uid: string): Promise<PortalProfile | null> {
  const snap = await getDoc(doc(db, collectionFor(role), uid));
  return snap.exists() ? ({ ...(snap.data() as any), uid } as PortalProfile) : null;
}

/** Admin: find the partner account of a restaurant (null = none yet). */
export async function getMerchantByRestaurantId(restaurantId: string): Promise<MerchantProfile | null> {
  const snap = await getDocs(query(collection(db, MERCHANTS_COLLECTION), where('restaurantId', '==', restaurantId)));
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { ...(d.data() as any), uid: d.id } as MerchantProfile;
}

/** Admin: find a rider account by rider id (e.g. RIDER-101). */
export async function getRiderByRiderId(riderId: string): Promise<RiderProfile | null> {
  const snap = await getDocs(query(collection(db, RIDERS_COLLECTION), where('riderId', '==', riderId)));
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { ...(d.data() as any), uid: d.id } as RiderProfile;
}

export async function listMerchants(): Promise<MerchantProfile[]> {
  const snap = await getDocs(collection(db, MERCHANTS_COLLECTION));
  return snap.docs.map(d => ({ ...(d.data() as any), uid: d.id } as MerchantProfile));
}

/** The profile fields a rider may edit themselves (must match firestore.rules). The phone / Rider ID stay admin-only. */
export interface RiderEditableDetails {
  name?: string;
  email?: string;
  vehicleModel?: string;
  vehicleNumber?: string;
  address?: string;
  emergencyName?: string;
  emergencyRelationship?: string;
  emergencyPhone?: string;
}

/** Rider app: save the rider's own profile edits to the cloud, so the admin panel shows them too. */
export async function saveOwnRiderDetails(uid: string, details: RiderEditableDetails): Promise<void> {
  const clean: Record<string, string> = {};
  (Object.keys(details) as (keyof RiderEditableDetails)[]).forEach(k => {
    const v = details[k];
    if (typeof v === 'string') clean[k] = v.trim().slice(0, 150);
  });
  if (Object.keys(clean).length === 0) return;
  await setDoc(doc(db, RIDERS_COLLECTION, uid), clean, { merge: true });
}

/** Rider app: publish live presence (online + last-seen time) on the rider's own profile. */
export async function setRiderPresence(uid: string, online: boolean): Promise<void> {
  await setDoc(doc(db, RIDERS_COLLECTION, uid), { online, lastSeen: Date.now() }, { merge: true });
}

/** Rider app: publish the rider's current position (used to find riders near a restaurant). */
export async function setRiderLocation(uid: string, lat: number, lng: number): Promise<void> {
  await setDoc(doc(db, RIDERS_COLLECTION, uid), { lat, lng, locAt: Date.now() }, { merge: true });
}

export type RiderAccountLive = RiderProfile & { online?: boolean; lastSeen?: number; lat?: number; lng?: number; locAt?: number };

/** Admin: live list of all rider accounts, including who is online right now. */
export function subscribeRiderAccounts(onData: (r: RiderAccountLive[]) => void): () => void {
  try {
    return onSnapshot(
      collection(db, RIDERS_COLLECTION),
      snap => onData(snap.docs.map(d => ({ ...(d.data() as any), uid: d.id } as RiderAccountLive))),
      err => console.warn('Riders listener error (admin sign-in needed):', err)
    );
  } catch (e) {
    console.warn('Could not start riders listener:', e);
    return () => {};
  }
}

export async function listRiderAccounts(): Promise<RiderProfile[]> {
  const snap = await getDocs(collection(db, RIDERS_COLLECTION));
  return snap.docs.map(d => ({ ...(d.data() as any), uid: d.id } as RiderProfile));
}

// ------------------------------------------------------------------ admin: create / update / rotate

type MerchantInput = Omit<MerchantProfile, 'uid' | 'authEmail' | 'authVersion' | 'createdAt'>;
type RiderInput = Omit<RiderProfile, 'uid' | 'authEmail' | 'authVersion' | 'createdAt'>;

/**
 * Admin: create the partner login for a restaurant, or update its profile if it already has one.
 * The password is only used when a NEW login is created (use setPortalPassword to change it later).
 */
export async function provisionMerchant(input: MerchantInput & { password: string }): Promise<{ profile: MerchantProfile; created: boolean }> {
  const { password, ...data } = input;
  const existing = await getMerchantByRestaurantId(data.restaurantId);
  if (existing) {
    const merged: MerchantProfile = { ...existing, ...data, uid: existing.uid, authEmail: existing.authEmail, authVersion: existing.authVersion, createdAt: existing.createdAt };
    const { uid, ...toSave } = merged;
    await setDoc(doc(db, MERCHANTS_COLLECTION, uid), toSave);
    await writeLoginKeys('partner', merged);
    return { profile: merged, created: false };
  }
  assertPassword(password);
  const { uid, authEmail, authVersion } = await createAuthUserWithVersion('partner', data.restaurantId, 1, password);
  // The password the admin / e-mail gives out is ONE-TIME: the restaurant must choose its own at the first sign-in.
  const profile: MerchantProfile = { ...data, uid, authEmail, authVersion, mustChangePassword: true, createdAt: todayLabel() };
  const { uid: _u, ...toSave } = profile;
  await setDoc(doc(db, MERCHANTS_COLLECTION, uid), toSave);
  await writeLoginKeys('partner', profile);
  return { profile, created: true };
}

export async function provisionRider(input: RiderInput & { password: string }): Promise<{ profile: RiderProfile; created: boolean }> {
  const { password, ...data } = input;
  const existing = await getRiderByRiderId(data.riderId);
  if (existing) {
    const merged: RiderProfile = { ...existing, ...data, uid: existing.uid, authEmail: existing.authEmail, authVersion: existing.authVersion, createdAt: existing.createdAt };
    const { uid, ...toSave } = merged;
    await setDoc(doc(db, RIDERS_COLLECTION, uid), toSave);
    await writeLoginKeys('rider', merged);
    return { profile: merged, created: false };
  }
  assertPassword(password);
  const { uid, authEmail, authVersion } = await createAuthUserWithVersion('rider', data.riderId, 1, password);
  // The password the admin / e-mail gives out is ONE-TIME: the rider must choose their own at the first sign-in.
  const profile: RiderProfile = { ...data, uid, authEmail, authVersion, mustChangePassword: true, createdAt: todayLabel() };
  const { uid: _u, ...toSave } = profile;
  await setDoc(doc(db, RIDERS_COLLECTION, uid), toSave);
  await writeLoginKeys('rider', profile);
  return { profile, created: true };
}

/**
 * Admin: set a new password for an existing account (rotation — see file header).
 * Returns the updated profile.
 */
export async function setPortalPassword<T extends PortalProfile>(role: PortalRole, profile: T, newPassword: string): Promise<T> {
  assertPassword(newPassword);
  const baseId = role === 'partner' ? (profile as MerchantProfile).restaurantId : (profile as RiderProfile).riderId;
  const { uid, authEmail, authVersion } = await createAuthUserWithVersion(role, baseId, (profile.authVersion || 1) + 1, newPassword);
  const next = { ...profile, uid, authEmail, authVersion } as T;
  // An admin-set password is a one-time password too: the rider / restaurant chooses their own at the next sign-in.
  (next as any).mustChangePassword = true;
  const { uid: _u, ...toSave } = next as any;
  await setDoc(doc(db, collectionFor(role), uid), toSave);
  await writeLoginKeys(role, next);
  if (profile.uid !== uid) {
    // Keep the rider's uploaded documents (and their verified status) with the new account.
    if (role === 'rider') {
      try {
        const oldKyc = await getDoc(doc(db, RIDER_KYC_COLLECTION, profile.uid));
        if (oldKyc.exists()) {
          await setDoc(doc(db, RIDER_KYC_COLLECTION, uid), oldKyc.data());
          await deleteDoc(doc(db, RIDER_KYC_COLLECTION, profile.uid)).catch(() => {});
        }
      } catch (e) {
        console.warn('Could not move the rider documents to the new login:', e);
      }
    }
    await deleteDoc(doc(db, collectionFor(role), profile.uid)).catch(() => {});
  }
  return next;
}

/** Admin: suspend / re-activate a login. */
export async function setPortalStatus(role: PortalRole, profile: PortalProfile, status: 'Active' | 'Suspended'): Promise<void> {
  const { uid, ...rest } = profile as any;
  await setDoc(doc(db, collectionFor(role), profile.uid), { ...rest, status });
}

/** Admin: delete a login (profile + lookup keys). The Auth user itself can be removed in Firebase Console. */
export async function removePortalAccount(role: PortalRole, profile: PortalProfile): Promise<void> {
  await deleteLoginKeys(role, profile);
  await deleteDoc(doc(db, collectionFor(role), profile.uid));
}

// ------------------------------------------------------------------ portal sign in / out

export async function portalSignIn(role: PortalRole, identifier: string, password: string): Promise<PortalProfile> {
  const id = (identifier || '').trim();
  if (!id || !password) throw Object.assign(new Error('Invalid'), { code: 'auth/invalid-credential' });

  let email: string;
  if (id.includes('@')) {
    email = id.toLowerCase();
    if (!email.endsWith('@' + domainFor(role))) {
      throw Object.assign(new Error('Invalid'), { code: 'auth/invalid-credential' });
    }
  } else {
    const snap = await getDoc(doc(db, PORTAL_LOGINS_COLLECTION, `${role}_${loginKey(id)}`));
    const found = snap.exists() ? (snap.data() as any).email : '';
    // Same message as a wrong password, so the page does not reveal which IDs exist.
    if (!found) throw Object.assign(new Error('Invalid'), { code: 'auth/invalid-credential' });
    email = found;
  }

  const cred = await signInWithEmailAndPassword(auth, email, password);
  let profile: PortalProfile | null = null;
  try {
    profile = await loadPortalProfile(role, cred.user.uid);
  } catch {
    profile = null;
  }
  if (!profile) {
    await signOut(auth);
    throw Object.assign(new Error('Invalid'), { code: 'auth/invalid-credential' });
  }
  if (profile.status === 'Suspended') {
    await signOut(auth);
    throw new Error(
      role === 'partner'
        ? 'Restaurant portal access has been temporarily suspended by Admin.'
        : 'Rider account is suspended. Contact Operations Team.'
    );
  }
  return profile;
}

/** Sign out only if the signed-in Firebase user belongs to this portal (never kicks out an admin/customer). */
export async function portalSignOut(role: PortalRole): Promise<void> {
  if (portalRoleOfUser(auth.currentUser) === role) {
    await unregisterPush().catch(() => {}); // while still signed in (Firestore rules)
    await signOut(auth);
  }
}

/** Errors that only mean "could not reach the server right now" (bad / no network) - NOT "this account is not allowed". */
function isTransientError(e: any): boolean {
  const code = String(e?.code || '');
  const msg = String(e?.message || '').toLowerCase();
  return (
    code === 'unavailable' ||
    code === 'deadline-exceeded' ||
    code === 'resource-exhausted' ||
    code === 'cancelled' ||
    code === 'aborted' ||
    code === 'failed-precondition' ||
    code === 'auth/network-request-failed' ||
    msg.includes('offline') ||
    msg.includes('network') ||
    msg.includes('timeout')
  );
}

/**
 * Calls back with the signed-in portal profile (or null) now and whenever the session changes.
 * IMPORTANT: a slow / missing internet connection when the page loads must NOT sign the person out. If the profile
 * cannot be read because of the network, it is retried (and again when the phone comes back online) and the callback
 * is NOT called in the meantime, so the screen simply stays as it is. null is sent only when the account really is
 * not allowed in (no profile, suspended, signed out, or another kind of account).
 */
export function subscribePortalSession(role: PortalRole, cb: (profile: PortalProfile | null) => void): () => void {
  let cancelled = false;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let onlineHandler: (() => void) | null = null;

  const clearRetry = () => {
    if (retryTimer) clearTimeout(retryTimer);
    retryTimer = null;
    if (onlineHandler) window.removeEventListener('online', onlineHandler);
    onlineHandler = null;
  };

  const load = async (fbUser: FbUser, attempt: number) => {
    try {
      const profile = await loadPortalProfile(role, fbUser.uid);
      if (cancelled || auth.currentUser?.uid !== fbUser.uid) return;
      clearRetry();
      // Same rule as signing in: only a Suspended account is kept out. (Requiring exactly 'Active' here signed riders out on
      // every refresh when their profile had no / a different status value, although the login itself had let them in.)
      if (!profile || profile.status === 'Suspended') console.warn('[Foodio] Session closed:', !profile ? 'no ' + role + ' profile found' : 'account suspended');
      cb(profile && profile.status !== 'Suspended' ? profile : null);
    } catch (e) {
      if (cancelled || auth.currentUser?.uid !== fbUser.uid) return;
      if (!isTransientError(e) && attempt >= 2) {
        // A real refusal (e.g. permission-denied) that repeats: sign the screen out.
        console.warn('[Foodio] Session closed: profile could not be read:', (e as any)?.code || e);
        clearRetry();
        cb(null);
        return;
      }
      // Network trouble (or a first odd failure): keep the session, try again soon and when the phone is back online.
      const delay = Math.min(30000, 1500 * Math.pow(2, Math.min(attempt, 4)));
      if (retryTimer) clearTimeout(retryTimer);
      retryTimer = setTimeout(() => load(fbUser, attempt + 1), delay);
      if (!onlineHandler && typeof window !== 'undefined') {
        onlineHandler = () => load(fbUser, 0);
        window.addEventListener('online', onlineHandler);
      }
    }
  };

  const unsubAuth = onAuthStateChanged(auth, fbUser => {
    clearRetry();
    if (!fbUser || portalRoleOfUser(fbUser) !== role) {
      cb(null);
      return;
    }
    load(fbUser, 0);
  });

  return () => {
    cancelled = true;
    clearRetry();
    unsubAuth();
  };
}

/** A rider / restaurant finished choosing their own password: the "must change" flag is switched off (allowed by firestore.rules). */
async function clearMustChangePassword(role: PortalRole, uid: string): Promise<void> {
  await setDoc(doc(db, collectionFor(role), uid), { mustChangePassword: false }, { merge: true });
}

/** Partner / rider changes their OWN password (asks for the current one). */
export async function changeOwnPortalPassword(currentPassword: string, newPassword: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !portalRoleOfUser(user) || !user.email) throw new Error('Not signed in.');
  assertPassword(newPassword);
  if (newPassword === currentPassword) {
    throw new Error('The new password must be different from the current one.');
  }
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, currentPassword));
  await updatePassword(user, newPassword);
  await clearMustChangePassword(portalRoleOfUser(user) as PortalRole, user.uid).catch(() => {});
}

/**
 * Rider / restaurant, right after signing in with the one-time password: choose the real password.
 * The one-time password is not asked again (they have just typed it to sign in). If Firebase still wants a fresh
 * sign-in (page was reloaded a while ago) the caller passes the one-time password as `currentPassword`.
 */
export async function setFirstPortalPassword(role: PortalRole, newPassword: string, currentPassword?: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || portalRoleOfUser(user) !== role || !user.email) throw new Error('Not signed in.');
  assertPassword(newPassword);
  if (currentPassword && newPassword === currentPassword) {
    throw new Error('Your new password must be different from the one-time password.');
  }
  if (currentPassword) await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, currentPassword));
  await updatePassword(user, newPassword);
  await clearMustChangePassword(role, user.uid);
}

export const setFirstRiderPassword = (newPassword: string, currentPassword?: string) =>
  setFirstPortalPassword('rider', newPassword, currentPassword);

// ------------------------------------------------------------------ one-time migration of old browser accounts

/**
 * Admin only. Moves portal accounts that were saved in THIS browser's localStorage (old system) into
 * Firebase. Uses each account's old password as its starting password (needs >= 6 chars; shorter ones
 * are skipped and reported). Once every account migrated, the plain-text passwords are erased from the browser.
 */
export async function migrateLegacyPortalAccounts(): Promise<{ migrated: number; skipped: string[] }> {
  const merchants = getMerchantAccounts();
  const riders = getRiderAccounts();
  const skipped: string[] = [];
  let migrated = 0;

  for (const m of merchants) {
    try {
      const { created } = await provisionMerchant({
        id: m.id,
        restaurantId: m.restaurantId,
        restaurantName: m.restaurantName,
        loginId: m.loginId,
        ownerName: m.ownerName,
        phone: m.phone,
        email: m.email,
        status: m.status,
        password: m.password,
      });
      if (created) migrated++;
    } catch (e: any) {
      skipped.push(`${m.restaurantName}: ${portalErrorMessage(e)}`);
    }
  }
  for (const r of riders) {
    try {
      const { created } = await provisionRider({
        id: r.id,
        riderId: r.riderId,
        name: r.name,
        phone: r.phone,
        vehicleType: r.vehicleType,
        vehicleNumber: r.vehicleNumber,
        area: r.area,
        status: r.status,
        password: r.password,
      });
      if (created) migrated++;
    } catch (e: any) {
      skipped.push(`${r.name}: ${portalErrorMessage(e)}`);
    }
  }

  if (skipped.length === 0) clearLegacyPortalAccounts();
  return { migrated, skipped };
}
