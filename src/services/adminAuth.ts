/**
 * Admin authentication (Firebase Authentication).
 *
 * The admin password is NEVER stored in this code. The single admin account is created
 * once in Firebase Console -> Authentication -> Users. Firestore security rules
 * (firestore.rules) only allow writes to settings/branding etc. for this exact email,
 * so even someone who edits the browser state cannot change protected data.
 */
import { signInWithEmailAndPassword, signOut, updatePassword, User } from 'firebase/auth';
import { auth } from './firebase';
import { staffSignIn, staffErrorMessage } from './staffAuth';

export const ADMIN_EMAIL = 'ahnaf.mahir@usefoodio.com';

export function isAdminUser(user: User | null | undefined): boolean {
  return !!user && (user.email || '').trim().toLowerCase() === ADMIN_EMAIL;
}

export async function adminSignIn(identifier: string, password: string): Promise<User> {
  const id = identifier.trim().toLowerCase();
  // Anything that is not the Super Admin (admin / admin e-mail) is treated as a staff Employee ID.
  if (id !== 'admin' && id !== ADMIN_EMAIL) {
    const { user } = await staffSignIn(identifier, password);
    return user;
  }
  const cred = await signInWithEmailAndPassword(auth, ADMIN_EMAIL, password);
  if (!isAdminUser(cred.user)) {
    await signOut(auth);
    throw Object.assign(new Error('Invalid credentials.'), { code: 'auth/invalid-credential' });
  }
  return cred.user;
}

export async function adminSignOut(): Promise<void> {
  await signOut(auth);
}

export async function adminChangePassword(newPassword: string): Promise<void> {
  const user = auth.currentUser;
  if (!isAdminUser(user)) throw new Error('Not signed in as admin.');
  await updatePassword(user!, newPassword);
}

export function adminAuthErrorMessage(e: any): string {
  switch (e?.code) {
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'auth/network-request-failed':
      return 'Network problem. Check your internet connection.';
    case 'auth/requires-recent-login':
      return 'For security, please sign out, sign in again, then retry.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 8 characters.';
    case 'permission-denied':
      return staffErrorMessage(e);
    default:
      return 'Invalid credentials.';
  }
}
