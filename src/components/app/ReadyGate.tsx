import { useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { APP_MODE } from '../../appMode';
import { markAppReady } from '../../appReady';
import { getStoredRestaurants } from '../../services/restaurantStorage';

/** Tells the opening animation when the app has finished its first load. */
export const ReadyGate: React.FC = () => {
  const { authReady } = useAuth();

  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;
    // don't let slow web fonts hold the splash: wait for them at most 600ms
    const fonts: Promise<unknown> = Promise.race([
      (document as any).fonts?.ready ?? Promise.resolve(),
      new Promise<void>(r => setTimeout(r, 600)),
    ]);
    const needsRestaurants = APP_MODE === 'customer' || APP_MODE === 'web';

    const restaurants = new Promise<void>(resolve => {
      if (!needsRestaurants || getStoredRestaurants().length > 0) return resolve();
      const on = () => {
        window.removeEventListener('foodio_restaurants_updated', on);
        resolve();
      };
      window.addEventListener('foodio_restaurants_updated', on);
    });

    const timeout = new Promise<void>(r => setTimeout(r, 3000));
    Promise.race([Promise.all([fonts, restaurants]), timeout]).then(() => {
      if (!cancelled) markAppReady();
    });
    return () => {
      cancelled = true;
    };
  }, [authReady]);

  return null;
};
