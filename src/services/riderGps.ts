/**
 * The rider's live GPS.
 *  - In the Android rider app (when the background-location plugin is installed) it keeps reporting
 *    with the screen off / app in the background, shown to the rider as an ongoing notification.
 *  - Everywhere else it uses the normal browser GPS (works while the app is open and on screen).
 */
import { Capacitor, registerPlugin } from '@capacitor/core';

export type GpsState = 'idle' | 'sharing' | 'denied' | 'unsupported';
export interface GpsFix {
  lat: number;
  lng: number;
  accuracy?: number;
}

const BackgroundGeolocation: any = registerPlugin('BackgroundGeolocation');

function startWeb(onFix: (f: GpsFix) => void, onState: (s: GpsState) => void): () => void {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    onState('unsupported');
    return () => {};
  }
  const id = navigator.geolocation.watchPosition(
    pos => {
      onState('sharing');
      onFix({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy });
    },
    err => onState(err.code === 1 ? 'denied' : 'idle'),
    { enableHighAccuracy: true, maximumAge: 3000, timeout: 20000 }
  );
  return () => navigator.geolocation.clearWatch(id);
}

export interface GpsNotice {
  /** Text of the ongoing notification in the Android rider app. */
  title?: string;
  message?: string;
}

export function startRiderGps(
  onFix: (f: GpsFix) => void,
  onState: (s: GpsState) => void,
  notice?: GpsNotice
): () => void {
  let stopWeb: (() => void) | null = null;
  let watcherId: string | null = null;
  let stopped = false;

  const useNative = Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('BackgroundGeolocation');
  if (!useNative) {
    stopWeb = startWeb(onFix, onState);
  } else {
    BackgroundGeolocation.addWatcher(
      {
        backgroundTitle: notice?.title || 'Foodio delivery in progress',
        backgroundMessage: notice?.message || 'Sharing your live location with the customer',
        requestPermissions: true,
        stale: false,
        distanceFilter: 8,
      },
      (loc: any, err: any) => {
        if (err) {
          if (err.code === 'NOT_AUTHORIZED') onState('denied');
          return;
        }
        if (!loc) return;
        onState('sharing');
        onFix({ lat: loc.latitude, lng: loc.longitude, accuracy: loc.accuracy });
      }
    )
      .then((id: string) => {
        if (stopped) BackgroundGeolocation.removeWatcher({ id }).catch(() => {});
        else watcherId = id;
      })
      .catch(() => {
        // plugin failed to start: fall back to the normal GPS
        if (!stopped) stopWeb = startWeb(onFix, onState);
      });
  }

  return () => {
    stopped = true;
    stopWeb?.();
    if (watcherId) BackgroundGeolocation.removeWatcher({ id: watcherId }).catch(() => {});
  };
}
