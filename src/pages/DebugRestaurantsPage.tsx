import React, { useEffect, useState } from 'react';
import { fetchRestaurantsOrThrow, fetchRestaurantsViaRest } from '../services/firebase';
import { getStoredRestaurants, getRestaurantsLoadError } from '../services/restaurantStorage';

/** Open /debug-restaurants on a phone that shows no restaurants, then send a screenshot. */
export const DebugRestaurantsPage: React.FC = () => {
  const [fetchResult, setFetchResult] = useState('running…');
  const [restResult, setRestResult] = useState('running…');
  const [stored, setStored] = useState(0);
  const [listenerError, setListenerError] = useState('');
  const [tick, setTick] = useState(0);

  const run = async () => {
    setFetchResult('running…');
    setRestResult('running…');
    const r0 = performance.now();
    try {
      const l = await fetchRestaurantsViaRest(15000);
      setRestResult(`OK: ${l.length} restaurants in ${Math.round(performance.now() - r0)} ms`);
    } catch (e: any) {
      setRestResult(`FAILED after ${Math.round(performance.now() - r0)} ms: ${e?.message || e}`);
    }
    const t0 = performance.now();
    try {
      const list = await Promise.race([
        fetchRestaurantsOrThrow(),
        new Promise<never>((_, rej) => setTimeout(() => rej(new Error('TIMEOUT after 15s (request never finished)')), 15000)),
      ]);
      setFetchResult(`OK: ${list.length} restaurants in ${Math.round(performance.now() - t0)} ms`);
    } catch (e: any) {
      setFetchResult(`FAILED after ${Math.round(performance.now() - t0)} ms: ${e?.code || ''} ${e?.message || e}`);
    }
  };

  useEffect(() => {
    run();
    const id = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    setStored(getStoredRestaurants().length);
    setListenerError(getRestaurantsLoadError());
  }, [tick]);

  const ls = (k: string) => {
    try {
      const v = localStorage.getItem(k);
      return v === null ? '(none)' : `${v.length} chars`;
    } catch (e: any) {
      return `BLOCKED: ${e?.message || e}`;
    }
  };

  const rows: Array<[string, string]> = [
    ['HTTPS fetch (backup path)', restResult],
    ['Firestore SDK fetch', fetchResult],
    ['Restaurants in memory/cache', String(stored)],
    ['Live listener error', listenerError || '(none)'],
    ['Browser online', String(navigator.onLine)],
    ['Phone date/time', new Date().toString()],
    ['Page address', window.location.origin],
    ['Saved catalog cache', ls('foodio_restaurants_catalog_v2')],
    ['Saved location', (() => { try { return localStorage.getItem('foodio_location') || '(none)'; } catch { return 'BLOCKED'; } })()],
    ['Browser', navigator.userAgent],
  ];

  return (
    <div className="min-h-screen bg-neutral-50 px-4 pt-20 pb-24">
      <h1 className="text-xl font-extrabold text-neutral-900">Restaurant loading check</h1>
      <p className="text-xs text-neutral-500 mt-1">Send a screenshot of this page to the developer.</p>
      <div className="mt-4 space-y-2">
        {rows.map(([k, v]) => (
          <div key={k} className="bg-white rounded-xl border border-neutral-200 p-3">
            <div className="text-[11px] font-bold text-neutral-500 uppercase tracking-wide">{k}</div>
            <div className="text-sm font-semibold text-neutral-900 break-words">{v}</div>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={run}
        className="mt-4 h-11 px-5 rounded-xl bg-[#FF3B14] text-white text-sm font-extrabold"
      >
        Run again
      </button>
    </div>
  );
};
