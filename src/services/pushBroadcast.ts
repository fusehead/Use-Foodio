/**
 * Admin -> phones push notifications (customers, restaurants, riders).
 * The admin portal only QUEUES a message in Firestore `pushBroadcasts`; the push-worker (see /push-worker)
 * picks it up and sends it through Firebase Cloud Messaging.
 */
import { addDoc, collection, getCountFromServer, query, where } from 'firebase/firestore';
import { db } from './firebase';
import type { PushApp } from './pushNotifications';

export interface QueuePushInput {
  title: string;
  message: string;
  type: string; // announcement | promotional | alert | maintenance
  app: PushApp; // which app's phones
  audience: 'all' | 'one';
  targetId?: string; // customer uid / restaurantId / riderId when audience = 'one'
  targetName?: string;
  link?: string; // in-app page opened when the notification is tapped, e.g. /offers
  sendAt: number; // ms; worker sends when this time has passed (now = immediate)
  createdBy: string;
}

export async function queuePush(p: QueuePushInput): Promise<void> {
  const data: Record<string, any> = {
    title: p.title,
    message: p.message,
    type: p.type,
    app: p.app,
    audience: p.audience,
    sendAt: p.sendAt,
    createdBy: p.createdBy,
    createdAt: Date.now(),
    status: 'pending',
  };
  if (p.targetId) data.targetId = p.targetId;
  if (p.targetName) data.targetName = p.targetName;
  if (p.link) data.link = p.link;
  await addDoc(collection(db, 'pushBroadcasts'), data);
}

/** Number of phones registered for push in one app. */
export async function countDevices(app: PushApp): Promise<number> {
  const snap = await getCountFromServer(query(collection(db, 'fcmTokens'), where('app', '==', app)));
  return snap.data().count;
}
