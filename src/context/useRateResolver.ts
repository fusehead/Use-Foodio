import { useCallback, useEffect, useRef, useState } from 'react';
import { useAdmin } from './AdminContext';
import { commissionFor } from '../services/payouts';
import { saveCommissionRate, subscribeAllCommissionRates } from '../services/commissionRates';

/**
 * Admin screens: "what commission % applies to this restaurant?" - one answer everywhere.
 * Cloud rate (commissionRates/{id}) wins; until it exists the restaurant's admin rate (default 15) is used.
 * Restaurants that have no cloud rate yet are copied there automatically, so their partner portal sees the same %.
 */
export function useRateResolver() {
  const { restaurants } = useAdmin();
  const [cloudRates, setCloudRates] = useState<Record<string, number>>({});
  const [ratesLoaded, setRatesLoaded] = useState(false);
  const synced = useRef<Set<string>>(new Set());

  useEffect(
    () =>
      subscribeAllCommissionRates(m => {
        setCloudRates(m);
        setRatesLoaded(true);
      }),
    []
  );

  useEffect(() => {
    if (!ratesLoaded) return;
    restaurants.forEach(r => {
      if (typeof cloudRates[r.id] === 'number' || synced.current.has(r.id)) return;
      synced.current.add(r.id);
      saveCommissionRate(r.id, commissionFor(r as any)).catch(() => {
        synced.current.delete(r.id);
      });
    });
  }, [ratesLoaded, cloudRates, restaurants]);

  const rateFor = useCallback(
    (restaurantId: string): number => {
      if (typeof cloudRates[restaurantId] === 'number') return cloudRates[restaurantId];
      return commissionFor(restaurants.find(r => r.id === restaurantId) as any);
    },
    [cloudRates, restaurants]
  );

  return { rateFor, cloudRates, ratesLoaded };
}
