import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AddressFinder } from './AddressFinder';
import { RestaurantCard } from './RestaurantCard';
import { Restaurant } from '../types';
import { categoriesData } from '../data/categories';
import { useLocation } from '../context/LocationContext';
import { districtOf, isAllLocations } from '../data/bangladeshLocations';
import { withDistances } from '../services/nearby';
import { usePinTop } from '../services/featured';
import { subscribeCategories } from '../services/platformStore';
import type { AdminCategory } from '../types/admin';
import { useLiveOffers } from '../services/liveOffers';

const SORTS = [
  ['recommended', 'Recommended'],
  ['fastest', 'Fastest delivery'],
  ['rating', 'Top rated'],
] as const;

/** Browse-first home: search, offers, cuisines, then filters beside the restaurants. */
export const HomeBrowse: React.FC<{ restaurants: Restaurant[]; children?: React.ReactNode }> = ({ restaurants, children }) => {
  const navigate = useNavigate();
  const { selectedLocation, userCoords } = useLocation();
  const { offers } = useLiveOffers();
  const pinTop = usePinTop();
  const [sort, setSort] = useState<string>('recommended');
  const [topRated, setTopRated] = useState(false);
  const [freeDelivery, setFreeDelivery] = useState(false);
  const [openNow, setOpenNow] = useState(false);

  // Cuisines come from Admin -> Categories; the built-in list is used only while none are saved there.
  const [adminCats, setAdminCats] = useState<AdminCategory[]>([]);
  useEffect(() => subscribeCategories(setAdminCats), []);
  const cuisines = adminCats.length
    ? adminCats
        .filter(a => a.isActive)
        .map(a => {
          const known = categoriesData.find(c => c.name.toLowerCase() === a.name.toLowerCase());
          return {
            id: a.id,
            name: a.name,
            image: known?.image,
            icon: a.icon,
            to: known ? `/restaurants?category=${encodeURIComponent(known.id)}` : `/search?q=${encodeURIComponent(a.name)}`,
          };
        })
    : categoriesData.map(c => ({ id: c.id, name: c.name, image: c.image as string | undefined, icon: c.icon, to: `/restaurants?category=${encodeURIComponent(c.id)}` }));

  const inArea = useMemo(() => {
    if (userCoords) {
      return withDistances(restaurants, userCoords)
        .filter(x => x.distanceKm <= 10)
        .sort((a, b) => a.distanceKm - b.distanceKm);
    }
    const wanted = districtOf(selectedLocation).toLowerCase();
    return restaurants
      .filter(r => isAllLocations(selectedLocation) || [r.location, r.area].some(v => districtOf(v).toLowerCase() === wanted))
      .map(r => ({ restaurant: r, distanceKm: undefined as number | undefined, approx: false }));
  }, [restaurants, userCoords, selectedLocation]);

  const list = useMemo(() => {
    const out = inArea.filter(
      ({ restaurant: r }) => (!topRated || r.rating >= 4) && (!freeDelivery || r.deliveryFee === 0) && (!openNow || r.isOpen)
    );
    if (sort === 'rating') return [...out].sort((a, b) => b.restaurant.rating - a.restaurant.rating);
    if (sort === 'fastest') return [...out].sort((a, b) => (parseInt(a.restaurant.deliveryTime) || 99) - (parseInt(b.restaurant.deliveryTime) || 99));
    return pinTop(out, x => x.restaurant);
  }, [inArea, sort, topRated, freeDelivery, openNow, pinTop]);

  const heading = 'text-2xl font-black text-neutral-900 mb-4';

  return (
    <>
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-16 space-y-10">
      <div className="rounded-3xl bg-gradient-to-r from-[#FF3B14] to-[#ff7a3d] p-6 sm:p-10">
        <h1 className="text-3xl sm:text-4xl font-black text-white mb-5">Your food, your way.</h1>
        <AddressFinder onDone={() => document.getElementById('home-restaurants')?.scrollIntoView({ behavior: 'smooth' })} />
      </div>

      {offers.length > 0 && (
        <section>
          <h2 className={heading}>Today’s deals</h2>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {offers.map(o => (
              <Link key={o.id} to="/offers" className="shrink-0 w-72 rounded-2xl bg-orange-50 border border-orange-100 p-5">
                <div className="text-2xl font-black text-[#FF3B14]">{o.discount}</div>
                <div className="text-sm font-bold text-neutral-900 mt-1">{o.title}</div>
                <div className="inline-block mt-3 text-xs font-bold bg-white rounded-lg px-2.5 py-1 text-neutral-700">Code: {o.code}</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className={heading}>Cuisines</h2>
        <div className="flex gap-5 overflow-x-auto pb-2">
          {cuisines.map(c => (
            <button key={c.id} type="button" onClick={() => navigate(c.to)} className="shrink-0 w-24 text-center">
              {c.image ? (
                <img src={c.image} alt="" loading="lazy" className="w-24 h-24 rounded-2xl object-cover" />
              ) : (
                <span className="w-24 h-24 rounded-2xl bg-orange-50 flex items-center justify-center text-4xl">{c.icon}</span>
              )}
              <span className="block mt-2 text-sm font-bold text-neutral-800">{c.name}</span>
            </button>
          ))}
        </div>
      </section>

      <div id="home-restaurants" className="scroll-mt-24 grid lg:grid-cols-[240px_1fr] gap-8 items-start">
        <aside className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-3 text-sm text-neutral-800 lg:sticky lg:top-28">
          <h3 className="font-black text-lg">Filters</h3>
          <p className="font-bold">Sort by</p>
          {SORTS.map(([value, title]) => (
            <label key={value} className="flex items-center gap-2 cursor-pointer">
              <input type="radio" name="home-sort" className="accent-[#FF3B14]" checked={sort === value} onChange={() => setSort(value)} />
              {title}
            </label>
          ))}
          <p className="font-bold pt-2">Quick filters</p>
          {(
            [
              ['Rating 4+', topRated, setTopRated],
              ['Free delivery', freeDelivery, setFreeDelivery],
              ['Open now', openNow, setOpenNow],
            ] as const
          ).map(([title, on, set]) => (
            <label key={title} className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" className="accent-[#FF3B14]" checked={on} onChange={e => set(e.target.checked)} />
              {title}
            </label>
          ))}
        </aside>
        <section>
          <h2 className={heading}>{userCoords ? 'Restaurants near you' : isAllLocations(selectedLocation) ? 'All restaurants' : `Restaurants in ${selectedLocation}`}</h2>
          {list.length ? (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {list.map(x => (
                <RestaurantCard key={x.restaurant.id} restaurant={x.restaurant} distanceKm={x.distanceKm} distanceApprox={x.approx} />
              ))}
            </div>
          ) : (
            <p className="text-neutral-500 text-sm">No restaurants match. Remove a filter or change your location.</p>
          )}
        </section>
      </div>
    </div>

    {children}
    </>
  );
};
