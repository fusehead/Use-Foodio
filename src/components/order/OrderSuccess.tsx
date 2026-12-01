import React, { useMemo, useState } from 'react';
import { Bike, Check, ChevronDown, Clock, Home, MapPin, ReceiptText, Store, Wallet } from 'lucide-react';
import { IS_APP } from '../../appMode';

export interface OrderSuccessData {
  orderId: string;
  customerName?: string;
  restaurantName?: string;
  items: Array<{ quantity: number; item: { id: string; name: string; price: number } }>;
  paymentMethod: string;
  total: number;
  address?: string;
  area?: string;
  createdAt?: string;
}

const CONFETTI = ['#FF3B14', '#FF7A00', '#FFC53D', '#22C55E', '#38BDF8', '#A855F7', '#FFFFFF'];

const Confetti: React.FC = () => {
  // Deterministic pseudo-random pieces (no Math.random in render, so it never re-shuffles)
  const pieces = useMemo(
    () =>
      Array.from({ length: 34 }, (_, i) => {
        const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
        return {
          left: `${Math.round(r(1) * 100)}%`,
          color: CONFETTI[i % CONFETTI.length],
          dx: `${Math.round((r(2) - 0.5) * 120)}px`,
          rot: `${Math.round(360 + r(3) * 720)}deg`,
          dur: `${(2.6 + r(4) * 1.6).toFixed(2)}s`,
          delay: `${(r(5) * 0.7).toFixed(2)}s`,
          round: i % 3 === 0,
        };
      }),
    []
  );
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="fd-confetti"
          style={
            {
              left: p.left,
              background: p.color,
              borderRadius: p.round ? '999px' : '2px',
              width: p.round ? 8 : 7,
              height: p.round ? 8 : 13,
              '--fd-dx': p.dx,
              '--fd-rot': p.rot,
              '--fd-dur': p.dur,
              '--fd-delay': p.delay,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};

const STEPS = ['Placed', 'Preparing', 'On the way', 'Delivered'];

export const OrderSuccess: React.FC<{
  data: OrderSuccessData;
  onTrack: () => void;
  onDetails: () => void;
  onHome: () => void;
}> = ({ data, onTrack, onDetails, onHome }) => {
  const [open, setOpen] = useState(false);
  const cod = data.paymentMethod === 'cod';
  const dishCount = data.items.reduce((s, i) => s + i.quantity, 0);

  return (
    <div
      className={
        IS_APP
          ? 'fixed inset-0 z-50 overflow-y-auto bg-neutral-50'
          : 'min-h-screen bg-neutral-50 pt-16'
      }
    >
      {/* ---------- Hero ---------- */}
      <div
        className="relative overflow-hidden bg-gradient-to-br from-[#FF3B14] via-[#FF5A0F] to-[#FF7A00] text-white text-center px-6 pb-16"
        style={{ paddingTop: IS_APP ? 'calc(var(--sat) + 44px)' : '44px' }}
      >
        <Confetti />
        <div className="absolute -right-16 -top-16 w-56 h-56 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
        <div className="absolute -left-20 bottom-0 w-60 h-60 rounded-full bg-black/10 blur-3xl" aria-hidden="true" />

        {/* Animated check */}
        <div className="relative mx-auto w-28 h-28 flex items-center justify-center">
          <span className="fd-ring absolute inset-3 rounded-full bg-white/40" aria-hidden="true" />
          <span className="fd-ring absolute inset-3 rounded-full bg-white/30" style={{ animationDelay: '.9s' }} aria-hidden="true" />
          <div className="fd-pop relative w-24 h-24 rounded-full bg-white shadow-[0_14px_40px_rgba(120,30,0,.35)] flex items-center justify-center">
            <svg viewBox="0 0 52 52" className="w-12 h-12" fill="none" aria-hidden="true">
              <path
                className="fd-check-path"
                d="M14 27.5 L22.5 36 L38.5 17"
                stroke="#16A34A"
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>

        <h1 className="fd-rise mt-5 text-[28px] leading-tight font-black tracking-tight" style={{ animationDelay: '.55s' }}>
          Order placed!
        </h1>
        <p className="fd-rise mt-1.5 text-sm text-white/90 max-w-xs mx-auto" style={{ animationDelay: '.65s' }}>
          {data.customerName ? `Thanks ${data.customerName.split(' ')[0]}! ` : ''}
          <strong className="font-extrabold">{data.restaurantName || 'The restaurant'}</strong> has received your order.
        </p>
        <div
          className="fd-rise mt-4 inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm border border-white/30 rounded-full px-4 py-1.5 text-xs font-bold"
          style={{ animationDelay: '.75s' }}
        >
          <ReceiptText className="w-3.5 h-3.5" />
          Order #{data.orderId}
        </div>
      </div>

      {/* ---------- Cards ---------- */}
      <div className="relative -mt-9 max-w-md mx-auto px-4 space-y-3.5 pb-44">
        {/* ETA + moving rider */}
        <div className="fd-rise bg-white rounded-3xl p-5 shadow-[0_10px_30px_rgba(17,20,24,.08)] border border-neutral-100" style={{ animationDelay: '.8s' }}>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[10px] font-extrabold uppercase tracking-widest text-neutral-400 flex items-center gap-1">
                <Clock className="w-3 h-3" /> Estimated delivery
              </div>
              <div className="text-2xl font-black text-neutral-900 mt-0.5">25–35 <span className="text-sm font-bold text-neutral-500">min</span></div>
            </div>
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-full px-2.5 py-1">
              {cod ? 'Cash on delivery' : 'Paid online'}
            </span>
          </div>

          <div className="relative mt-6 mb-1 flex items-center justify-between px-1">
            <div className="w-9 h-9 rounded-xl bg-orange-50 text-[#FF3B14] flex items-center justify-center z-10"><Store className="w-4 h-4" /></div>
            <div className="absolute left-10 right-10 top-1/2 border-t-2 border-dashed border-neutral-200" />
            <div className="absolute left-10 right-10 top-1/2">
              <span className="fd-ride text-xl" aria-hidden="true"><span className="fd-bob inline-block">🛵</span></span>
            </div>
            <div className="w-9 h-9 rounded-xl bg-neutral-900 text-white flex items-center justify-center z-10"><Home className="w-4 h-4" /></div>
          </div>
          {data.address && (
            <div className="mt-4 flex items-start gap-2 text-xs text-neutral-500">
              <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-neutral-400" />
              <span className="min-w-0 break-words">{data.address}{data.area ? `, ${data.area}` : ''}</span>
            </div>
          )}
        </div>

        {/* Mini progress */}
        <div className="fd-rise bg-white rounded-3xl px-5 py-5 shadow-[0_6px_20px_rgba(17,20,24,.05)] border border-neutral-100" style={{ animationDelay: '.9s' }}>
          <div className="flex items-start">
            {STEPS.map((label, i) => {
              const done = i === 0;
              const active = i === 1;
              return (
                <React.Fragment key={label}>
                  <div className="flex flex-col items-center w-14 shrink-0">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-black transition-all ${
                        done
                          ? 'bg-emerald-500 text-white'
                          : active
                          ? 'bg-[#FF3B14] text-white ring-4 ring-orange-100'
                          : 'bg-neutral-100 text-neutral-400'
                      }`}
                    >
                      {done ? <Check className="w-4 h-4" /> : active ? <span className="w-2.5 h-2.5 rounded-full bg-white animate-pulse" /> : i === 2 ? <Bike className="w-4 h-4" /> : <Check className="w-4 h-4" />}
                    </div>
                    <span className={`mt-1.5 text-[10px] text-center leading-tight ${active ? 'font-extrabold text-[#FF3B14]' : done ? 'font-bold text-neutral-800' : 'font-medium text-neutral-400'}`}>
                      {label}
                    </span>
                  </div>
                  {i < STEPS.length - 1 && (
                    <div className="flex-1 h-0.5 mt-4 rounded-full bg-neutral-200 overflow-hidden">
                      <div className={`h-full ${i === 0 ? 'w-full bg-emerald-400' : 'w-0'}`} />
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Summary */}
        <div className="fd-rise bg-white rounded-3xl shadow-[0_6px_20px_rgba(17,20,24,.05)] border border-neutral-100 overflow-hidden" style={{ animationDelay: '1s' }}>
          <button
            type="button"
            onClick={() => setOpen(o => !o)}
            className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left"
            aria-expanded={open}
          >
            <div>
              <div className="text-sm font-extrabold text-neutral-900">{dishCount} {dishCount === 1 ? 'item' : 'items'}</div>
              <div className="text-[11px] text-neutral-500 flex items-center gap-1 mt-0.5"><Wallet className="w-3 h-3" /> {cod ? 'Pay at the door' : 'Already paid'}</div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-black text-[#FF3B14] tabular-nums">৳{data.total}</span>
              <ChevronDown className={`w-4 h-4 text-neutral-400 transition-transform ${open ? 'rotate-180' : ''}`} />
            </div>
          </button>
          {open && (
            <ul className="px-5 pb-4 pt-1 space-y-2 border-t border-neutral-100 text-xs">
              {data.items.map(ci => (
                <li key={ci.item.id} className="flex justify-between gap-3 text-neutral-600 pt-2">
                  <span className="min-w-0 truncate"><b className="text-neutral-900">{ci.quantity}×</b> {ci.item.name}</span>
                  <span className="font-bold text-neutral-900 tabular-nums shrink-0">৳{ci.item.price * ci.quantity}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* ---------- Actions ---------- */}
      <div
        className={`${IS_APP ? 'fixed' : 'sticky'} bottom-0 left-0 right-0 z-10 bg-white/95 backdrop-blur-md border-t border-neutral-200/70 px-4 pt-3 shadow-[0_-8px_24px_rgba(0,0,0,.06)]`}
        style={{ paddingBottom: 'calc(var(--sab) + 12px)' }}
      >
        <div className="max-w-md mx-auto space-y-2">
          <button
            type="button"
            onClick={onTrack}
            className="relative overflow-hidden w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-[#FF3B14] text-white text-sm font-extrabold shadow-[0_8px_20px_rgba(255,59,20,.35)] active:scale-[0.98] transition-transform"
          >
            <span className="fd-shimmer absolute inset-0" aria-hidden="true" />
            <Bike className="w-4 h-4 relative" />
            <span className="relative">Track my order</span>
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={onDetails} className="py-3 rounded-2xl bg-neutral-100 text-neutral-800 text-xs font-bold active:scale-[0.98] transition-transform">
              View receipt
            </button>
            <button type="button" onClick={onHome} className="py-3 rounded-2xl bg-neutral-100 text-neutral-800 text-xs font-bold active:scale-[0.98] transition-transform">
              Back to home
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
