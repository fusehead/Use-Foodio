/**
 * Promo codes.
 *  - Offers created in Admin -> Offers are published to Firestore `offers/{CODE}`; checkout reads them from there.
 *  - ONE USE PER CUSTOMER, for EVERY promo code: when an order is placed with a code we create
 *    `promoUsage/{uid}_{CODE}`. Firestore rules only allow CREATE on that path (never update/delete by the customer),
 *    so the same customer can never use the same code twice, even from another phone or by editing the page.
 *  - The three launch codes (WELCOME20, FREEDEL, FEAST100) keep working; an admin offer with the same code overrides them.
 */
import { collection, deleteDoc, doc, getDoc, onSnapshot, runTransaction, setDoc, Unsubscribe } from 'firebase/firestore';
import { db } from './firebase';
import { findDashReward } from './dashGame';

export const OFFERS_COLLECTION = 'offers';
export const PROMO_USAGE_COLLECTION = 'promoUsage';
/** promoStats/{CODE} = { count }: how many customers have claimed the code (enforces usageLimit). */
export const PROMO_STATS_COLLECTION = 'promoStats';

export type PromoType = 'Percentage' | 'Fixed Amount' | 'Free Delivery';

export interface PromoDef {
  code: string;
  title: string;
  discountType: PromoType;
  discountAmount: number; // % or ৳ (ignored for Free Delivery)
  minOrder: number;
  maxDiscount?: number;
  restaurantId?: string; // empty = platform-wide
  restaurantName?: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  status: 'Active' | 'Scheduled' | 'Paused' | 'Expired';
  usageLimit?: number; // 0 / empty = unlimited
  /** Show the code on the customers' Offers screen. Hidden codes (e.g. game rewards) still work when typed. */
  listed?: boolean;
}

/** Normalise what a person typed into the code we store / look up. */
export const promoKey = (raw: string) => (raw || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '');

export const BUILTIN_PROMOS: Record<string, PromoDef> = {
  WELCOME20: { code: 'WELCOME20', title: 'Welcome to Foodio', discountType: 'Percentage', discountAmount: 20, minOrder: 0, maxDiscount: 100, startDate: '2000-01-01', endDate: '2999-12-31', status: 'Active' },
  FREEDEL: { code: 'FREEDEL', title: 'Free delivery', discountType: 'Free Delivery', discountAmount: 0, minOrder: 0, startDate: '2000-01-01', endDate: '2999-12-31', status: 'Active' },
  STUDENT15: { code: 'STUDENT15', title: 'College & Student Bites', discountType: 'Percentage', discountAmount: 15, minOrder: 200, maxDiscount: 70, startDate: '2000-01-01', endDate: '2999-12-31', status: 'Active' },
  FEAST100: { code: 'FEAST100', title: 'Mega Feast', discountType: 'Fixed Amount', discountAmount: 100, minOrder: 500, startDate: '2000-01-01', endDate: '2999-12-31', status: 'Active' },
};

// ---------------------------------------------------------------- admin side

export async function publishOffer(p: PromoDef): Promise<void> {
  const code = promoKey(p.code);
  if (!code) throw new Error('Promo code is empty.');
  const clean: Record<string, any> = { ...p, code, updatedAt: Date.now() };
  Object.keys(clean).forEach(k => clean[k] === undefined && delete clean[k]);
  await setDoc(doc(db, OFFERS_COLLECTION, code), clean);
}

export async function unpublishOffer(code: string): Promise<void> {
  await deleteDoc(doc(db, OFFERS_COLLECTION, promoKey(code)));
}

/** Admin: live "how many customers used each code" (code -> count). */
export function subscribePromoUsageCounts(onData: (counts: Record<string, number>) => void): Unsubscribe {
  try {
    return onSnapshot(
      collection(db, PROMO_USAGE_COLLECTION),
      snap => {
        const counts: Record<string, number> = {};
        snap.docs.forEach(d => {
          const c = String((d.data() as any).code || '');
          if (c) counts[c] = (counts[c] || 0) + 1;
        });
        onData(counts);
      },
      err => console.warn('Promo usage listener error (admin sign-in needed):', err)
    );
  } catch (e) {
    console.warn('Could not start promo usage listener:', e);
    return () => {};
  }
}

