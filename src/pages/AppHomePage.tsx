import { realOffers } from '../services/realOffers';
import React, { useEffect, useMemo, useState } from 'react';
import { usePinTop } from '../services/featured';
import { Link, useNavigate } from 'react-router-dom';
import { Search, MapPin, ChevronRight, Star, Clock, Bike, User, Store, ShoppingBag, Navigation, Bell } from 'lucide-react';
import { LocationSelector } from '../components/restaurants/LocationSelector';
import { useLocation } from '../context/LocationContext';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { categoriesData } from '../data/categories';
import { useLiveOffers } from '../services/liveOffers';
import { getStoredRestaurants } from '../services/restaurantStorage';
import { isAllLocations, districtOf } from '../data/bangladeshLocations';
import { Restaurant } from '../types';

const GRADIENTS = [
  'from-[#FF7A00] to-[#FF3B14]',
  'from-[#111418] to-[#3b2a22]',
  'from-[#FF3B14] to-[#c2185b]',
  'from-[#0f766e] to-[#16a34a]',
];

const Closed: React.FC = () => (
  <span className="absolute inset-0 bg-white/60 flex items-center justify-center text-[11px] font-extrabold text-neutral-700 tracking-wide">
    CLOSED
  </span>
);

const BigCard: React.FC<{ r: Restaurant }> = ({ r }) => (
  <Link
    to={`/restaurants/${r.id}`}
    className="shrink-0 w-64 bg-white rounded-3xl overflow-hidden shadow-sm border border-neutral-100 active:scale-[0.98] transition-transform"
  >
    <div className="relative h-32 bg-neutral-100">
      <img src={r.image} alt={r.name} className="w-full h-full object-cover" loading="lazy" />
      {!r.isOpen && <Closed />}
      <span className="absolute left-2.5 bottom-2.5 px-2 py-1 rounded-full bg-white/95 text-[11px] font-bold text-neutral-800 flex items-center gap-1">
        <Clock className="w-3 h-3 text-[#FF3B14]" /> {r.deliveryTime}
      </span>
      {realOffers(r.offers)[0] && (
        <span className="absolute right-2.5 top-2.5 px-2 py-1 rounded-full bg-[#FF3B14] text-white text-[10px] font-extrabold max-w-[8rem] truncate">
          {realOffers(r.offers)[0]}
        </span>
      )}
    </div>
    <div className="p-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-extrabold text-[15px] text-neutral-900 truncate">{r.name}</h3>
        <span className="flex items-center gap-0.5 text-xs font-bold text-neutral-800 shrink-0">
          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {r.rating ? r.rating.toFixed(1) : 'New'}
        </span>
      </div>
      <p className="text-xs text-neutral-500 mt-0.5 truncate">{r.cuisine.join(' • ')}</p>
      <p className="text-xs text-neutral-500 mt-1.5 flex items-center gap-1">
        <Bike className="w-3.5 h-3.5" /> {r.deliveryFee === 0 ? 'Free delivery' : r.deliveryFeeFormatted}
      </p>
    </div>
  </Link>
);

