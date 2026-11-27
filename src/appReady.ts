/**
 * Tiny "app is ready" signal. The opening animation keeps playing until the app has finished
 * its first load (fonts, login state, first restaurants), so the app never opens half-loaded.
 */
let ready = false;
const listeners = new Set<() => void>();

export const isAppReady = (): boolean => ready;

export function markAppReady(): void {
  if (ready) return;
  ready = true;
  listeners.forEach(l => l());
  listeners.clear();
}

export function onAppReady(cb: () => void): void {
  if (ready) cb();
  else listeners.add(cb);
}
