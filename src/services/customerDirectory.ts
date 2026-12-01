/**
 * Admin: live list of registered customers = Firestore `users/{uid}` (written when a customer signs up).
 * Only the admin account may list this collection (see firestore.rules); other visitors just get an empty list.
 */
import { collection, doc, onSnapshot, setDoc, Unsubscribe } from 'firebase/firestore';
import { db } from './firebase';

export const USERS_COLLECTION = 'users';

export interface CustomerRecord {
  id: string; // Firebase uid
  name: string;
  email: string;
  phone: string;
  signupMethod?: 'email' | 'google';
  status?: 'Active' | 'Inactive' | 'Suspended';
  createdAt?: number;
  lastLoginAt?: number;
  area?: string;
  address?: string;
  savedAddressesCount?: number;
  addresses?: { label: string; name: string; phone: string; area: string; address: string; isDefault?: boolean; lat?: number; lng?: number }[];
}

export function subscribeCustomers(onData: (c: CustomerRecord[]) => void): Unsubscribe {
  try {
    return onSnapshot(
      collection(db, USERS_COLLECTION),
      snap => onData(snap.docs.map(d => ({ ...(d.data() as any), id: d.id } as CustomerRecord))),
      err => console.warn('Customers listener error (admin sign-in needed):', err)
    );
  } catch (e) {
    console.warn('Could not start customers listener:', e);
    return () => {};
  }
}

/** Admin: suspend / re-activate a customer account. */
export async function setCustomerStatus(uid: string, status: 'Active' | 'Inactive' | 'Suspended'): Promise<void> {
  await setDoc(doc(db, USERS_COLLECTION, uid), { status }, { merge: true });
}
