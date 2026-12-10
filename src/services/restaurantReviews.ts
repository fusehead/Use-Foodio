/**
 * Restaurant reviews (customer -> restaurant), Firestore collection `restaurantReviews/{orderId}`.
 *
 * One review per delivered order (document id = order id). The customer can only create it (never edit / delete).
 * The restaurant can only add a public `reply`. The admin can hide a review (`status`).
 * A restaurant's rating is never typed in by anybody: it is the average of its published reviews.
 */
import { collection, doc, getDoc, onSnapshot, query, setDoc, updateDoc, where, Unsubscribe } from 'firebase/firestore';
import { db } from './firebase';

export const RESTAURANT_REVIEWS_COLLECTION = 'restaurantReviews';

export type ReviewStatus = 'Published' | 'Hidden' | 'Flagged';

export interface RestaurantReview {
  orderId: string;
  restaurantId: string;
  restaurantName: string;
  customerId: string;
  customerName: string;
  rating: number; // 1..5
  comment: string;
  foodItem?: string; // first dish of the order, shown to the restaurant
  createdAt: number;
  reply?: string;
  repliedAt?: number;
  status?: ReviewStatus; // missing = Published
}

export async function submitRestaurantReview(r: Omit<RestaurantReview, 'createdAt' | 'status'>): Promise<void> {
  const rating = Math.round(r.rating);
  if (!r.restaurantId) throw new Error('This order has no restaurant to review.');
  if (rating < 1 || rating > 5) throw new Error('Please pick 1 to 5 stars.');
  const data: Record<string, any> = {
    ...r,
    rating,
    comment: (r.comment || '').trim().slice(0, 500),
    createdAt: Date.now(),
    status: 'Published',
  };
  Object.keys(data).forEach(k => data[k] === undefined && delete data[k]);
  await setDoc(doc(db, RESTAURANT_REVIEWS_COLLECTION, r.orderId), data);
}

export async function getRestaurantReviewForOrder(orderId: string): Promise<RestaurantReview | null> {
  try {
    const snap = await getDoc(doc(db, RESTAURANT_REVIEWS_COLLECTION, orderId));
    return snap.exists() ? (snap.data() as RestaurantReview) : null;
  } catch {
    return null;
  }
}

/** Live reviews of ONE restaurant (partner portal). Hidden reviews are left out. */
export function subscribeRestaurantReviews(restaurantId: string, onData: (rows: RestaurantReview[]) => void): Unsubscribe {
  try {
    return onSnapshot(
      query(collection(db, RESTAURANT_REVIEWS_COLLECTION), where('restaurantId', '==', restaurantId)),
      snap =>
        onData(
          snap.docs
            .map(d => d.data() as RestaurantReview)
            .filter(r => r.status !== 'Hidden')
            .sort((a, b) => b.createdAt - a.createdAt)
        ),
      err => console.warn('Restaurant reviews listener error:', err)
    );
  } catch (e) {
    console.warn('Could not start restaurant reviews listener:', e);
    return () => {};
  }
}

/** Live reviews of ALL restaurants (admin / staff). */
export function subscribeAllRestaurantReviews(onData: (rows: RestaurantReview[]) => void): Unsubscribe {
  try {
    return onSnapshot(
      collection(db, RESTAURANT_REVIEWS_COLLECTION),
      snap => onData(snap.docs.map(d => d.data() as RestaurantReview)),
      err => console.warn('All restaurant reviews listener error:', err)
    );
  } catch (e) {
    console.warn('Could not start all restaurant reviews listener:', e);
    return () => {};
  }
}

/** Restaurant: public reply under one review. */
export async function replyToRestaurantReview(orderId: string, reply: string): Promise<void> {
  await updateDoc(doc(db, RESTAURANT_REVIEWS_COLLECTION, orderId), {
    reply: reply.trim().slice(0, 500),
    repliedAt: Date.now(),
  });
}

/** Admin / staff: publish, hide or flag a review. */
export async function setRestaurantReviewStatus(orderId: string, status: ReviewStatus): Promise<void> {
  await updateDoc(doc(db, RESTAURANT_REVIEWS_COLLECTION, orderId), { status });
}
