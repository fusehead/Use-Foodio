import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { APP_MODE } from '../../appMode';
import { useCart } from '../../context/CartContext';

const HOME_PATH = APP_MODE === 'restaurant' ? '/partner/dashboard' : APP_MODE === 'rider' ? '/rider/dashboard' : '/';
// screens where "back" should leave the app (there is nowhere sensible to go back to)
const ROOT_PATHS = new Set([HOME_PATH, '/', '/login', '/partner/login', '/rider/login']);

/**
 * Android phone back button (navigation bar / gesture):
 *  1. closes the cart drawer if it is open,
 *  2. otherwise goes to the previous screen - exactly like the back arrow at the top,
 *  3. on the first screen it asks to press back twice before closing the app.
 */
export const BackButtonHandler: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isCartOpen, setIsCartOpen } = useCart();
  const [toast, setToast] = useState(false);

  const live = useRef({ path: location.pathname, cartOpen: isCartOpen });
  live.current = { path: location.pathname, cartOpen: isCartOpen };
  const lastBackAt = useRef(0);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let handle: { remove: () => Promise<void> } | null = null;
    let cancelled = false;

    CapApp.addListener('backButton', () => {
      const { path, cartOpen } = live.current;

      if (cartOpen) {
        setIsCartOpen(false);
        return;
      }

      // react-router keeps the position in the history stack in history.state.idx (0 = first screen)
      const idx = typeof window.history.state?.idx === 'number' ? window.history.state.idx : 0;
      if (idx > 0) {
        navigate(-1);
        return;
      }

      // first screen of this session: inner pages go to the home screen, home asks to press twice
      if (!ROOT_PATHS.has(path)) {
        navigate(HOME_PATH, { replace: true });
        return;
      }
      const now = Date.now();
      if (now - lastBackAt.current < 2000) {
        CapApp.exitApp();
      } else {
        lastBackAt.current = now;
        setToast(true);
        setTimeout(() => setToast(false), 2000);
      }
    }).then(h => {
      if (cancelled) h.remove();
      else handle = h;
    });

    return () => {
      cancelled = true;
      handle?.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!toast) return null;
  return (
    <div
      className="fixed left-1/2 -translate-x-1/2 z-[70] px-4 py-2 rounded-full bg-neutral-900/95 text-white text-xs font-bold shadow-xl"
      style={{ bottom: 'calc(6rem + var(--sab))' }}
      role="status"
    >
      Press back again to exit
    </div>
  );
};
