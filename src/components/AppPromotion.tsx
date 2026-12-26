import { useAppLinks } from '../services/appLinks';
import React from 'react';
import {
  Smartphone,
  Navigation,
  Clock,
  QrCode,
  ShieldCheck,
  Percent,
  Play,
  Search,
  MapPin,
  Bell,
  Home,
  ShoppingBag,
  User,
  Heart,
  Bike,
  ChevronDown,
  Check,
  Star,
} from 'lucide-react';

interface AppPromotionProps {
  onDownloadApp: () => void;
}

const FEATURES = [
  {
    icon: Navigation,
    tint: 'text-[#FF5E1E] bg-[#FF5E1E]/15',
    title: 'Live GPS Tracking',
    text: 'Watch your rider move through the streets in real time.',
  },
  {
    icon: Percent,
    tint: 'text-[#FFB020] bg-[#FFB020]/15',
    title: 'Exclusive App Deals',
    text: 'Combo discounts and free delivery vouchers.',
  },
  {
    icon: ShieldCheck,
    tint: 'text-emerald-400 bg-emerald-400/15',
    title: 'Secure Payments',
    text: 'Pay with bKash, Nagad, cards or Cash on Delivery.',
  },
  {
    icon: Clock,
    tint: 'text-sky-400 bg-sky-400/15',
    title: 'Reorder in 2 Taps',
    text: 'Repeat your favourite meals without searching again.',
  },
];

