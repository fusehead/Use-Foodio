import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Tag, Copy, CheckCircle2, Clock, Percent, Bike, BadgeDollarSign, Sparkles } from 'lucide-react';
import { DashOffersCard } from '../components/game/DashOffersCard';
import { useLiveOffers } from '../services/liveOffers';
import { Offer } from '../types';
import { useAuth } from '../context/AuthContext';
import { getUsedPromoCodes } from '../services/promos';

const GRADIENTS = [
  'from-[#FF7A00] to-[#FF3B14]',
  'from-[#111418] to-[#3b2a22]',
  'from-[#FF3B14] to-[#c2185b]',
  'from-[#0f766e] to-[#16a34a]',
];

const OfferIcon: React.FC<{ type: Offer['type'] }> = ({ type }) => {
  const cls = 'w-6 h-6';
  if (type === 'free_delivery') return <Bike className={cls} />;
  if (type === 'flat') return <BadgeDollarSign className={cls} />;
  return <Percent className={cls} />;
};

/** App-style offers screen (customer Android app). The website keeps OffersPage. */
export const AppOffersPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { offers: offersData } = useLiveOffers();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [usedCodes, setUsedCodes] = useState<string[]>([]);

  // Codes this customer already used are hidden (each code works once per customer)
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

  const copy = (code: string) => {
    try {
      navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2200);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="pb-6 bg-neutral-50 min-h-screen">
      {/* ---------- Header ---------- */}
      <div
        className="bg-gradient-to-br from-[#FF7A00] to-[#FF3B14] rounded-b-[2rem] px-4 pb-6 shadow-lg shadow-orange-500/20"
        style={{ paddingTop: 'calc(var(--sat) + 18px)' }}
      >
        <p className="text-white/80 text-[11px] font-semibold flex items-center gap-1">
          <Sparkles className="w-3 h-3" /> Bangladesh deals
        </p>
        <h1 className="mt-1 text-white text-[26px] leading-tight font-extrabold tracking-tight">Today's Offers</h1>
        <p className="mt-1 text-white/85 text-sm">Tap a code to copy it, then use it at checkout.</p>
        <div className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/20 text-white text-xs font-bold">
          <Tag className="w-3.5 h-3.5" />
          {visibleOffers.length} {visibleOffers.length === 1 ? 'offer' : 'offers'} available
        </div>
      </div>

      {/* ---------- Offer tickets ---------- */}
      <div className="mt-5 px-4 space-y-4">
        <DashOffersCard />
        {visibleOffers.map((o, i) => (
          <div key={o.id} className="app-fade-up rounded-3xl overflow-hidden bg-white shadow-sm border border-neutral-100">
            {/* coloured top */}
            <div className={`relative p-4 text-white bg-gradient-to-br ${GRADIENTS[i % GRADIENTS.length]} overflow-hidden`}>
              <span className="absolute -right-6 -bottom-10 w-32 h-32 rounded-full bg-white/10" />
              <div className="flex items-start justify-between gap-3 relative">
                <div className="min-w-0">
                  <span className="inline-block px-2.5 py-1 rounded-full bg-white/20 text-[11px] font-extrabold">{o.badge}</span>
                  <h3 className="mt-2 text-lg font-extrabold leading-snug">{o.title}</h3>
                  <p className="text-xs text-white/85 mt-0.5">{o.discount}</p>
                </div>
                <span className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
                  <OfferIcon type={o.type} />
                </span>
              </div>
            </div>

            {/* ticket notch divider */}
            <div className="relative h-0">
              <span className="absolute -left-3 -top-3 w-6 h-6 rounded-full bg-neutral-50" />
              <span className="absolute -right-3 -top-3 w-6 h-6 rounded-full bg-neutral-50" />
              <div className="mx-5 border-t border-dashed border-neutral-200" />
            </div>

            {/* details */}
            <div className="p-4 pt-5">
              <p className="text-xs text-neutral-600 leading-relaxed">{o.description}</p>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-neutral-500">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#FF3B14]" /> {o.validUntil}
                </span>
                <span>Min order ৳{o.minOrder}</span>
              </div>
              <p className="mt-1 text-[11px] text-neutral-400 truncate">{o.applicableTo}</p>

              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => copy(o.code)}
                  className="flex-1 min-w-0 h-11 px-3 rounded-xl bg-orange-50 border border-dashed border-[#FF3B14]/40 flex items-center justify-between gap-2 active:bg-orange-100"
                  aria-label={`Copy code ${o.code}`}
                >
                  <span className="font-mono font-black text-sm tracking-wider text-neutral-900 truncate">{o.code}</span>
                  {copiedCode === o.code ? (
                    <span className="flex items-center gap-1 text-[11px] font-extrabold text-emerald-600 shrink-0">
                      <CheckCircle2 className="w-4 h-4" /> Copied
                    </span>
                  ) : (
                    <Copy className="w-4 h-4 text-[#FF3B14] shrink-0" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/restaurants')}
                  className="h-11 px-5 rounded-xl bg-[#FF3B14] text-white text-sm font-extrabold shadow-md shadow-orange-500/25 active:scale-95 transition-transform shrink-0"
                >
                  Use
                </button>
              </div>
            </div>
          </div>
        ))}

        {visibleOffers.length === 0 && (
          <div className="bg-white rounded-3xl border border-neutral-100 p-8 text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-orange-50 text-[#FF3B14] flex items-center justify-center">
              <Tag className="w-7 h-7" />
            </div>
            <p className="mt-3 font-extrabold text-neutral-900">You've used all current coupons</p>
            <p className="text-sm text-neutral-500 mt-1">New offers will show up here soon.</p>
          </div>
        )}
      </div>
    </div>
  );
};
