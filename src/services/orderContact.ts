/**
 * The customer's phone number lives in a PRIVATE document, not on the order:
 *
 *   orders/{orderId}/private/contact  ->  { phone, customerId, createdAt }
 *
 * The order document itself can be read by the restaurant's account, so it must not hold the number.
 * The private document can be read only by: the customer who placed the order, the rider who TOOK the order,
 * and admin / staff (see firestore.rules). The restaurant talks to the customer through the in-app chat.
 */
import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from './firebase';

/** Reads the customer's phone for one order. Returns '' when you are not allowed to see it (or it does not exist). */
export async function fetchOrderPhone(orderId: string): Promise<string> {
  if (!orderId) return '';
  try {
    const snap = await getDoc(doc(db, 'orders', orderId, 'private', 'contact'));
    return snap.exists() ? String((snap.data() as any).phone || '') : '';
  } catch {
    return '';
  }
}

/**
 * React hook: the phone of one order. Uses `existing` (an old order that still has the number on it) straight away,
 * otherwise loads the private document once. Always call it at the top of the component (before any early return).
 */
export function useOrderPhone(orderId?: string, existing?: string): string {
  const [phone, setPhone] = useState('');
  useEffect(() => {
    let alive = true;
    setPhone('');
    if (!orderId || existing) return;
    fetchOrderPhone(orderId).then(p => {
      if (alive) setPhone(p);
    });
    return () => {
      alive = false;
    };
  }, [orderId, existing]);
  return existing || phone;
}