export const AppPromotion: React.FC<AppPromotionProps> = ({ onDownloadApp }) => {
  const links = useAppLinks();
  return (
    <section className="py-16 sm:py-24 bg-[#0e1013] text-white relative overflow-hidden">
      {/* Background glow accents */}
      <div
        className="absolute top-1/2 right-[8%] -translate-y-1/2 w-[34rem] h-[34rem] bg-[#FF3B14]/20 rounded-full blur-[120px] pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-32 -left-24 w-96 h-96 bg-[#FF7A00]/10 rounded-full blur-3xl pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 opacity-[0.07] bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:28px_28px] pointer-events-none"
        aria-hidden="true"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-8 items-center">
          {/* Left: copy, features, download */}
          <div className="lg:col-span-7 space-y-7 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-[#FF5E1E]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF5E1E]" />
              <span>Foodio Mobile Experience</span>
            </div>

            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-[1.1]">
              Everything you need,{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF7A00] to-[#FF3B14]">
                right in your pocket.
              </span>
            </h2>

            <p className="text-sm sm:text-base text-neutral-400 leading-relaxed max-w-xl mx-auto lg:mx-0">
              Order food, discover restaurants, track your delivery and enjoy a better food experience with the Foodio app,
              made for effortless local dining across Bangladesh.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
              {FEATURES.map(f => (
                <div
                  key={f.title}
                  className="flex items-start gap-3 p-4 rounded-2xl bg-white/[0.04] border border-white/10 hover:bg-white/[0.07] hover:border-white/20 transition-colors"
                >
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${f.tint}`}>
                    <f.icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">{f.title}</h4>
                    <p className="text-xs text-neutral-400 mt-0.5 leading-relaxed">{f.text}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* App buttons: only links that really exist are shown (see src/services/appLinks.ts) */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-1">
              {links.playStore ? (
                <a
                  href={links.playStore}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto flex items-center justify-center gap-3 px-5 py-3 rounded-2xl bg-white hover:bg-neutral-100 text-neutral-900 transition-colors cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span className="text-left leading-tight">
                    <span className="block text-[10px] font-medium text-neutral-500">Get it on</span>
                    <span className="block text-sm font-extrabold">Google Play</span>
                  </span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={onDownloadApp}
                  className="w-full sm:w-auto flex items-center justify-center gap-3 px-5 py-3 rounded-2xl bg-white hover:bg-neutral-100 text-neutral-900 transition-colors cursor-pointer"
                >
                  <Smartphone className="w-5 h-5" />
                  <span className="text-left leading-tight">
                    <span className="block text-[10px] font-medium text-neutral-500">Foodio app</span>
                    <span className="block text-sm font-extrabold">Get the app</span>
                  </span>
                </button>
              )}

              {links.appStore && (
                <a
                  href={links.appStore}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto flex items-center justify-center gap-3 px-5 py-3 rounded-2xl bg-white/[0.06] hover:bg-white/10 border border-white/15 text-white transition-colors cursor-pointer"
                >
                  <Smartphone className="w-5 h-5" />
                  <span className="text-left leading-tight">
                    <span className="block text-[10px] font-medium text-neutral-400">Download on the</span>
                    <span className="block text-sm font-extrabold">App Store</span>
                  </span>
                </a>
              )}

              <button
                type="button"
                onClick={onDownloadApp}
                className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-neutral-400 hover:text-white transition-colors cursor-pointer"
              >
                <QrCode className="w-4 h-4 text-[#FF5E1E]" />
                <span>Scan QR code</span>
              </button>
            </div>
          </div>

          {/* Right: phone mockup */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative">
              {/* Floating cards around the phone */}
              <div className="hidden sm:flex absolute -left-24 top-16 z-20 items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-neutral-900/95 border border-white/10 shadow-2xl backdrop-blur">
                <span className="relative flex w-8 h-8 rounded-full bg-emerald-500/15 items-center justify-center text-emerald-400">
                  <Bike className="w-4 h-4" />
                  <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                </span>
                <span className="leading-tight">
                  <span className="block text-[11px] font-bold text-white">Rider on the way</span>
                  <span className="block text-[10px] text-neutral-400">Live GPS active</span>
                </span>
              </div>

              <div className="hidden sm:flex absolute -right-20 bottom-28 z-20 items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-neutral-900/95 border border-white/10 shadow-2xl backdrop-blur">
                <span className="w-8 h-8 rounded-full bg-[#FFB020]/15 flex items-center justify-center text-[#FFB020]">
                  <Percent className="w-4 h-4" />
                </span>
                <span className="leading-tight">
                  <span className="block text-[11px] font-bold text-white">Free delivery</span>
                  <span className="block text-[10px] text-neutral-400">on your first order</span>
                </span>
              </div>

              {/* Phone */}
              <div className="relative w-[272px] sm:w-[286px] rounded-[2.6rem] border-[9px] border-neutral-800 bg-neutral-800 shadow-[0_30px_80px_-20px_rgba(255,59,20,0.35)]">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-5 bg-neutral-800 rounded-b-2xl z-10" aria-hidden="true" />

                <div className="rounded-[2rem] bg-neutral-50 overflow-hidden text-neutral-900">
                  {/* status bar */}
                  <div className="flex items-center justify-between px-5 pt-2.5 text-[10px] font-bold text-neutral-700">
                    <span>9:41</span>
                    <span className="flex items-center gap-1">
                      <span className="w-3 h-1.5 rounded-sm bg-neutral-700" />
                      <span className="w-1.5 h-1.5 rounded-full bg-neutral-700" />
                    </span>
                  </div>

                  <div className="px-4 pt-3 pb-3 space-y-3">
                    {/* location + bell */}
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-[9px] font-semibold text-neutral-400">Deliver to</div>
                        <div className="flex items-center gap-1 text-xs font-extrabold">
                          <MapPin className="w-3 h-3 text-[#FF3B14]" /> Dhaka <ChevronDown className="w-3 h-3 text-neutral-400" />
                        </div>
                      </div>
                      <span className="w-7 h-7 rounded-full bg-white border border-neutral-200 flex items-center justify-center">
                        <Bell className="w-3.5 h-3.5 text-neutral-600" />
                      </span>
                    </div>

                    {/* search */}
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-neutral-200 text-[10px] text-neutral-400">
                      <Search className="w-3 h-3" /> Search restaurant or dish
                    </div>

                    {/* offer banner */}
                    <div className="rounded-2xl p-3.5 bg-gradient-to-br from-[#FF7A00] to-[#FF3B14] text-white relative overflow-hidden">
                      <div className="absolute -right-4 -bottom-6 w-20 h-20 rounded-full bg-white/15" aria-hidden="true" />
                      <div className="text-[9px] font-bold uppercase tracking-wider opacity-90">App only</div>
                      <div className="text-sm font-extrabold leading-tight mt-0.5">Free delivery on<br />your first order</div>
                    </div>

                    {/* active order */}
                    <div className="rounded-2xl bg-white border border-neutral-200 p-3 shadow-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-[#FF3B14]">Active delivery</span>
                        <span className="text-[10px] font-extrabold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">15 min</span>
                      </div>
                      <div className="mt-1 text-xs font-extrabold">Your order is on the way</div>

                      <div className="mt-2.5 flex items-center">
                        {[0, 1, 2, 3].map(i => (
                          <React.Fragment key={i}>
                            <span
                              className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                                i < 3 ? 'bg-emerald-500 text-white' : 'bg-white border-2 border-[#FF3B14]'
                              }`}
                            >
                              {i < 3 ? <Check className="w-2.5 h-2.5" /> : <span className="w-1.5 h-1.5 rounded-full bg-[#FF3B14] animate-pulse" />}
                            </span>
                            {i < 3 && <span className={`flex-1 h-0.5 ${i < 2 ? 'bg-emerald-500' : 'bg-neutral-200'}`} />}
                          </React.Fragment>
                        ))}
                      </div>
                      <div className="mt-1.5 flex justify-between text-[8px] font-semibold text-neutral-400">
                        <span>Placed</span><span>Cooking</span><span>Picked</span><span>Arriving</span>
                      </div>
                    </div>

                    {/* restaurant row */}
                    <div className="flex items-center gap-2.5 p-2 rounded-2xl bg-white border border-neutral-200">
                      <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-200 to-orange-400 shrink-0" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-extrabold truncate">Popular near you</div>
                        <div className="flex items-center gap-1 text-[9px] text-neutral-500 font-semibold">
                          <Star className="w-2.5 h-2.5 text-amber-400 fill-amber-400" /> 4.8 · 20-30 min
                        </div>
                      </div>
                      <Heart className="w-3.5 h-3.5 text-neutral-300 shrink-0" />
                    </div>
                  </div>

                  {/* tab bar */}
                  <div className="grid grid-cols-4 px-3 py-2.5 bg-white border-t border-neutral-200 text-neutral-400">
                    {[
                      { icon: Home, label: 'Home', on: true },
                      { icon: Search, label: 'Explore' },
                      { icon: ShoppingBag, label: 'Orders' },
                      { icon: User, label: 'Profile' },
                    ].map(t => (
                      <span key={t.label} className={`flex flex-col items-center gap-0.5 ${t.on ? 'text-[#FF3B14]' : ''}`}>
                        <t.icon className="w-3.5 h-3.5" />
                        <span className="text-[8px] font-bold">{t.label}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
