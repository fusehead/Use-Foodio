/**
 * Outgoing e-mail queue (Firestore collection "mailQueue").
 *
 * The website cannot send e-mail by itself (an SMTP password must never be inside the browser).
 * Instead the admin panel writes a "pending" document here and push-worker/mail-worker.js, running on the VPS,
 * sends it and then ERASES the password from the document. Only admin / staff can create or read these documents
 * (see firestore.rules).
 */
import { doc, setDoc } from 'firebase/firestore';
import { db } from './firebase';

export const MAIL_QUEUE_COLLECTION = 'mailQueue';

export interface RiderWelcomeMail {
  to: string;
  name: string;
  riderId: string;
  phone: string;
  password: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(v: string | undefined | null): boolean {
  return !!v && EMAIL_RE.test(v.trim()) && v.trim().length <= 120;
}

/** Queue the "Welcome to Foodio" e-mail with the rider's login details. Returns the queue document id. */
export async function queueRiderWelcomeEmail(m: RiderWelcomeMail): Promise<string> {
  if (!isValidEmail(m.to) && !m.phone) throw new Error('This rider has no e-mail address or phone number.');
  const id = `welcome-${m.riderId}-${Date.now()}`;
  await setDoc(doc(db, MAIL_QUEUE_COLLECTION, id), {
    type: 'rider-welcome',
    status: 'pending',
    to: isValidEmail(m.to) ? m.to.trim() : '',
    sendSms: true,
    name: String(m.name || '').slice(0, 100),
    riderId: m.riderId,
    phone: m.phone,
    password: m.password,
    createdAt: Date.now(),
  });
  return id;
}

export interface RestaurantWelcomeMail {
  to: string;
  name: string; // owner
  restaurantName: string;
  restaurantId: string;
  phone: string; // the restaurant signs in with this phone number
  password: string;
}

/** Queue the "Welcome to Foodio" e-mail with the restaurant's login details. Returns the queue document id. */
export async function queueRestaurantWelcomeEmail(m: RestaurantWelcomeMail): Promise<string> {
  if (!isValidEmail(m.to) && !m.phone) throw new Error('This restaurant has no e-mail address or phone number.');
  const id = `welcome-rest-${m.restaurantId}-${Date.now()}`;
  await setDoc(doc(db, MAIL_QUEUE_COLLECTION, id), {
    type: 'restaurant-welcome',
    status: 'pending',
    to: isValidEmail(m.to) ? m.to.trim() : '',
    sendSms: true, // mail-worker.js also texts the login to the phone number
    name: String(m.name || '').slice(0, 100),
    restaurantName: String(m.restaurantName || '').slice(0, 100),
    restaurantId: m.restaurantId,
    phone: m.phone,
    password: m.password,
    createdAt: Date.now(),
  });
  return id;
}
