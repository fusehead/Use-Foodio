import React, { useState } from 'react';
import { useAdmin } from '../../context/AdminContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AdminStatusBadge } from '../../components/admin/AdminStatusBadge';
import { ConfirmModal } from '../../components/admin/AdminModals';
import {
  Star,
  Search,
  Filter,
  Eye,
  EyeOff,
  Flag,
  CheckCircle,
  MessageSquare,
  Store,
  User,
  AlertTriangle,
} from 'lucide-react';

export const AdminReviewsPage: React.FC = () => {
  const { reviews, moderateReview, restaurants } = useAdmin();

  const [search, setSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [restaurantFilter, setRestaurantFilter] = useState('ALL');

  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    reviewId: string;
    action: 'Published' | 'Hidden' | 'Flagged';
    customerName: string;
  }>({
    isOpen: false,
    reviewId: '',
    action: 'Published',
    customerName: '',
  });

  const filtered = reviews.filter(r => {
    const matchesSearch =
      r.customerName.toLowerCase().includes(search.toLowerCase()) ||
      r.restaurantName.toLowerCase().includes(search.toLowerCase()) ||
      r.comment.toLowerCase().includes(search.toLowerCase());

    const matchesRating = ratingFilter === 'ALL' || r.rating.toString() === ratingFilter;
    const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;
    const matchesRest = restaurantFilter === 'ALL' || r.restaurantName === restaurantFilter;

    return matchesSearch && matchesRating && matchesStatus && matchesRest;
  });

  const handleOpenModeration = (reviewId: string, action: 'Published' | 'Hidden' | 'Flagged', customerName: string) => {
    setModalState({
      isOpen: true,
      reviewId,
      action,
      customerName,
    });
  };

  const handleConfirmModeration = () => {
    moderateReview(modalState.reviewId, modalState.action);
    setModalState(prev => ({ ...prev, isOpen: false }));
  };

  const totalReviews = reviews.length;
  const avgRating = (reviews.reduce((acc, r) => acc + r.rating, 0) / (totalReviews || 1)).toFixed(1);
  const flaggedCount = reviews.filter(r => r.status === 'Flagged').length;
  const hiddenCount = reviews.filter(r => r.status === 'Hidden').length;

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-black text-white">Reviews & Feedback Moderation</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                Content Quality
              </span>
            </div>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Monitor customer ratings, moderate inappropriate content, flag policy violations, and safeguard merchant reputations.
            </p>
          </div>

          <div className="px-3.5 py-1.5 bg-neutral-900 border border-neutral-800 rounded-xl text-xs font-bold text-neutral-300">
            Average Platform Rating: <strong className="text-amber-400">★ {avgRating}</strong>
          </div>
        </div>

        {/* Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Total Feedback</span>
              <MessageSquare className="w-4 h-4 text-[#FF3B14]" />
            </div>
            <p className="text-2xl font-black text-white">{totalReviews}</p>
            <span className="text-[10px] text-neutral-400">Customer verified ratings</span>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Average Score</span>
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
            </div>
            <p className="text-2xl font-black text-amber-400">★ {avgRating}</p>
            <span className="text-[10px] text-neutral-400">Out of 5.0 stars</span>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Flagged Reviews</span>
              <Flag className="w-4 h-4 text-rose-400" />
            </div>
            <p className="text-2xl font-black text-rose-400">{flaggedCount}</p>
            <span className="text-[10px] text-neutral-400">Needs review verification</span>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Hidden Content</span>
              <EyeOff className="w-4 h-4 text-neutral-400" />
            </div>
            <p className="text-2xl font-black text-neutral-400">{hiddenCount}</p>
            <span className="text-[10px] text-neutral-400">Suppressed from public page</span>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search comments, customer, restaurant..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
            />
          </div>

          <div>
            <select
              value={ratingFilter}
              onChange={e => setRatingFilter(e.target.value)}
              className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
            >
              <option value="ALL">All Star Ratings</option>
              <option value="5">5 Stars ★★★★★</option>
              <option value="4">4 Stars ★★★★☆</option>
              <option value="3">3 Stars ★★★☆☆</option>
              <option value="2">2 Stars ★★☆☆☆</option>
              <option value="1">1 Star ★☆☆☆☆</option>
            </select>
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
            >
              <option value="ALL">All Moderation Statuses</option>
              <option value="Published">Published (Public)</option>
              <option value="Hidden">Hidden</option>
              <option value="Flagged">Flagged</option>
            </select>
          </div>

          <div>
            <select
              value={restaurantFilter}
              onChange={e => setRestaurantFilter(e.target.value)}
              className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
            >
              <option value="ALL">All Restaurants</option>
              {restaurants.slice(0, 10).map(r => (
                <option key={r.id} value={r.name}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Reviews List */}
        <div className="space-y-3">
          {filtered.length === 0 ? (
            <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-12 text-center text-xs text-neutral-500">
              No customer reviews match your active filter criteria.
            </div>
          ) : (
            filtered.map(r => {
              const isHidden = r.status === 'Hidden';
              const isFlagged = r.status === 'Flagged';

              return (
                <div
                  key={r.id}
                  className={`bg-neutral-900 border rounded-2xl p-4 sm:p-5 transition-all space-y-3 ${
                    isFlagged
                      ? 'border-rose-500/40 bg-rose-500/5'
                      : isHidden
                      ? 'border-neutral-800 opacity-60'
                      : 'border-neutral-800 hover:border-neutral-700'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-neutral-800 flex items-center justify-center font-bold text-white text-xs">
                        {r.customerName.charAt(0)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold text-white">{r.customerName}</h4>
                          <span className="text-[10px] text-neutral-500">• {r.date}</span>
                        </div>
                        <p className="text-[11px] text-neutral-400 flex items-center gap-1 mt-0.5">
                          Reviewed: <strong className="text-neutral-200">{r.restaurantName}</strong>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-start sm:self-auto">
                      <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-400/10 border border-amber-400/20 text-amber-400 text-xs font-bold">
                        <Star className="w-3.5 h-3.5 fill-amber-400" />
                        <span>{r.rating}.0</span>
                      </div>

                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                          r.status === 'Published'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            : r.status === 'Hidden'
                            ? 'bg-neutral-800 text-neutral-400 border-neutral-700'
                            : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                        }`}
                      >
                        {r.status}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-neutral-300 leading-relaxed bg-neutral-950/60 p-3 rounded-xl border border-neutral-800/80">
                    "{r.comment}"
                  </p>

                  {/* Actions Toolbar */}
                  <div className="flex items-center justify-between pt-2 border-t border-neutral-800/80 text-xs">
                    <span className="text-[10px] text-neutral-500 font-mono">
                      Ref Order: #{r.orderId}
                    </span>

                    <div className="flex items-center gap-2">
                      {r.status !== 'Published' && (
                        <button
                          type="button"
                          onClick={() => handleOpenModeration(r.id, 'Published', r.customerName)}
                          className="px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/25 text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1"
                        >
                          <CheckCircle className="w-3 h-3" /> Restore Public
                        </button>
                      )}

                      {r.status !== 'Hidden' && (
                        <button
                          type="button"
                          onClick={() => handleOpenModeration(r.id, 'Hidden', r.customerName)}
                          className="px-2.5 py-1 rounded-xl bg-neutral-800 hover:bg-neutral-750 text-neutral-300 text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1"
                        >
                          <EyeOff className="w-3 h-3" /> Hide Review
                        </button>
                      )}

                      {r.status !== 'Flagged' && (
                        <button
                          type="button"
                          onClick={() => handleOpenModeration(r.id, 'Flagged', r.customerName)}
                          className="px-2.5 py-1 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 hover:bg-rose-500/25 text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1"
                        >
                          <Flag className="w-3 h-3" /> Flag Violation
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={modalState.isOpen}
        title="Moderation Confirmation"
        message={`Are you sure you want to change the status of this review by ${modalState.customerName} to "${modalState.action}"?`}
        confirmLabel={`Set to ${modalState.action}`}
        confirmVariant={modalState.action === 'Flagged' ? 'danger' : 'primary'}
        onConfirm={handleConfirmModeration}
        onCancel={() => setModalState(prev => ({ ...prev, isOpen: false }))}
      />
    </AdminLayout>
  );
};
