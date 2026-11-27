import React, { useEffect, useState } from 'react';
import { Star, Bike, CheckCircle2 } from 'lucide-react';
import { Button } from '../common/Button';
import { useAuth } from '../../context/AuthContext';
import { getRiderReviewForOrder, submitRiderReview } from '../../services/riderReviews';
import type { Order } from '../../types';

const LABELS = ['', 'Poor', 'Not good', 'Okay', 'Good', 'Excellent'];

/** Shown after an order is delivered: the customer rates the rider (1-5 stars + optional comment). */
export const RateRiderCard: React.FC<{ order: Order }> = ({ order }) => {
  const { user, saveRiderReview } = useAuth();
  const [stars, setStars] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const riderId = order.rider?.id || '';
  const review = order.riderReview;

  // Already reviewed from another phone/browser? Pick that up.
  useEffect(() => {
    if (order.status !== 'delivered' || review || !riderId) return;
    let alive = true;
    getRiderReviewForOrder(order.id).then(r => {
      if (alive && r) saveRiderReview(order.id, { rating: r.rating, comment: r.comment, createdAt: r.createdAt });
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order.id, order.status, riderId]);

  if (order.status !== 'delivered' || !order.rider || !riderId) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (stars < 1) {
      setError('Please tap a star rating first.');
      return;
    }
    if (!user) {
      setError('Please log in to review your rider.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await submitRiderReview({
        orderId: order.id,
        riderId,
        riderName: order.rider!.name,
        customerId: user.id,
        customerName: user.name || order.deliveryAddress.customerName,
        restaurantName: order.restaurantName,
        rating: stars,
        comment,
      });
      saveRiderReview(order.id, { rating: stars, comment: comment.trim(), createdAt: Date.now() });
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

  if (review) {
    return (
      <div className="bg-white rounded-3xl p-6 border border-emerald-200 shadow-xs space-y-3">
        <div className="flex items-center gap-2 font-bold text-sm text-emerald-700">
          <CheckCircle2 className="w-4 h-4" />
          <span>Thanks for rating {order.rider.name}!</span>
        </div>
        <div className="flex items-center gap-0.5" aria-label={`${review.rating} out of 5 stars`}>
          {[1, 2, 3, 4, 5].map(n => (
            <Star key={n} className={`w-5 h-5 ${n <= review.rating ? 'fill-amber-400 text-amber-400' : 'text-neutral-300'}`} />
          ))}
        </div>
        {review.comment && <p className="text-xs text-neutral-600 italic">"{review.comment}"</p>}
      </div>
    );
  }

  const shown = hover || stars;
  return (
    <form onSubmit={submit} className="bg-white rounded-3xl p-6 border border-neutral-200/90 shadow-xs space-y-4">
      <div className="flex items-center gap-2 font-bold text-sm text-neutral-900">
        <Bike className="w-4 h-4 text-[#FF3B14]" />
        <span>How was your delivery by {order.rider.name}?</span>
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
        placeholder="Anything to add? (optional)"
        className="w-full px-3.5 py-2 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14] resize-none"
      />

      {error && <p className="text-xs text-red-600 font-semibold">{error}</p>}

      <Button type="submit" variant="primary" size="sm" disabled={busy}>
        {busy ? 'Sending...' : 'Submit rider review'}
      </Button>
    </form>
  );
};