const RowCard: React.FC<{ r: Restaurant }> = ({ r }) => (
  <Link
    to={`/restaurants/${r.id}`}
    className="flex gap-3 bg-white rounded-2xl p-2.5 shadow-sm border border-neutral-100 active:scale-[0.99] transition-transform"
  >
    <div className="relative w-24 h-24 rounded-xl overflow-hidden bg-neutral-100 shrink-0">
      <img src={r.image} alt={r.name} className="w-full h-full object-cover" loading="lazy" />
      {!r.isOpen && <Closed />}
    </div>
    <div className="min-w-0 flex-1 py-0.5">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-extrabold text-[15px] text-neutral-900 truncate">{r.name}</h3>
        <span className="flex items-center gap-0.5 text-xs font-bold text-neutral-800 shrink-0">
          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {r.rating ? r.rating.toFixed(1) : 'New'}
        </span>
      </div>
      <p className="text-xs text-neutral-500 truncate">{r.cuisine.join(' • ')}</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-600">
        <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-[#FF3B14]" />{r.deliveryTime}</span>
        <span className="flex items-center gap-1"><Bike className="w-3.5 h-3.5 text-[#FF3B14]" />{r.deliveryFee === 0 ? 'Free' : r.deliveryFeeFormatted}</span>
      </div>
      {realOffers(r.offers)[0] && (
        <span className="inline-block mt-1.5 px-2 py-0.5 rounded-md bg-orange-50 text-[#FF3B14] text-[10px] font-extrabold">
          {realOffers(r.offers)[0]}
        </span>
      )}
    </div>
  </Link>
);

export const AppHomePage: React.FC = () => {
  const { offers: offersData } = useLiveOffers();
  const navigate = useNavigate();
  const { selectedLocation, setSelectedLocation, userCoords, nearMeLoading, enableNearMe, disableNearMe } = useLocation();
  const { isLoggedIn, user, unreadNotificationCount } = useAuth() as any;
  const { itemCount } = useCart();
  const [restaurants, setRestaurants] = useState<Restaurant[]>(() => getStoredRestaurants());

  useEffect(() => {
    const update = () => setRestaurants(getStoredRestaurants());
    window.addEventListener('foodio_restaurants_updated', update);
    return () => window.removeEventListener('foodio_restaurants_updated', update);
  }, []);

  const inArea = useMemo(() => {
    const wanted = districtOf(selectedLocation).toLowerCase();
    return restaurants.filter(
      r =>
        !!userCoords ||
        isAllLocations(selectedLocation) ||
        districtOf(r.location).toLowerCase() === wanted ||
        districtOf(r.area).toLowerCase() === wanted
    );
  }, [restaurants, selectedLocation, userCoords]);

  // Districts that actually have restaurants (so the customer is never stuck on an empty area)
  const areasWithRestaurants = useMemo(() => {
    const counts = new Map<string, number>();
    restaurants.forEach(r => {
      const d = districtOf(r.location) || districtOf(r.area);
      if (d) counts.set(d, (counts.get(d) || 0) + 1);
    });
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [restaurants]);

  // First launch: if the default area has no restaurants, jump to the area that does
  useEffect(() => {
    if (userCoords || restaurants.length === 0 || inArea.length > 0 || areasWithRestaurants.length === 0) return;
    let saved: string | null = null;
    try { saved = localStorage.getItem('foodio_location'); } catch { /* ignore */ }
    if (!saved) setSelectedLocation(areasWithRestaurants[0][0]);
  }, [restaurants, inArea, areasWithRestaurants, userCoords, setSelectedLocation]);

  const pinTop = usePinTop();
  const popular = useMemo(
    () => pinTop([...inArea].sort((a, b) => Number(b.isOpen) - Number(a.isOpen) || (b.rating || 0) - (a.rating || 0)), r => r).slice(0, 8),
    [inArea, pinTop]
  );
  const firstName = (user?.name || '').split(' ')[0];

  return (
    <div className="pb-6">
      {/* ---------- Header ---------- */}
      <div
        className="bg-gradient-to-br from-[#FF7A00] to-[#FF3B14] rounded-b-[2rem] px-4 pb-6 shadow-lg shadow-orange-500/20"
        style={{ paddingTop: 'calc(var(--sat) + 14px)' }}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-white/80 text-[11px] font-semibold flex items-center gap-1">
              <MapPin className="w-3 h-3" /> Deliver to
            </p>
            <LocationSelector compact className="mt-0.5" />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate(isLoggedIn ? '/account/notifications' : '/login')}
              className="relative w-10 h-10 rounded-full bg-white/20 text-white flex items-center justify-center active:bg-white/30"
              aria-label={`Notifications${unreadNotificationCount > 0 ? `, ${unreadNotificationCount} unread` : ''}`}
            >
              <Bell className={`w-5 h-5 ${isLoggedIn && unreadNotificationCount > 0 ? 'fd-bell' : ''}`} />
              {isLoggedIn && unreadNotificationCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-white text-[#FF3B14] text-[10px] font-black flex items-center justify-center ring-2 ring-[#FF5A0F]">
                  {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => navigate(isLoggedIn ? '/account/orders' : '/login')}
              className="relative w-10 h-10 rounded-full bg-white/20 text-white flex items-center justify-center active:bg-white/30"
              aria-label="Orders"
            >
              <ShoppingBag className="w-5 h-5" />
              {itemCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-white text-[#FF3B14] text-[10px] font-black flex items-center justify-center">
                  {itemCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => navigate(isLoggedIn ? '/account' : '/login')}
              className="w-10 h-10 rounded-full bg-white/20 text-white flex items-center justify-center active:bg-white/30"
              aria-label="Account"
            >
              <User className="w-5 h-5" />
            </button>
          </div>
        </div>

        <h1 className="mt-4 text-white text-[22px] leading-tight font-extrabold tracking-tight">
          {firstName ? `Hi ${firstName}, ` : ''}What would you like to eat?
        </h1>

        <button
          type="button"
          onClick={() => navigate('/search')}
          className="mt-4 w-full h-12 rounded-2xl bg-white shadow-md flex items-center gap-3 px-4 text-left text-neutral-400 text-sm font-medium"
        >
          <Search className="w-5 h-5 text-[#FF3B14]" />
          Search restaurants or dishes
        </button>

        <button
          type="button"
          onClick={() => (userCoords ? disableNearMe() : enableNearMe())}
          className={`mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
            userCoords ? 'bg-white text-[#FF3B14]' : 'bg-white/20 text-white'
          }`}
        >
          <Navigation className="w-3.5 h-3.5" />
          {nearMeLoading ? 'Finding you…' : userCoords ? 'Near me: ON' : 'Show restaurants near me'}
        </button>
      </div>

      {/* ---------- Offers ---------- */}
      {offersData.length > 0 && (<section className="mt-5 app-fade-up">
        <div className="flex gap-3 overflow-x-auto no-scrollbar px-4 snap-x snap-mandatory">
          {offersData.slice(0, 5).map((o, i) => (
            <Link
              key={o.id}
              to="/offers"
              className={`snap-start shrink-0 w-[78%] max-w-xs rounded-3xl p-4 text-white bg-gradient-to-br ${GRADIENTS[i % GRADIENTS.length]} relative overflow-hidden`}
            >
              <span className="absolute -right-6 -bottom-8 w-28 h-28 rounded-full bg-white/10" />
              <span className="inline-block px-2.5 py-1 rounded-full bg-white/20 text-[11px] font-extrabold">{o.badge}</span>
              <h3 className="mt-2 text-lg font-extrabold leading-snug">{o.title}</h3>
              <p className="text-xs text-white/85 mt-0.5 line-clamp-2">{o.discount}</p>
              <span className="mt-3 inline-block px-2.5 py-1 rounded-lg bg-white text-neutral-900 text-[11px] font-black tracking-wider">
                {o.code}
              </span>
            </Link>
          ))}
        </div>
      </section>)}

      {/* ---------- Categories ---------- */}
      <section className="mt-6">
        <div className="px-4 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-neutral-900">What's your favourite?</h2>
        </div>
        <div className="mt-3 flex gap-4 overflow-x-auto no-scrollbar px-4">
          {categoriesData.map(c => (
            <button
              key={c.id}
              type="button"
              onClick={() => navigate(`/restaurants?category=${encodeURIComponent(c.id)}`)}
              className="shrink-0 w-[68px] flex flex-col items-center gap-1.5 active:scale-95 transition-transform"
            >
              <span className="w-16 h-16 rounded-2xl bg-white shadow-sm border border-neutral-100 flex items-center justify-center text-3xl">
                {c.icon}
              </span>
              <span className="text-[11px] font-bold text-neutral-700 text-center leading-tight line-clamp-2">{c.name}</span>
            </button>
          ))}
        </div>
      </section>

      {/* ---------- Popular ---------- */}
      {popular.length > 0 && (
        <section className="mt-6">
          <div className="px-4 flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-neutral-900">Popular near you</h2>
            <Link to="/restaurants" className="text-xs font-bold text-[#FF3B14] flex items-center">
              See all <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="mt-3 flex gap-3 overflow-x-auto no-scrollbar px-4 pb-1">
            {popular.map(r => <BigCard key={r.id} r={r} />)}
          </div>
        </section>
      )}

      {/* ---------- All restaurants ---------- */}
      <section className="mt-6 px-4">
        <h2 className="text-lg font-extrabold text-neutral-900">All restaurants</h2>
        {restaurants.length === 0 ? (
          <div className="mt-3 space-y-3">
            {[0, 1, 2].map(i => (
              <div key={i} className="h-28 rounded-2xl bg-white border border-neutral-100 animate-pulse" />
            ))}
          </div>
        ) : inArea.length === 0 ? (
          <div className="mt-3 bg-white rounded-3xl border border-neutral-100 p-8 text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-orange-50 text-[#FF3B14] flex items-center justify-center">
              <Store className="w-7 h-7" />
            </div>
            <p className="mt-3 font-extrabold text-neutral-900">No restaurants in {selectedLocation} yet</p>
            <p className="text-sm text-neutral-500 mt-1">We're adding new kitchens every week. Restaurants are available in:</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {areasWithRestaurants.map(([area, n]) => (
                <button
                  key={area}
                  type="button"
                  onClick={() => setSelectedLocation(area)}
                  className="px-3 py-1.5 rounded-full bg-orange-50 text-[#FF3B14] text-xs font-extrabold active:bg-orange-100"
                >
                  {area} ({n})
                </button>
              ))}
              <button
                type="button"
                onClick={() => setSelectedLocation('All Bangladesh')}
                className="px-3 py-1.5 rounded-full bg-neutral-100 text-neutral-700 text-xs font-extrabold"
              >
                All Bangladesh
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            {pinTop(inArea, r => r).map(r => <RowCard key={r.id} r={r} />)}
          </div>
        )}
      </section>
    </div>
  );
};
