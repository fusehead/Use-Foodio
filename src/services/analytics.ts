/**
 * Google Analytics (Firebase Analytics) for the website and the three Android apps.
 *
 *  - Android apps (customer / restaurant / rider): native plugin @capacitor-firebase/analytics.
 *    The plugin is installed only in the APK builds (see .github/workflows/build-apks.yml) and is registered
 *    here by name, so the website build never needs it. It uses the app's google-services.json.
 *  - Website: Firebase JS SDK. Needs "measurementId" (G-XXXXXXXXXX) in firebase-applet-config.json
 *    (or VITE_FIREBASE_MEASUREMENT_ID). Without it the website simply sends nothing.
 *
 * Every function is safe to call anywhere: if analytics is not available it silently does nothing.
 * Never send personal data (phone, e-mail, address, name) as an event parameter.
 */
import { Capacitor, registerPlugin } from '@capacitor/core';
import { getApp } from 'firebase/app';
import type { Analytics } from 'firebase/analytics';
import firebaseConfig from '../../firebase-applet-config.json';
import { APP_MODE, IS_APP } from '../appMode';
import './firebase'; // makes sure initializeApp() already ran

const NativeAnalytics = registerPlugin<any>('FirebaseAnalytics');

let webAnalytics: Analytics | null = null;
let webInit: Promise<Analytics | null> | null = null;
let started = false;

const measurementId: string =
  ((firebaseConfig as { measurementId?: string }).measurementId ||
    ((import.meta as any).env?.VITE_FIREBASE_MEASUREMENT_ID as string | undefined) ||
    '').trim();

function nativeReady(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('FirebaseAnalytics');
}

async function getWeb(): Promise<Analytics | null> {
  if (IS_APP || !measurementId) return null;
  if (!webInit) {
    webInit = (async () => {
      try {
        const mod = await import('firebase/analytics');
        if (!(await mod.isSupported())) return null;
        // measurementId must be on the app options for the web SDK
        const app = getApp();
        if (!app.options.measurementId) (app.options as any).measurementId = measurementId;
        // page views are sent by AnalyticsTracker on every route (including the first), so the SDK's own automatic one is off
        webAnalytics = mod.initializeAnalytics(app, { config: { send_page_view: false } });
        return webAnalytics;
      } catch (e) {
        console.warn('Analytics (web) not started:', e);
        return null;
      }
    })();
  }
  return webInit;
}

/** Call once when the app starts. */
export async function initAnalytics(): Promise<void> {
  if (started) return;
  started = true;
  try {
    if (nativeReady()) {
      await NativeAnalytics.setEnabled({ enabled: true });
      await NativeAnalytics.setUserProperty({ key: 'app_mode', value: APP_MODE });
    } else {
      await getWeb();
    }
  } catch (e) {
    console.warn('Analytics init failed:', e);
  }
}

/** Log any event, e.g. trackEvent('add_to_cart', { value: 250, currency: 'BDT' }). */
export async function trackEvent(name: string, params: Record<string, any> = {}): Promise<void> {
  try {
    if (nativeReady()) {
      await NativeAnalytics.logEvent({ name, params });
      return;
    }
    const a = await getWeb();
    if (!a) return;
    const { logEvent } = await import('firebase/analytics');
    logEvent(a, name as any, params);
  } catch {
    // analytics must never break the app
  }
}

/** Log a screen / page view. Pass the route path, e.g. "/restaurants/abc". */
export async function trackScreen(path: string): Promise<void> {
  // Group dynamic ids so reports stay readable: /restaurants/abc -> /restaurants/:id
  const screen = path
    .replace(/^\/restaurants\/[^/]+/, '/restaurants/:id')
    .replace(/^\/categories\/[^/]+/, '/categories/:category')
    .replace(/^\/(account\/)?orders\/[^/]+/, (_m, a) => `/${a || ''}orders/:id`)
    .replace(/^\/partner\/orders\/[^/]+/, '/partner/orders/:id')
    .replace(/^\/partner\/menu\/[^/]+\/edit/, '/partner/menu/:id/edit')
    .replace(/^\/rider\/deliveries\/[^/]+/, '/rider/deliveries/:id')
    .replace(/^\/admin\/(orders|restaurants|riders|customers|deliveries)\/[^/]+/, '/admin/$1/:id');
  try {
    if (nativeReady()) {
      await NativeAnalytics.setCurrentScreen({ screenName: screen, screenClassOverride: 'WebView' });
      return;
    }
    await trackEvent('page_view', { page_path: screen, page_title: document.title });
  } catch {
    // ignore
  }
}

/** Link events to a logged-in person (Firebase uid only, never a phone/e-mail). Pass null on logout. */
export async function setAnalyticsUser(uid: string | null): Promise<void> {
  try {
    if (nativeReady()) {
      await NativeAnalytics.setUserId({ userId: uid });
      return;
    }
    const a = await getWeb();
    if (!a) return;
    const { setUserId } = await import('firebase/analytics');
    setUserId(a, uid);
  } catch {
    // ignore
  }
}
