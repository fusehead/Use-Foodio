import React, { useEffect, useRef, useState } from 'react';
import { Button } from './common/Button';
import {
  MapPin,
  Clock,
  Star,
  ArrowRight,
  Smartphone,
  ShieldCheck,
  CheckCircle2,
  Bike,
  Search,
} from 'lucide-react';

interface HeroProps {
  onOrderNow: () => void;
  onDownloadApp: () => void;
  onExploreRestaurants: () => void;
}


/**
 * Real screenshots of the customer app. Put them in public/app-screens/ as 1.jpg, 2.jpg, 3.jpg, 4.jpg
 * (phone screenshots, any size). Missing files are skipped; with none, the drawn preview below is shown.
 */
const SHOT_URLS = ['/app-screens/1.jpg', '/app-screens/2.jpg', '/app-screens/3.jpg', '/app-screens/4.jpg'];

function useAppShots(): string[] {
  const [shots, setShots] = useState<string[]>([]);
  useEffect(() => {
    let alive = true;
    Promise.all(
      SHOT_URLS.map(
        u =>
          new Promise<string | null>(res => {
            const i = new Image();
            i.onload = () => res(u);
            i.onerror = () => res(null);
            i.src = u;
          })
      )
    ).then(r => alive && setShots(r.filter(Boolean) as string[]));
    return () => {
      alive = false;
    };
  }, []);
  return shots;
}

const STAGE_W = 460; // design size of the phone + floating cards; everything scales down together
const STAGE_H = 640;

const PhonePreview: React.FC = () => (
  <>
                <div className="w-full h-full bg-neutral-50 rounded-[36px] overflow-hidden flex flex-col text-neutral-900 select-none border border-neutral-100">
                  {/* Status Bar */}
                  <div className="pt-3 px-6 pb-2 flex justify-between items-center text-[11px] font-semibold text-neutral-500 bg-white">
                    <span>9:41</span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px]">5G</span>
                      <div className="w-4 h-2 rounded-sm border border-neutral-400 p-[1px]">
                        <div className="w-full h-full bg-neutral-800 rounded-xs" />
                      </div>
                    </div>
                  </div>

                  {/* App Header */}
                  <div className="px-4 py-2 bg-white border-b border-neutral-100 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] uppercase font-bold text-[#FF3B14] flex items-center gap-1">
                        <MapPin className="w-2.5 h-2.5" /> Deliver to
                      </div>
                      <div className="text-xs font-bold text-neutral-900 flex items-center gap-1">
                        Your District ▾
                      </div>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-[#FF3B14] font-bold text-xs">
                      F
                    </div>
                  </div>

                  {/* App Screen Body */}
                  <div className="p-3 space-y-3 overflow-hidden flex-1">
                    {/* In-app Search bar */}
                    <div className="flex items-center gap-2 bg-neutral-100/90 px-3 py-2 rounded-xl text-neutral-400 text-xs">
                      <Search className="w-3.5 h-3.5" />
                      <span className="text-[11px] text-neutral-500">Search burgers, biriyani...</span>
                    </div>

                    {/* In-app Promo Banner */}
                    <div className="relative rounded-2xl overflow-hidden bg-gradient-to-r from-[#FF5E1E] to-[#FF2E00] p-3 text-white shadow-sm">
                      <span className="text-[9px] font-bold uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded">
                        Welcome to Foodio
                      </span>
                      <div className="text-sm font-extrabold mt-1">Get Free Delivery</div>
                      <div className="text-[10px] text-orange-100">On your first 3 Foodio orders</div>
                    </div>

                    {/* In-app Restaurant Preview Card 1 */}
                    <div className="bg-white p-2.5 rounded-xl border border-neutral-200/80 shadow-xs">
                      <div className="relative h-24 rounded-lg overflow-hidden mb-2">
                        <img
                          src="https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=400&q=80"
                          alt="Biriyani"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute top-1.5 right-1.5 bg-white/90 backdrop-blur-xs px-1.5 py-0.5 rounded text-[10px] font-bold flex items-center gap-0.5 text-neutral-900">
                          <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" /> 4.9
                        </div>
                      </div>
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="text-xs font-bold text-neutral-900">Sultan's Kitchen</div>
                          <div className="text-[10px] text-neutral-500">Shahi Kacchi · Dhaka</div>
                        </div>
                        <div className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                          20-30 min
                        </div>
                      </div>
                    </div>

                    {/* In-app Restaurant Preview Card 2 */}
                    <div className="bg-white p-2.5 rounded-xl border border-neutral-200/80 shadow-xs">
                      <div className="flex items-center gap-2.5">
                        <img
                          src="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=150&q=80"
                          alt="Burger"
                          className="w-12 h-12 rounded-lg object-cover"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-bold text-neutral-900 truncate">
                            Royal Burger House
                          </div>
                          <div className="text-[10px] text-neutral-500">Fast Food · Chattogram</div>
                          <div className="text-[10px] font-semibold text-[#FF3B14]">৳25 Delivery</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* App Bottom Tab Bar */}
                  <div className="px-6 py-2.5 bg-white border-t border-neutral-100 flex justify-between text-neutral-400 text-[10px]">
                    <span className="text-[#FF3B14] font-bold flex flex-col items-center">
                      <span>●</span>
                      <span>Home</span>
                    </span>
                    <span className="flex flex-col items-center">
                      <span>○</span>
                      <span>Orders</span>
                    </span>
                    <span className="flex flex-col items-center">
                      <span>○</span>
                      <span>Profile</span>
                    </span>
                  </div>
                </div>
  </>
);

