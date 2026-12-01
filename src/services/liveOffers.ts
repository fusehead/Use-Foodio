/**
 * Offers shown on the customer screens (Offers page + home strip).
 *  - Source of truth = the SAME Firestore `offers` documents the checkout uses, so what a card promises is exactly
 *    what the code does (min order, restaurant, dates, discount).
 *  - Only offers the admin marked `listed` (default for every admin offer) and that are live today are shown;
 *    codes that reached their usage limit are hidden.
 *  - If the cloud list is empty or unreachable, the built-in launch codes are shown (minus any an admin offer overrides).
 */
import { useEffect, useState } from 'react';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { db } from './firebase';
import { Offer } from '../types';
import { BUILTIN_PROMOS, OFFERS_COLLECTION, PROMO_STATS_COLLECTION, PromoDef, promoIsLive, promoKey } from './promos';

export function promoToOffer(p: PromoDef): Offer {
  const max = p.maxDiscount ? ` up to ৳${p.maxDiscount}` : '';
  let badge: string;
  let discount: string;
  let type: Offer['type'];
  let what: string;
  if (p.discountType === 'Free Delivery') {
    badge = 'FREE DELIVERY';
    discount = 'Free delivery';
    type = 'free_delivery';
    what = 'Get free delivery';
  } else if (p.discountType === 'Fixed Amount') {
    badge = `৳${p.discountAmount} OFF`;
    discount = `Flat ৳${p.discountAmount} OFF`;
    type = 'flat';
    what = `Get ৳${p.discountAmount} off`;
  } else {
    badge = `${p.discountAmount}% OFF`;
    discount = `${p.discountAmount}% OFF${max}`;
    type = 'percentage';
    what = `Get ${p.discountAmount}% off${max}`;
  }
  const min = p.minOrder > 0 ? ` on orders of ৳${p.minOrder} or more` : '';
  const where = p.restaurantName ? ` at ${p.restaurantName}` : '';
  const openEnded = !p.endDate || p.endDate >= '2900';
  return {
    id: `promo-${promoKey(p.code)}`,
    title: p.title || p.code,
    code: promoKey(p.code),
    badge,
    discount,
    type,
    minOrder: p.minOrder || 0,
    description: `${what}${min}${where}. One use per customer.`,
    validUntil: openEnded ? 'Limited time offer' : `Valid till ${p.endDate}`,
    applicableTo: p.restaurantName || 'All restaurants',
    restaurantIds: p.restaurantId ? [p.restaurantId] : undefined,
  } as Offer;
}

async function loadPromos(): Promise<PromoDef[]> {
  let list: PromoDef[] | null = null;
  try {
    const snap = await getDocs(
      query(collection(db, OFFERS_COLLECTION), where('listed', '==', true), where('status', 'in', ['Active', 'Scheduled']))
    );
    list = snap.docs.map(d => d.data() as PromoDef);
  } catch (e) {
    console.warn('Could not load offers from the cloud:', e);
  }

  if (!list || list.length === 0) {
    const fallback: PromoDef[] = [];
    for (const b of Object.values(BUILTIN_PROMOS)) {
      try {
        const s = await getDoc(doc(db, OFFERS_COLLECTION, b.code));
        if (s.exists()) continue; // an admin offer with this code decides (it may be paused)
      } catch {
        // offline: fall through and show the built-in code
      }
      fallback.push(b);
    }
    list = fallback;
  }

  const live = list.filter(promoIsLive);
  const open = await Promise.all(
    live.map(async p => {
      const limit = Number(p.usageLimit) || 0;
      if (limit <= 0) return true;
      try {
        const s = await getDoc(doc(db, PROMO_STATS_COLLECTION, promoKey(p.code)));
        return !(s.exists() && (Number((s.data() as any).count) || 0) >= limit);
      } catch {
        return true; // not signed in / offline: show it, the checkout decides
      }
    })
  );
  return live.filter((_, i) => open[i]);
}

/** Same list the Offers screens show (Firestore `offers`, live today, not sold out) for code that is not a React hook. */
export async function fetchLiveOffers(): Promise<Offer[]> {
  return (await loadPromos()).map(promoToOffer);
}

export function useLiveOffers(): { offers: Offer[]; loading: boolean } {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    loadPromos()
      .then(p => alive && setOffers(p.map(promoToOffer)))
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);
  return { offers, loading };
}
