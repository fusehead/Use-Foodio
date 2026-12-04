/**
 * Admin side of the order price check.
 * push-worker/order-guard.js re-checks every new order against the real menu / fee / promo and writes
 * `priceCheck: "ok" | "mismatch"` (+ `priceCheckNote`) on the order. Admin / staff see the mismatches here.
 */
import { collection, doc, onSnapshot, query, updateDoc, where, Unsubscribe } from 'firebase/firestore';
import { db, ORDERS_COLLECTION } from './firebase';

export interface PriceMismatch {
  orderId: string;
  restaurantName: string;
  area: string;
  total: number;
  note: string;
  paymentMethod: string;
}

/** Live list of orders the guard flagged and that are still running (cancelled / delivered ones are left out). */
export function subscribePriceMismatches(onData: (list: PriceMismatch[]) => void): Unsubscribe {
  try {
    return onSnapshot(
      query(collection(db, ORDERS_COLLECTION), where('priceCheck', '==', 'mismatch')),
      snap => {
        const list: PriceMismatch[] = [];
        snap.forEach(d => {
          const o: any = d.data();
          const done = o.status === 'CANCELLED' || o.status === 'DELIVERED' || o.restaurantStatus === 'cancelled' || o.restaurantStatus === 'completed';
          if (done) return;
          list.push({
            orderId: d.id,
            restaurantName: o.restaurantName || '',
            area: o.area || '',
            total: Number(o.total) || 0,
            note: String(o.priceCheckNote || ''),
            paymentMethod: String(o.paymentMethod || ''),
          });
        });
        onData(list);
      },
      err => console.warn('Price check listener error (admin sign-in needed):', err)
    );
  } catch (e) {
    console.warn('Could not start the price check listener:', e);
    return () => {};
  }
}

/** Admin looked at it (e.g. phoned the customer / restaurant): stop showing it. */
export async function markPriceCheckReviewed(orderId: string): Promise<void> {
  await updateDoc(doc(db, ORDERS_COLLECTION, orderId), { priceCheck: 'reviewed', priceCheckReviewedAt: Date.now() });
}
