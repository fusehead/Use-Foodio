/**
 * Promo codes.
 *  - Offers created in Admin -> Offers are published to Firestore `offers/{CODE}`; checkout reads them from there.
 *  - ONE USE PER CUSTOMER, for EVERY promo code: when an order is placed with a code we create
 *    `promoUsage/{uid}_{CODE}`. Firestore rules only allow CREATE on that path (never update/delete by the customer),
 *    so the same customer can never use the same code twice, even from another phone or by editing the page.
 *  - The three launch codes (WELCOME20, FREEDEL, FEAST100) keep working; an admin offer with the same code overrides them.
 */
import { collection, deleteDoc, doc, getDoc, onSnapshot, setDoc, Unsubscribe } from 'firebase/firestore';
import { db } from './firebase';

export const OFFERS_COLLECTION = 'offers';
export const PROMO_USAGE_COLLECTION = 'promoUsage';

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
  usageLimit?: number;
}

/** Normalise what a person typed into the code we store / look up. */
export const promoKey = (raw: string) => (raw || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '');

const BUILTIN: Record<string, PromoDef> = {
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
  return BUILTIN[code] || null;
}

export async function hasUsedPromo(uid: string, code: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, PROMO_USAGE_COLLECTION, `${uid}_${promoKey(code)}`));
    return snap.exists();
  } catch (e) {
    console.warn('Could not check promo usage:', e);
    return false; // the claim at order time is the real guard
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

/** Reserve the code for this customer. Throws 'PROMO_ALREADY_USED' when they have used it before. */
export async function claimPromo(uid: string, rawCode: string, orderRef: string): Promise<void> {
  const code = promoKey(rawCode);
  try {
    await setDoc(doc(db, PROMO_USAGE_COLLECTION, `${uid}_${code}`), { uid, code, orderRef, usedAt: Date.now() });
    rememberUsed(uid, code);
  } catch (e: any) {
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
