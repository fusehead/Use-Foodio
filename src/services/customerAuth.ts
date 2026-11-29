/**
 * Customer authentication (Firebase Authentication + Firestore profile).
 * - Email + password sign up / sign in (no OTP for now)
 * - Phone + password sign in: phone is mapped to the account's email via `phones/{phone}`
 * - Google sign up / sign in
 * - Password reset by email
 * OTP can be added later without changing the pages.
 */
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signOut,
  updateProfile as updateFbProfile,
  User as FbUser,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import type { User } from '../types';
import { hasRealAvatar } from '../components/common/Avatar';

// (old stock photo, no longer given to anyone)
const DEFAULT_AVATAR =
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80';

const defaultPreferences = {
  orderUpdates: true,
  offersPromotions: true,
  restaurantRecommendations: true,
  riderUpdates: true,
  language: 'English' as const,
  currency: 'BDT (৳)' as const,
};

/** 01712345678 / +8801712345678 / 880 1712-345678  ->  01712345678 */
export function normalizePhone(input: string): string {
  let d = (input || '').replace(/[^0-9]/g, '');
  if (d.startsWith('880')) d = '0' + d.slice(3);
  if (d.length === 10 && d.startsWith('1')) d = '0' + d;
  return d;
}

export function isValidBdPhone(input: string): boolean {
  return /^01[3-9][0-9]{8}$/.test(normalizePhone(input));
}

export function friendlyAuthError(e: any): string {
  const code: string = e?.code || '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please log in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 6 characters.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
      return 'Incorrect email/phone or password.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'auth/network-request-failed':
      return 'Network problem. Check your internet connection and try again.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in was cancelled.';
    case 'auth/unauthorized-domain':
      return 'This website domain is not authorised in Firebase yet (Authentication → Settings → Authorized domains).';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled in Firebase yet.';
    case 'auth/api-key-not-valid':
    case 'auth/invalid-api-key':
      return 'Firebase is not configured yet (invalid API key).';
  }
  return e?.message && !String(e.message).startsWith('Firebase:') ? e.message : 'Something went wrong. Please try again.';
}

async function resolveEmail(identifier: string): Promise<string> {
  const id = identifier.trim();
  if (id.includes('@')) return id.toLowerCase();

  const phone = normalizePhone(id);
  if (!isValidBdPhone(phone)) throw new Error('Enter a valid email or a Bangladeshi phone number (01XXXXXXXXX).');

  const snap = await getDoc(doc(db, 'phones', phone));
  if (!snap.exists()) throw new Error('Incorrect email/phone or password.');
  const email = (snap.data() as any).email;
  if (!email) throw new Error('Incorrect email/phone or password.');
  return email;
}

/** Build our User object from the Firebase user + Firestore profile (creating the profile if missing). */
export async function loadOrCreateProfile(fb: FbUser, extras: Partial<User> = {}): Promise<User> {
  const isGoogle = fb.providerData.some(p => p.providerId === 'google.com');
  const ref = doc(db, 'users', fb.uid);
  let data: any = null;
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) data = snap.data();
  } catch (e) {
    console.warn('Could not read profile:', e);
  }

  const base: User = {
    id: fb.uid,
    name: data?.name || extras.name || fb.displayName || (fb.email ? fb.email.split('@')[0] : 'Customer'),
    email: data?.email || extras.email || fb.email || '',
    phone: data?.phone || extras.phone || '',
    avatar: hasRealAvatar(data?.avatar) ? data.avatar : fb.photoURL || '',
    preferences: data?.preferences || defaultPreferences,
  };

  // Admin can suspend an account from Admin -> Customers
  if (data?.status === 'Suspended') {
    await signOut(auth).catch(() => {});
    throw new Error('This account has been suspended. Please contact Foodio support.');
  }

  try {
    if (!data) {
      // first time we see this customer (Google sign-up, or profile write failed earlier): create the record
      await setDoc(
        ref,
        { ...base, signupMethod: isGoogle ? 'google' : 'email', status: 'Active', createdAt: Date.now(), lastLoginAt: Date.now() },
        { merge: true }
      );
    } else {
      await setDoc(ref, { lastLoginAt: Date.now() }, { merge: true });
    }
  } catch (e) {
    console.warn('Could not save profile:', e);
  }
  return base;
}

export async function saveProfile(uid: string, patch: Partial<User>): Promise<void> {
  const clean: Record<string, any> = {};
  Object.entries(patch).forEach(([k, v]) => {
    if (v !== undefined && k !== 'id') clean[k] = v;
  });
  await setDoc(doc(db, 'users', uid), clean, { merge: true });
}

export async function signUpWithEmail(name: string, email: string, phone: string, password: string): Promise<User> {
  const cleanPhone = normalizePhone(phone);
  if (!isValidBdPhone(cleanPhone)) throw new Error('Enter a valid Bangladeshi phone number (01XXXXXXXXX).');

  // Phone must be unique (it is also a login id)
  const existing = await getDoc(doc(db, 'phones', cleanPhone));
  if (existing.exists()) throw new Error('This phone number is already registered. Please log in instead.');

  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const fullName = name.trim();
  try {
    await updateFbProfile(cred.user, { displayName: fullName });
  } catch {
    // non-fatal
  }

  const user: User = {
    id: cred.user.uid,
    name: fullName,
    email: email.trim().toLowerCase(),
    phone: cleanPhone,
    avatar: '',
    preferences: defaultPreferences,
  };
  try {
    await setDoc(
      doc(db, 'users', user.id),
      { ...user, signupMethod: 'email', status: 'Active', createdAt: Date.now(), lastLoginAt: Date.now() },
      { merge: true }
    );
    await setDoc(doc(db, 'phones', cleanPhone), { uid: user.id, email: user.email });
  } catch (e) {
    console.warn('Could not save profile/phone index:', e);
  }
  return user;
}

export async function signInWithIdentifier(identifier: string, password: string): Promise<User> {
  const email = await resolveEmail(identifier);
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return loadOrCreateProfile(cred.user);
}

export async function signInWithGoogle(): Promise<User | null> {
  // Google popup/redirect does not work inside the Android WebView (APK).
  if ((window as any).Capacitor?.isNativePlatform?.()) {
    throw new Error('Google sign-in is only available on the website. Please use email/phone + password in the app.');
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    const cred = await signInWithPopup(auth, provider);
    return loadOrCreateProfile(cred.user);
  } catch (e: any) {
    if (e?.code === 'auth/popup-blocked') {
      await signInWithRedirect(auth, provider); // page reloads; onAuthStateChanged picks the user up
      return null;
    }
    throw e;
  }
}

export async function sendResetEmail(identifier: string): Promise<string> {
  const email = await resolveEmail(identifier);
  await sendPasswordResetEmail(auth, email);
  return email;
}

export async function signOutCustomer(): Promise<void> {
  await signOut(auth);
}
