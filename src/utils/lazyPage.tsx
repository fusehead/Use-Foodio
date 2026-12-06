import React, { lazy } from 'react';

const RELOAD_KEY = 'foodio_chunk_reload';

/**
 * Loads a page only when someone opens it (smaller first download, faster start).
 * If a new version was deployed while the page was open, the old file no longer exists:
 * the page reloads itself ONCE to pick up the new version instead of showing a blank screen.
 */
export function lazyPage<M extends Record<string, any>>(load: () => Promise<M>, name: keyof M) {
  return lazy(async () => {
    try {
      const m = await load();
      try {
        sessionStorage.removeItem(RELOAD_KEY);
      } catch {
        /* ignore */
      }
      return { default: m[name] as React.ComponentType<any> };
    } catch (err) {
      let already = true;
      try {
        already = !!sessionStorage.getItem(RELOAD_KEY);
        if (!already) sessionStorage.setItem(RELOAD_KEY, '1');
      } catch {
        /* ignore */
      }
      if (!already) {
        window.location.reload();
        return new Promise<never>(() => {});
      }
      throw err;
    }
  });
}

/** Shown for a moment while a page file loads. */
export const RouteFallback: React.FC = () => (
  <div className="min-h-[60vh] flex items-center justify-center" aria-busy="true">
    <div className="w-8 h-8 rounded-full border-[3px] border-orange-100 border-t-[#FF3B14] animate-spin" />
  </div>
);
