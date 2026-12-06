/**
 * Android apps: keep the bottom bar (and other bottom-fixed bars) right above the phone's own navigation bar.
 *
 * The page can know the phone's bottom bar height ("--sab") in two ways, and on some phones both apply at once:
 *   1. the app window already stops ABOVE the system navigation bar  -> nothing to add
 *   2. the app window runs UNDER the system navigation bar (edge-to-edge) -> we must add the bar height
 * When both were counted, a blank band appeared between our bottom bar and the phone's buttons.
 *
 * We detect which case this is: if the window is clearly shorter than the screen, the system bars are already
 * outside the window, so the extra bottom space is set to 0. Otherwise the normal value is kept.
 */
import { IS_APP } from '../appMode';

function apply(): void {
  const root = document.documentElement;
  const screenH = window.screen?.height || 0;
  const winH = window.innerHeight || 0;
  if (!screenH || !winH) return;
  // a status bar alone is ~24px+, so a gap above this means the system bars are outside our window
  const barsOutsideWindow = screenH - winH > 12;
  if (barsOutsideWindow) root.style.setProperty('--sab', '0px');
  else root.style.removeProperty('--sab'); // back to the CSS default (env / Capacitor value)
}

export function initSafeArea(): void {
  if (!IS_APP || typeof window === 'undefined') return;
  let timer: number | undefined;
  const run = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(apply, 120);
  };
  apply();
  window.addEventListener('resize', run);
  window.addEventListener('orientationchange', run);
  window.addEventListener('load', run);
  // Android sometimes reports the final window size a moment after start
  setTimeout(apply, 400);
  setTimeout(apply, 1200);
}
