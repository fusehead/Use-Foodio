/** Restaurants the admin wants shown first. Firestore settings/featuredRestaurants = { ids: [...] } (public read, admin write). */
import { useCallback, useEffect, useState } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from './firebase';

const ref = () => doc(db, 'settings', 'featuredRestaurants');

export const saveFeatured = (ids: string[]) => setDoc(ref(), { ids, updatedAt: Date.now() });

export function useFeatured() {
  const [ids, setIds] = useState<string[] | null>(null);
  useEffect(
    () =>
      onSnapshot(
        ref(),
        snap => setIds(((snap.data()?.ids as unknown[]) || []).filter((x): x is string => typeof x === 'string')),
        err => console.warn('Featured restaurants listener:', err)
      ),
    []
  );
  return ids;
}

/** Returns a function that moves the chosen (and open) restaurants to the top, in the admin's order. */
export function usePinTop() {
  const ids = useFeatured();
  return useCallback(
    <T,>(list: T[], get: (item: T) => { id: string; isOpen?: boolean }): T[] => {
      if (!ids?.length) return list;
      const rank = (item: T) => {
        const r = get(item);
        const i = r.isOpen === false ? -1 : ids.indexOf(r.id);
        return i < 0 ? ids.length : i;
      };
      return [...list].sort((a, b) => rank(a) - rank(b));
    },
    [ids]
  );
}