// ------------------------------------------------------------- customer side

export async function findPromo(rawCode: string): Promise<PromoDef | null> {
  const code = promoKey(rawCode);
  if (!code) return null;
  try {
    const snap = await getDoc(doc(db, OFFERS_COLLECTION, code));
    if (snap.exists()) return snap.data() as PromoDef;
  } catch (e) {
    console.warn('Could not read promo from the cloud:', e);
  }
  // Personal codes won in the weekly Dash game (DASH-XXXXXX): only the winner can find them.
  const dash = await findDashReward(code);
  if (dash) return dash;
  return BUILTIN_PROMOS[code] || null;
}

export async function hasUsedPromo(uid: string, code: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, PROMO_USAGE_COLLECTION, `${uid}_${promoKey(code)}`));
    if (!snap.exists()) return false;
    // A claim whose order was never saved (app closed / network lost mid-order) is an orphan: the rules let the
    // customer release it ONLY when no order with that id exists. If that works, the code was never really used.
    try {
      await releaseTx(uid, promoKey(code));
      return false;
    } catch {
      return true; // release refused -> the order exists -> the code really was used
    }
  } catch (e) {
    console.warn('Could not check promo usage:', e);
    return false; // the claim at order time is the real guard
  }
}

/** True when a code with a usage limit has been claimed by that many customers already. */
export async function isPromoExhausted(p: PromoDef): Promise<boolean> {
  const limit = Number(p.usageLimit) || 0;
  if (limit <= 0) return false;
  try {
    const snap = await getDoc(doc(db, PROMO_STATS_COLLECTION, promoKey(p.code)));
    return snap.exists() && (Number((snap.data() as any).count) || 0) >= limit;
  } catch {
    return false; // the database check at order time is the real guard
  }
}

const usedKey = (uid: string) => `foodio_used_promos_${uid}`;
const readLocalUsed = (uid: string): string[] => {
  try {
    return JSON.parse(localStorage.getItem(usedKey(uid)) || '[]');
  } catch {
    return [];
  }
};
const rememberUsed = (uid: string, code: string) => {
  try {
    localStorage.setItem(usedKey(uid), JSON.stringify(Array.from(new Set([...readLocalUsed(uid), code]))));
  } catch {
    // storage unavailable
  }
};

const forgetUsed = (uid: string, code: string) => {
  try {
    localStorage.setItem(usedKey(uid), JSON.stringify(readLocalUsed(uid).filter(c => c !== code)));
  } catch {
    // storage unavailable
  }
};

/** Delete the claim and count it back (one transaction). Throws if the rules refuse (= the order exists). */
async function releaseTx(uid: string, code: string): Promise<void> {
  const usageRef = doc(db, PROMO_USAGE_COLLECTION, `${uid}_${code}`);
  const statsRef = doc(db, PROMO_STATS_COLLECTION, code);
  await runTransaction(db, async tx => {
    const usage = await tx.get(usageRef);
    if (!usage.exists()) return;
    const stats = await tx.get(statsRef);
    tx.delete(usageRef);
    const count = stats.exists() ? Number((stats.data() as any).count) || 0 : 0;
    if (count > 0) tx.set(statsRef, { count: count - 1, updatedAt: Date.now() });
  });
  forgetUsed(uid, code);
}

/**
 * Give the code back when the order could NOT be placed. Only works while no order with that id exists
 * (enforced by the Firestore rules), so it can never be used to re-use a code of a real order.
 */
export async function releasePromo(uid: string, rawCode: string): Promise<void> {
  const code = promoKey(rawCode);
  try {
    await releaseTx(uid, code);
  } catch (e) {
    console.warn('Could not release the coupon:', e);
  }
  forgetUsed(uid, code);
}

