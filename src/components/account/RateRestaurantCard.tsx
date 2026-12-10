import React, { useEffect, useState } from 'react';
import { Star, Store, CheckCircle2 } from 'lucide-react';
import { Button } from '../common/Button';
import { useAuth } from '../../context/AuthContext';
import { getRestaurantReviewForOrder, submitRestaurantReview, RestaurantReview } from '../../services/restaurantReviews';
import type { Order } from '../../types';

const LABELS = ['', 'Poor', 'Not good', 'Okay', 'Good', 'Excellent'];

/** Shown after an order is delivered: the customer rates the food / restaurant (1-5 stars + optional comment). */
export const RateRestaurantCard: React.FC<{ order: Order }> = ({ order }) => {
  const { user } = useAuth();
  const [stars, setStars] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<RestaurantReview | null>(null);
  const [checked, setChecked] = useState(false);

  const delivered = order.status === 'delivered';

  // Already reviewed (this or another phone / browser)?
  useEffect(() => {
    if (!delivered || !order.restaurantId) return;
    let alive = true;
    getRestaurantReviewForOrder(order.id).then(r => {
      if (!alive) return;
      if (r) setDone(r);
      setChecked(true);
    });
    return () => {
      alive = false;
    };
  }, [order.id, delivered, order.restaurantId]);

  if (!delivered || !order.restaurantId || !checked) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (stars < 1) {
      setError('Please tap a star rating first.');
      return;
    }
    if (!user) {
      setError('Please log in to review the restaurant.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const review = {
        orderId: order.id,
        restaurantId: order.restaurantId,
        restaurantName: order.restaurantName,
        customerId: user.id,
        customerName: user.name || order.deliveryAddress.customerName,
        rating: stars,
        comment,
        foodItem: order.items[0]?.item?.name,
      };
      await submitRestaurantReview(review);
      setDone({ ...review, comment: comment.trim(), createdAt: Date.now() });
    } catch (err: any) {
      setError(
        err?.code === 'permission-denied'
          ? 'This order has already been reviewed, or you are not logged in.'
          : err?.message || 'Could not send your review. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="bg-white rounded-3xl p-6 border border-emerald-200 shadow-xs space-y-3">
        <div className="flex items-center gap-2 font-bold text-sm text-emerald-700">
          <CheckCircle2 className="w-4 h-4" />
          <span>Thanks for rating {order.restaurantName}!</span>
        </div>
        <div className="flex items-center gap-0.5" aria-label={`${done.rating} out of 5 stars`}>
          {[1, 2, 3, 4, 5].map(n => (
            <Star key={n} className={`w-5 h-5 ${n <= done.rating ? 'fill-amber-400 text-amber-400' : 'text-neutral-300'}`} />
          ))}
        </div>
        {done.comment && <p className="text-xs text-neutral-600 italic">"{done.comment}"</p>}
        {done.reply && (
          <p className="text-xs text-neutral-700 bg-neutral-50 border border-neutral-200 rounded-xl p-3">
            <strong>{order.restaurantName} replied:</strong> {done.reply}
          </p>
        )}
      </div>
    );
  }

  const shown = hover || stars;
  return (
    <form onSubmit={submit} className="bg-white rounded-3xl p-6 border border-neutral-200/90 shadow-xs space-y-4">
      <div className="flex items-center gap-2 font-bold text-sm text-neutral-900">
        <Store className="w-4 h-4 text-[#FF3B14]" />
        <span>How was the food from {order.restaurantName}?</span>
      </div>

      <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map(n => (
          <button
            key={n}
            type="button"
            onClick={() => setStars(n)}
            onMouseEnter={() => setHover(n)}
            aria-label={`${n} star${n > 1 ? 's' : ''}`}
            className="p-1 cursor-pointer"
          >
            <Star className={`w-8 h-8 transition-colors ${n <= shown ? 'fill-amber-400 text-amber-400' : 'text-neutral-300'}`} />
          </button>
        ))}
        {shown > 0 && <span className="ml-2 text-xs font-bold text-neutral-600">{LABELS[shown]}</span>}
      </div>

      <textarea
        value={comment}
        onChange={e => setComment(e.target.value)}
        maxLength={500}
        rows={3}
        placeholder="Tell others about the food (optional)"
        className="w-full px-3.5 py-2 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14] resize-none"
      />

      {error && <p className="text-xs text-red-600 font-semibold">{error}</p>}

      <Button type="submit" variant="primary" size="sm" disabled={busy}>
        {busy ? 'Sending...' : 'Submit restaurant review'}
      </Button>
    </form>
  );
};
