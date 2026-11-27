/**
 * Per-restaurant commission % (Foodio's cut of the food sales).
 *
 * Stored in Firestore `commissionRates/{restaurantId}` = { rate, updatedAt }.
 *  - ONLY the admin can write it (see firestore.rules) - a restaurant cannot change its own rate,
 *    and customers cannot read it.
 *  - The admin and that restaurant's own partner account can read it.
 */
import { collection, doc, onSnapshot, setDoc, Unsubscribe } from 'firebase/firestore';
import { db } from './firebase';

export const COMMISSION_RATES_COLLECTION = 'commissionRates';

export const isValidRate = (r: any): r is number => typeof r === 'number' && Number.isFinite(r) && r >= 0 && r < 100;

/** Admin: set a restaurant's commission %. */
export async function saveCommissionRate(restaurantId: string, rate: number): Promise<void> {
  if (!restaurantId || !isValidRate(rate)) throw new Error('Commission must be a number from 0 to 99.');
  await setDoc(doc(db, COMMISSION_RATES_COLLECTION, restaurantId), { rate, updatedAt: Date.now() });
}

/** Admin: every restaurant's rate (restaurantId -> %). */
export function subscribeAllCommissionRates(onData: (rates: Record<string, number>) => void): Unsubscribe {
  try {
    return onSnapshot(
      collection(db, COMMISSION_RATES_COLLECTION),
      snap => {
        const map: Record<string, number> = {};
        snap.docs.forEach(d => {
          const r = (d.data() as any).rate;
          if (isValidRate(r)) map[d.id] = r;
        });
        onData(map);
      },
      err => console.warn('Commission rates listener error (admin sign-in needed):', err)
    );
  } catch (e) {
    console.warn('Could not start commission rates listener:', e);
    return () => {};
  }
}

/** Partner portal: this restaurant's own rate (null until it is set / loaded). */
export function subscribeCommissionRate(restaurantId: string, onData: (rate: number | null) => void): Unsubscribe {
  try {
    return onSnapshot(
      doc(db, COMMISSION_RATES_COLLECTION, restaurantId),
      snap => {
        const r = snap.exists() ? (snap.data() as any).rate : null;
        onData(isValidRate(r) ? r : null);
      },
      err => console.warn('Commission rate listener error:', err)
    );
  } catch (e) {
    console.warn('Could not start commission rate listener:', e);
    return () => {};
  }
}
