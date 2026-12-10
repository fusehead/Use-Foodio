/**
 * Push notifications for the Android apps (customer / restaurant / rider) through FCM.
 * The native plugin (@capacitor-firebase/messaging) is installed only in the APK builds that have a
 * google-services.json entry (see .github/workflows/build-apks.yml) and is registered here by name,
 * so the website build never needs it.
 *
 * Each phone is saved in Firestore `fcmTokens/{token}` = { uid, platform, app, ownerId?, updatedAt }.
 *   customer   -> uid = customer uid
 *   restaurant -> ownerId = restaurantId        rider -> ownerId = riderId
 * The admin portal queues messages in `pushBroadcasts`; push-worker/ (runs on your server) sends them through FCM.
 */
import { Capacitor, registerPlugin } from '@capacitor/core';
import { doc, setDoc, deleteDoc } from 'firebase/firestore';
import { db } from './firebase';

export type PushApp = 'customer' | 'restaurant' | 'rider';

const Messaging = registerPlugin<any>('FirebaseMessaging');
const CHANNEL_ID = 'foodio_default'; // the push-worker and AndroidManifest use this channel id
const ORDER_CHANNEL_ID = 'foodio_orders'; // restaurant app only: new-order alarm (push-worker/order-alert.js)
const DISPATCH_CHANNEL_ID = 'foodio_dispatch'; // rider app only: delivery-request alarm (push-worker/dispatch-alert.js)

let currentToken: string | null = null;
let currentReg: { app: PushApp; uid: string; ownerId?: string } | null = null;
let listenersAdded = false;

export function pushAvailable(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('FirebaseMessaging');
}

async function saveToken(reg: { app: PushApp; uid: string; ownerId?: string }, token: string): Promise<void> {
  if (currentToken && currentToken !== token) {
    await deleteDoc(doc(db, 'fcmTokens', currentToken)).catch(() => {});
  }
  currentToken = token;
  const data: Record<string, any> = { uid: reg.uid, platform: 'android', app: reg.app, updatedAt: Date.now() };
  if (reg.ownerId) data.ownerId = reg.ownerId;
  await setDoc(doc(db, 'fcmTokens', token), data);
}

/** A push arrived (app open) or was tapped: show it in the in-app bell (customer) and open its page when tapped. */
function emitToApp(n: any, tapped: boolean): void {
  if (!n) return;
  window.dispatchEvent(
    new CustomEvent('foodio_push', {
      detail: { id: n?.data?.broadcastId || n?.id, title: n?.title, body: n?.body, type: n?.data?.type },
    })
  );
  if (tapped && n?.data?.link) {
    window.dispatchEvent(new CustomEvent('foodio_push_open', { detail: { link: String(n.data.link) } }));
  }
}

/** Call after login. Asks permission (Android 13+), gets the FCM token and saves it. */
export async function registerPush(reg: { app: PushApp; uid: string; ownerId?: string }): Promise<void> {
  if (!pushAvailable()) return;
  currentReg = reg;
  try {
    let perm = await Messaging.checkPermissions();
    if (perm?.receive !== 'granted') perm = await Messaging.requestPermissions();
    if (perm?.receive !== 'granted') return;

    await Messaging.createChannel({
      id: CHANNEL_ID,
      name: 'Foodio updates',
      description: 'Offers, order updates and announcements',
      importance: 5,
      visibility: 1,
      vibration: true,
    }).catch(() => {});

    // Restaurant app: a separate LOUD channel for new orders (long alarm sound from res/raw/new_order.wav).
    // push-worker/order-alert.js sends to this channel id. A channel's sound can not be changed after it exists, so the id is fixed.
    if (reg.app === 'restaurant') {
      await Messaging.createChannel({
        id: ORDER_CHANNEL_ID,
        name: 'New orders',
        description: 'Loud alarm for every new customer order',
        importance: 5,
        visibility: 1,
        vibration: true,
        sound: 'new_order',
        lights: true,
      }).catch(() => {});
    }

    // Rider app: a separate LOUD channel for delivery requests (rising chime from res/raw/new_request.wav).
    if (reg.app === 'rider') {
      await Messaging.createChannel({
        id: DISPATCH_CHANNEL_ID,
        name: 'Delivery requests',
        description: 'Loud alert when a delivery request is near you',
        importance: 5,
        visibility: 1,
        vibration: true,
        sound: 'new_request',
        lights: true,
      }).catch(() => {});
    }

    if (!listenersAdded) {
      listenersAdded = true;
      Messaging.addListener('notificationReceived', (e: any) => emitToApp(e?.notification, false));
      Messaging.addListener('notificationActionPerformed', (e: any) => emitToApp(e?.notification, true));
      Messaging.addListener('tokenReceived', (e: any) => {
        if (e?.token && currentReg) saveToken(currentReg, e.token).catch(() => {});
      });
    }

    const res = await Messaging.getToken();
    if (res?.token) await saveToken(reg, res.token);
  } catch (e) {
    console.warn('Push setup failed:', e);
  }
}

/** Call BEFORE signing out: removes this phone from the account so the old user stops getting pushes here. */
export async function unregisterPush(): Promise<void> {
  if (!pushAvailable()) return;
  try {
    if (currentToken) await deleteDoc(doc(db, 'fcmTokens', currentToken)).catch(() => {});
    await Messaging.deleteToken().catch(() => {});
  } finally {
    currentToken = null;
    currentReg = null;
  }
}
