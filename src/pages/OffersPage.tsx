import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DashOffersCard } from '../components/game/DashOffersCard';
import { useLiveOffers } from '../services/liveOffers';
import { Offer } from '../types';
import { Tag, Copy, CheckCircle2, ChevronRight, ArrowRight, Percent, Sparkles, Clock } from 'lucide-react';
import { Button } from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import { getUsedPromoCodes } from '../services/promos';

export const OffersPage: React.FC = () => {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { offers: offersData } = useLiveOffers();

  // Codes this customer has already used are not shown any more (each code works once per customer).
  const [usedCodes, setUsedCodes] = useState<string[]>([]);
  useEffect(() => {
    if (!user) {
      setUsedCodes([]);
      return;
    }
    let alive = true;
    getUsedPromoCodes(user.id, offersData.map(o => o.code)).then(c => alive && setUsedCodes(c));
    return () => {
      alive = false;
    };
  }, [user?.id, offersData]);
  const visibleOffers = offersData.filter(o => !usedCodes.includes(o.code.toUpperCase()));

  const handleCopyCode = (code: string) => {
    try {
      navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2500);
    } catch {
      // fallback
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50/50 pt-20 pb-24">
      {/* Breadcrumb Navigation */}
      <div className="bg-white border-b border-neutral-100 py-3">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex items-center gap-1.5 text-xs text-neutral-500 font-medium">
            <Link to="/" className="hover:text-neutral-900 transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
            <span className="text-neutral-900 font-semibold">Today's Offers</span>
          </nav>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        {/* Header */}
        <div className="py-6 sm:py-8">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#FF3B14] mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FF3B14]" />
            <span>Bangladesh Deals</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#111418] tracking-tight">
            Today's Offers
          </h1>
          <p className="mt-2 text-sm sm:text-base text-neutral-500 max-w-xl">
            Save on delicious meals from top restaurants across Bangladesh with verified Foodio launch coupon codes.
          </p>
        </div>

        <div className="mb-6 max-w-xl">
          <DashOffersCard />
        </div>

        {/* Offers Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {visibleOffers.map((offer: Offer) => (
            <div
              key={offer.id}
              className="bg-white rounded-3xl border border-neutral-200/90 hover:border-orange-200 p-6 sm:p-7 shadow-xs hover:shadow-md transition-all flex flex-col justify-between relative overflow-hidden"
            >
              {/* Decorative top-right accent */}
              <div className="absolute top-0 right-0 w-28 h-28 bg-gradient-to-bl from-orange-100/50 to-transparent rounded-bl-full pointer-events-none" />

              <div>
                {/* Badge & Expiry */}
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className="bg-[#FF3B14] text-white text-xs font-extrabold px-3 py-1 rounded-xl shadow-xs">
                    {offer.badge}
                  </span>

                  <span className="flex items-center gap-1 text-[11px] font-semibold text-neutral-400">
                    <Clock className="w-3.5 h-3.5 text-neutral-400" />
                    <span>{offer.validUntil}</span>
                  </span>
                </div>

                <h3 className="text-xl font-bold text-neutral-900 leading-snug">
                  {offer.title}
                </h3>

                <p className="mt-2 text-xs sm:text-sm text-neutral-600 leading-relaxed">
                  {offer.description}
                </p>

                <div className="mt-4 pt-3 border-t border-neutral-100 text-xs text-neutral-500 space-y-1">
                  <div>
                    <span className="font-semibold text-neutral-700">Applies to:</span>{' '}
                    {offer.applicableTo}
                  </div>
                  <div>
                    <span className="font-semibold text-neutral-700">Minimum Order:</span>{' '}
                    ৳{offer.minOrder}
                  </div>
                </div>
              </div>

              {/* Code Box & Action */}
              <div className="mt-6 pt-4 border-t border-dashed border-neutral-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center justify-between w-full sm:w-auto gap-2 bg-neutral-50 border border-neutral-200 px-3 py-2 rounded-xl">
                  <div className="font-mono font-bold text-neutral-900 text-sm tracking-wider">
                    {offer.code}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(offer.code)}
                    className="p-1 text-neutral-400 hover:text-[#FF3B14] transition-colors"
                    title="Copy promo code"
                  >
                    {copiedCode === offer.code ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>

                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate('/restaurants')}
                  icon={<ArrowRight className="w-4 h-4" />}
                  iconPosition="right"
                  className="w-full sm:w-auto"
                >
                  Use Offer
                </Button>
              </div>
            </div>
          ))}
        </div>

        {visibleOffers.length === 0 && (
          <div className="text-center text-sm text-neutral-500 py-10">
            You have used all the current coupons. New offers will show up here soon!
          </div>
        )}

        {/* Demo note */}
        <div className="mt-12 text-center text-xs text-neutral-400 max-w-lg mx-auto">
          * Promotional launch discounts are demo vouchers for Foodio's Bangladesh release. All codes can be applied during checkout preview.
        </div>
      </div>
    </div>
  );
};