/** Which of these codes has this customer already used? (Firestore is the truth; the browser copy makes it instant.) */
export async function getUsedPromoCodes(uid: string, codes: string[]): Promise<string[]> {
  const keys = codes.map(promoKey);
  const used = new Set(readLocalUsed(uid).filter(c => keys.includes(c)));
  await Promise.all(
    keys.map(async k => {
      if (used.has(k)) return;
      if (await hasUsedPromo(uid, k)) {
        used.add(k);
        rememberUsed(uid, k);
      }
    })
  );
  return Array.from(used);
}

/**
 * Reserve the code for this customer (one transaction: claim + counter, so usageLimit is enforced).
 * Throws 'PROMO_ALREADY_USED' (this customer used it before) or 'PROMO_LIMIT_REACHED' (everyone's share is gone).
 */
export async function claimPromo(uid: string, rawCode: string, orderRef: string): Promise<void> {
  const code = promoKey(rawCode);
  const usageRef = doc(db, PROMO_USAGE_COLLECTION, `${uid}_${code}`);
  const statsRef = doc(db, PROMO_STATS_COLLECTION, code);
  const offerRef = doc(db, OFFERS_COLLECTION, code);
  try {
    await runTransaction(db, async tx => {
      const usage = await tx.get(usageRef);
      if (usage.exists()) throw new Error('PROMO_ALREADY_USED');
      const stats = await tx.get(statsRef);
      const offer = await tx.get(offerRef);
      const count = stats.exists() ? Number((stats.data() as any).count) || 0 : 0;
      const limit = offer.exists() ? Number((offer.data() as any).usageLimit) || 0 : 0;
      if (limit > 0 && count >= limit) throw new Error('PROMO_LIMIT_REACHED');
      tx.set(usageRef, { uid, code, orderRef, usedAt: Date.now() });
      tx.set(statsRef, { count: count + 1, updatedAt: Date.now() });
    });
    rememberUsed(uid, code);
  } catch (e: any) {
    if (e?.message === 'PROMO_ALREADY_USED' || e?.message === 'PROMO_LIMIT_REACHED') throw e;
    if (e?.code === 'permission-denied') throw new Error('PROMO_ALREADY_USED');
    throw e;
  }
}

const todayStr = () => {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
};

/** Is the code inside its status + date window right now (what the Offers screen lists)? */
export function promoIsLive(p: PromoDef): boolean {
  if (p.status === 'Paused' || p.status === 'Expired') return false;
  const today = todayStr();
  if (p.startDate && today < p.startDate) return false;
  if (p.endDate && today > p.endDate) return false;
  return true;
}

/** null = ok, otherwise the message to show the customer. */
export function validatePromo(p: PromoDef, ctx: { subtotal: number; restaurantId?: string; restaurantName?: string }): string | null {
  if (p.status === 'Paused' || p.status === 'Expired') return 'This coupon is not active right now.';
  const today = todayStr();
  if (p.startDate && today < p.startDate) return `This coupon starts on ${p.startDate}.`;
  if (p.endDate && today > p.endDate) return 'This coupon has expired.';
  if (ctx.subtotal < (p.minOrder || 0)) return `This coupon needs a minimum order of ৳${p.minOrder}.`;
  if (p.restaurantId || p.restaurantName) {
    const sameId = !!p.restaurantId && p.restaurantId === ctx.restaurantId;
    const sameName = !!p.restaurantName && p.restaurantName.toLowerCase() === (ctx.restaurantName || '').toLowerCase();
    if (!sameId && !sameName) return `This coupon is only valid at ${p.restaurantName || 'a specific restaurant'}.`;
  }
  return null;
}

export function promoDiscount(p: PromoDef, subtotal: number, deliveryFee: number): number {
  if (p.discountType === 'Free Delivery') return Math.max(0, deliveryFee);
  if (p.discountType === 'Percentage') {
    const raw = Math.round((subtotal * p.discountAmount) / 100);
    return Math.max(0, p.maxDiscount ? Math.min(p.maxDiscount, raw) : raw);
  }
  return Math.max(0, Math.min(p.discountAmount, subtotal));
}
