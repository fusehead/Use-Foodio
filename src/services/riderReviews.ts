/**
 * Rider reviews (customer -> rider), Firestore collection `riderReviews/{orderId}`.
 *
 * One review per delivered order (document id = order id, create-only: it cannot be edited or
 * deleted by the customer). A rider's rating is NOT stored on the rider profile; it is always the
 * average of that rider's reviews, so it starts at 0 and nobody can fake it from a browser.
 */
import { collection, doc, getDoc, onSnapshot, query, setDoc, where, Unsubscribe } from 'firebase/firestore';
import { db } from './firebase';

export const RIDER_REVIEWS_COLLECTION = 'riderReviews';

export interface RiderReview {
  orderId: string;
  riderId: string;
  riderName: string;
  customerId: string;
  customerName: string;
  restaurantName?: string;
  rating: number; // 1..5
  comment: string;
  createdAt: number;
}

export interface RatingSummary {
  rating: number; // average, 1 decimal. 0 when there are no reviews yet
  count: number;
}

export function summarizeReviews(reviews: Pick<RiderReview, 'rating'>[]): RatingSummary {
  if (!reviews.length) return { rating: 0, count: 0 };
  const sum = reviews.reduce((a, r) => a + (Number(r.rating) || 0), 0);
  return { rating: Math.round((sum / reviews.length) * 10) / 10, count: reviews.length };
}

export async function submitRiderReview(review: Omit<RiderReview, 'createdAt'>): Promise<void> {
  const rating = Math.round(review.rating);
  if (!review.riderId) throw new Error('This order has no rider to review yet.');
  if (rating < 1 || rating > 5) throw new Error('Please pick 1 to 5 stars.');
  await setDoc(doc(db, RIDER_REVIEWS_COLLECTION, review.orderId), {
    ...review,
    rating,
    comment: (review.comment || '').trim().slice(0, 500),
    createdAt: Date.now(),
  });
}

/** Has this order already been reviewed (e.g. from another device)? */
export async function getRiderReviewForOrder(orderId: string): Promise<RiderReview | null> {
  try {
    const snap = await getDoc(doc(db, RIDER_REVIEWS_COLLECTION, orderId));
    return snap.exists() ? (snap.data() as RiderReview) : null;
  } catch {
    return null;
  }
}

/** Live reviews of ONE rider (rider portal). */
export function subscribeRiderReviews(riderId: string, onData: (reviews: RiderReview[]) => void): Unsubscribe {
  try {
    const q = query(collection(db, RIDER_REVIEWS_COLLECTION), where('riderId', '==', riderId));
    return onSnapshot(
      q,
      snap => onData(snap.docs.map(d => d.data() as RiderReview)),
      err => console.warn('Rider reviews listener error:', err)
    );
  } catch (e) {
    console.warn('Could not start rider reviews listener:', e);
    return () => {};
  }
}

/** Live reviews of ALL riders (admin). */
export function subscribeAllRiderReviews(onData: (reviews: RiderReview[]) => void): Unsubscribe {
  try {
    return onSnapshot(
      collection(db, RIDER_REVIEWS_COLLECTION),
      snap => onData(snap.docs.map(d => d.data() as RiderReview)),
      err => console.warn('All rider reviews listener error:', err)
    );
  } catch (e) {
    console.warn('Could not start rider reviews listener:', e);
    return () => {};
  }
}