const PhoneStage: React.FC = () => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const shots = useAppShots();
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => setScale(Math.min(1, el.clientWidth / STAGE_W));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (shots.length < 2) return;
    const t = setInterval(() => setIdx(i => (i + 1) % shots.length), 3500);
    return () => clearInterval(t);
  }, [shots.length]);

  return (
    <div ref={wrapRef} className="w-full max-w-[460px] mx-auto lg:mr-0 lg:ml-auto" style={{ height: STAGE_H * scale }}>
      <div className="relative" style={{ width: STAGE_W, height: STAGE_H, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
        {/* Smartphone frame */}
        <div className="absolute left-1/2 -translate-x-1/2 top-2 w-[315px] h-[620px] bg-neutral-900 rounded-[44px] p-3 shadow-2xl ring-1 ring-neutral-800/40">
          <div className="absolute top-5 left-1/2 -translate-x-1/2 w-28 h-4 bg-neutral-900 rounded-full z-30 flex items-center justify-center">
            <div className="w-10 h-1 bg-neutral-700 rounded-full" />
          </div>
          {shots.length > 0 ? (
            <div className="relative w-full h-full rounded-[36px] overflow-hidden bg-white">
              {shots.map((u, i) => (
                <img
                  key={u}
                  src={u}
                  alt="Foodio app"
                  className="absolute inset-0 w-full h-full object-cover object-top transition-opacity duration-700"
                  style={{ opacity: i === idx ? 1 : 0 }}
                  draggable={false}
                />
              ))}
            </div>
          ) : (
            <PhonePreview />
          )}
        </div>

              {/* Floating Element 1: Active Order / Delivery Rider Progress (Left) */}
              <div className="absolute left-0 top-[210px] z-20 bg-white/95 backdrop-blur-md p-3.5 rounded-2xl shadow-xl border border-neutral-100 w-[210px] animate-float">
                <div className="flex items-center gap-2.5 mb-2">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#FF7A00] to-[#FF3B14] text-white flex items-center justify-center shrink-0">
                    <Bike className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-neutral-900">Food on the way!</div>
                    <div className="text-[10px] text-neutral-500">Rider Rafiq · Sylhet</div>
                  </div>
                </div>
                <div className="w-full bg-neutral-100 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-[#FF3B14] h-full w-3/4 rounded-full animate-pulse" />
                </div>
                <div className="flex justify-between items-center text-[10px] font-semibold text-neutral-600 mt-1.5">
                  <span className="flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5 text-[#FF3B14]" /> 12 mins ETA
                  </span>
                  <span className="text-[#FF3B14]">Fast Route</span>
                </div>
              </div>

              {/* Floating Element 2: Popular Dish Rating (Right) */}
              <div className="absolute right-0 bottom-[84px] z-20 bg-white/95 backdrop-blur-md p-3 rounded-2xl shadow-xl border border-neutral-100 w-[190px]">
                <div className="flex items-center gap-2">
                  <img
                    src="https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=120&q=80"
                    alt="Smoky Burger"
                    className="w-10 h-10 rounded-xl object-cover"
                  />
                  <div>
                    <div className="text-xs font-bold text-neutral-900 leading-tight">
                      Smoky Burger
                    </div>
                    <div className="text-[10px] text-neutral-500">Local Favorite</div>
                    <div className="text-[10px] font-bold text-amber-500 flex items-center gap-0.5">
                      <Star className="w-2.5 h-2.5 fill-current" /> 4.9 · Hot & Fresh
                    </div>
                  </div>
                </div>
              </div>
      </div>
    </div>
  );
};

export const Hero: React.FC<HeroProps> = ({
  onOrderNow,
  onDownloadApp,
  onExploreRestaurants,
}) => {
  return (
    <section
      id="home"
      className="relative pt-28 sm:pt-36 pb-16 sm:pb-24 overflow-hidden bg-gradient-to-b from-orange-50/50 via-white to-neutral-50/40"
    >
      {/* Background decorative glow elements */}
      <div
        className="absolute top-16 left-1/2 -translate-x-1/2 -z-10 w-[700px] h-[350px] bg-gradient-to-tr from-orange-200/30 to-rose-200/20 rounded-full blur-3xl pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute top-48 right-4 -z-10 w-72 h-72 bg-amber-100/40 rounded-full blur-2xl pointer-events-none"
        aria-hidden="true"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left Column: Copy & CTAs */}
          <div className="lg:col-span-6 space-y-6 sm:space-y-8 text-center lg:text-left">
            {/* Launch City Indicator Badge */}
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white border border-orange-200/80 shadow-sm text-xs font-semibold text-neutral-800">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF3B14] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#FF3B14]" />
              </span>
              <span className="text-[#FF3B14] font-bold">Now launching in Bangladesh</span>
            </div>

            {/* Main Heading */}
            <div className="space-y-2">
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-[#111418] leading-[1.12]">
                Your Food.{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF5E1E] via-[#FF3B14] to-[#E02600]">
                  Your Way.
                </span>
              </h1>
              <p className="text-lg sm:text-xl text-neutral-600 font-normal leading-relaxed max-w-xl mx-auto lg:mx-0">
                Discover your favorite restaurants, order delicious meals, and get them delivered to your doorstep.
              </p>
            </div>

            {/* Quick Location / Search Bar Preview */}
            <div className="max-w-md mx-auto lg:mx-0 bg-white p-2 rounded-2xl border border-neutral-200 shadow-md flex items-center gap-2">
              <div className="flex items-center gap-2 pl-3 text-neutral-500 flex-1">
                <MapPin className="w-4 h-4 text-[#FF3B14] shrink-0" />
                <span className="text-xs sm:text-sm font-medium text-neutral-800 truncate">
                  Find restaurants near you, delivered fast
                </span>
              </div>
              <Button
                variant="primary"
                size="sm"
                className="shrink-0 text-xs sm:text-sm"
                onClick={onExploreRestaurants}
              >
                Find Food
              </Button>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-1">
              <Button
                variant="primary"
                size="lg"
                icon={<ArrowRight className="w-4 h-4" />}
                iconPosition="right"
                onClick={onOrderNow}
                className="w-full sm:w-auto"
              >
                Order Now
              </Button>

              <Button
                variant="outline"
                size="lg"
                icon={<Smartphone className="w-4 h-4 text-[#FF3B14]" />}
                onClick={onDownloadApp}
                className="w-full sm:w-auto bg-white"
              >
                Download App
              </Button>
            </div>

            {/* Trust highlights under CTA */}
            <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-y-2 gap-x-6 text-xs text-neutral-500 font-medium">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Real-time order tracking
              </span>
              <span className="flex items-center gap-1.5">
                <Bike className="w-4 h-4 text-[#FF3B14]" /> Trained local riders
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-blue-500" /> Fresh & sealed delivery
              </span>
            </div>
          </div>

          {/* Right Column: the app inside a phone (scales down on small screens) */}
          <div className="lg:col-span-6 relative flex items-center justify-center lg:justify-end">
            <PhoneStage />
          </div>
        </div>
      </div>
    </section>
  );
};
