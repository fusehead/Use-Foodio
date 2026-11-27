/**
 * One React codebase, three Android apps.
 * VITE_APP_MODE is set at build time by the GitHub Action:
 *   customer   -> normal customer app
 *   restaurant -> opens straight into the restaurant (partner) dashboard
 *   rider      -> opens straight into the rider dashboard
 *   web        -> default website (everything)
 */
export type AppMode = 'web' | 'customer' | 'restaurant' | 'rider';

const raw = ((import.meta as any).env?.VITE_APP_MODE as string | undefined) || 'web';

export const APP_MODE: AppMode = (['customer', 'restaurant', 'rider'] as string[]).includes(raw)
  ? (raw as AppMode)
  : 'web';

/** True when this build is one of the Android apps (customer / restaurant / rider), false on the website. */
export const IS_APP: boolean = APP_MODE !== 'web';
