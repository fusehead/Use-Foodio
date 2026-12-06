import React, { useState } from 'react';
import { PartnerLayout } from '../../components/partner/PartnerLayout';
import { usePartner } from '../../context/PartnerContext';
import { Button } from '../../components/common/Button';
import { Star, MessageSquare, CheckCircle2, CornerDownRight } from 'lucide-react';
import { PartnerReview } from '../../types';

export const PartnerReviewsPage: React.FC = () => {
  const { reviews, replyToReview } = usePartner();

  const [selectedReview, setSelectedReview] = useState<PartnerReview | null>(null);
  const [replyText, setReplyText] = useState('');
  const [toast, setToast] = useState(false);

  const totalReviews = reviews.length;
  const rating5 = reviews.filter(r => r.rating === 5).length;
  const rating4 = reviews.filter(r => r.rating === 4).length;
  const rating3 = reviews.filter(r => r.rating === 3).length;
  const rating2 = reviews.filter(r => r.rating === 2).length;
  const rating1 = reviews.filter(r => r.rating === 1).length;

  const handleOpenReply = (review: PartnerReview) => {
    setSelectedReview(review);
    setReplyText(review.reply || '');
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReview || !replyText.trim()) return;

    replyToReview(selectedReview.id, replyText.trim());
    setSelectedReview(null);
    setReplyText('');
    setToast(true);
    setTimeout(() => setToast(false), 2500);
  };

  return (
    <PartnerLayout>
      <div className="space-y-6 max-w-4xl mx-auto animate-fadeIn">
        {toast && (
          <div className="fixed bottom-6 right-6 z-50 bg-[#111418] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-bold animate-slideUp">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Response posted to customer review.</span>
          </div>
        )}

        <div>
          <h1 className="text-xl sm:text-2xl font-black text-neutral-900">
            Customer Reviews
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 mt-1">
            Ratings and feedback from verified food orders delivered in Bangladesh.
          </p>
        </div>

        {/* Section 36: Rating Overview & Breakdown */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          {/* Left score (4 cols) */}
          <div className="md:col-span-4 text-center md:border-r md:border-neutral-100 pr-0 md:pr-6 space-y-2">
            <div className="text-5xl font-extrabold text-neutral-900 font-mono">
              4.8
            </div>
            <div className="flex items-center justify-center gap-1 text-amber-500">
              {[1, 2, 3, 4, 5].map(s => (
                <Star key={s} className="w-5 h-5 fill-amber-500" />
              ))}
            </div>
            <p className="text-xs text-neutral-500 font-medium">
              Based on 312 customer ratings
            </p>
          </div>

          {/* Right breakdown (8 cols) */}
          <div className="md:col-span-8 space-y-2 text-xs">
            {[
              { stars: 5, count: rating5, pct: Math.round((rating5 / totalReviews) * 100) },
              { stars: 4, count: rating4, pct: Math.round((rating4 / totalReviews) * 100) },
              { stars: 3, count: rating3, pct: Math.round((rating3 / totalReviews) * 100) },
              { stars: 2, count: rating2, pct: Math.round((rating2 / totalReviews) * 100) },
              { stars: 1, count: rating1, pct: Math.round((rating1 / totalReviews) * 100) },
            ].map(row => (
              <div key={row.stars} className="flex items-center gap-3">
                <span className="w-12 font-bold text-neutral-700 flex items-center gap-1">
                  <span>{row.stars}</span>
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                </span>
                <div className="flex-1 h-2 rounded-full bg-neutral-100 overflow-hidden">
                  <div
                    style={{ width: `${row.pct}%` }}
                    className="h-full bg-amber-500 rounded-full"
                  />
                </div>
                <span className="w-8 text-right font-medium text-neutral-400 text-[11px]">
                  {row.count}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Reviews List */}
        <div className="space-y-4">
          {reviews.map(review => (
            <div
              key={review.id}
              className="bg-white rounded-3xl p-6 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <strong className="text-sm font-bold text-neutral-900">
                      {review.customerName}
                    </strong>
                    <span className="text-[11px] font-semibold text-neutral-400">
                      • {review.createdAt}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 text-amber-500 mt-1">
                    {[1, 2, 3, 4, 5].map(s => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= review.rating ? 'fill-amber-500' : 'text-neutral-200'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <span className="px-2.5 py-1 rounded-full bg-orange-50 text-[#FF3B14] font-bold text-[11px]">
                  {review.foodItem}
                </span>
              </div>

              <p className="text-xs text-neutral-700 leading-relaxed">
                "{review.comment}"
              </p>

              {/* Partner Reply if available */}
              {review.reply && (
                <div className="bg-neutral-50 rounded-2xl p-4 border border-neutral-100 flex items-start gap-2.5 text-xs">
                  <CornerDownRight className="w-4 h-4 text-[#FF3B14] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-neutral-900 block mb-0.5">
                      Your Kitchen Response:
                    </span>
                    <p className="text-neutral-600">{review.reply}</p>
                  </div>
                </div>
              )}

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => handleOpenReply(review)}
                  className="text-xs font-bold text-[#FF3B14] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>{review.reply ? 'Edit Response' : 'Reply to Customer'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Review Reply Modal (Section 37) */}
      {selectedReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-neutral-200 space-y-4 animate-scaleIn">
            <div>
              <h3 className="font-extrabold text-base text-neutral-900">
                Reply to {selectedReview.customerName}
              </h3>
              <p className="text-xs text-neutral-500 mt-0.5">
                Regarding order review for <strong>{selectedReview.foodItem}</strong>.
              </p>
            </div>

            <form onSubmit={handleSendReply} className="space-y-4 text-xs">
              <textarea
                rows={4}
                required
                value={replyText}
                onChange={e => setReplyText(e.target.value)}
                placeholder="Write your polite and appreciative kitchen response..."
                className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
              />

              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedReview(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                >
                  Post Reply
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PartnerLayout>
  );
};
