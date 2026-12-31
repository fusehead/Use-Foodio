import { realOffers } from '../services/realOffers';
import React, { useEffect, useMemo, useState } from 'react';
import { usePinTop } from '../services/featured';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, MapPin, Navigation, Loader2, X, Star, Clock, Bike, Heart } from 'lucide-react';
import { FoodioAPI } from '../services/api';
import { categoriesData } from '../data/categories';
import { Restaurant, FilterState } from '../types';
import { RestaurantFilters } from '../components/restaurants/RestaurantFilters';
import { LocationSelector } from '../components/restaurants/LocationSelector';
import { SortDropdown } from '../components/restaurants/SortDropdown';
import { EmptyState } from '../components/common/EmptyState';
import { useLocation } from '../context/LocationContext';
import { useFavorites } from '../context/FavoritesContext';
import { withDistances, formatDistance } from '../services/nearby';

const RADIUS_OPTIONS = [3, 5, 10, 20];

interface RowProps {
  r: Restaurant;
  distanceKm?: number;
  approx?: boolean;
}

export const ExploreRow: React.FC<RowProps> = ({ r, distanceKm, approx }) => {
  const { isFavorite, toggleFavorite } = useFavorites();
  const fav = isFavorite(r.id);
  return (
    <Link
      to={`/restaurants/${r.id}`}
      className="flex gap-3 bg-white rounded-2xl p-2.5 shadow-sm border border-neutral-100 active:scale-[0.99] transition-transform"
    >
      <div className="relative w-24 h-24 rounded-xl overflow-hidden bg-neutral-100 shrink-0">
        <img src={r.image} alt={r.name} className="w-full h-full object-cover" loading="lazy" />
        {!r.isOpen && (
          <span className="absolute inset-0 bg-white/60 flex items-center justify-center text-[11px] font-extrabold text-neutral-700 tracking-wide">
            CLOSED
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1 py-0.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-extrabold text-[15px] text-neutral-900 truncate">{r.name}</h3>
          <button
            type="button"
            aria-label={fav ? 'Remove from favorites' : 'Add to favorites'}
            onClick={e => {
              e.preventDefault();
              e.stopPropagation();
              toggleFavorite(r.id);
            }}
            className="-mt-1 -mr-1 w-8 h-8 flex items-center justify-center shrink-0"
          >
            <Heart className={`w-[18px] h-[18px] ${fav ? 'fill-rose-500 text-rose-500' : 'text-neutral-400'}`} />
          </button>
        </div>
        <p className="text-xs text-neutral-500 truncate -mt-0.5">{r.cuisine.join(' • ')}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-600">
          <span className="flex items-center gap-0.5 font-bold text-neutral-800">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {r.rating ? r.rating.toFixed(1) : 'New'}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-[#FF3B14]" />
            {r.deliveryTime}
          </span>
          <span className="flex items-center gap-1">
            <Bike className="w-3.5 h-3.5 text-[#FF3B14]" />
            {r.deliveryFee === 0 ? 'Free' : r.deliveryFeeFormatted}
          </span>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {typeof distanceKm === 'number' && (
            <span className="px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-700 text-[10px] font-extrabold flex items-center gap-1">
              <MapPin className="w-3 h-3 text-[#FF3B14]" />
              {approx ? '~' : ''}
              {formatDistance(distanceKm)}
            </span>
          )}
          {realOffers(r.offers)[0] && (
            <span className="px-2 py-0.5 rounded-md bg-orange-50 text-[#FF3B14] text-[10px] font-extrabold truncate max-w-[10rem]">
              {realOffers(r.offers)[0]}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
};

const RowSkeleton: React.FC = () => <div className="h-28 rounded-2xl bg-white border border-neutral-100 animate-pulse" />;

/** App-style Explore screen (customer Android app). The website keeps RestaurantsPage. */
export const AppExplorePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { selectedLocation, userCoords, nearMeLoading, nearMeError, enableNearMe, disableNearMe } = useLocation();
  const [radiusKm, setRadiusKm] = useState(10);
  const [loading, setLoading] = useState(true);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [filterOpen, setFilterOpen] = useState(false);

  const [filters, setFilters] = useState<FilterState>({
    search: searchParams.get('q') || '',
    location: selectedLocation,
    category: searchParams.get('category') || 'all',
    cuisines: [],
    minRating: 0,
    deliveryFilter: 'all',
    priceRange: [],
    openOnly: false,
    sortBy: 'recommended',
  });

  // keep in sync with the selected area ("Near me" turns the district filter off)
  useEffect(() => {
    setFilters(prev => ({ ...prev, location: userCoords ? 'all' : selectedLocation }));
  }, [selectedLocation, userCoords]);

  // keep in sync with the URL (?category=…&q=…)
  useEffect(() => {
    setFilters(prev => ({
      ...prev,
      category: searchParams.get('category') || 'all',
      search: searchParams.get('q') || '',
    }));
  }, [searchParams]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    const load = () =>
      FoodioAPI.getRestaurants(filters).then(res => {
        if (alive) {
          setRestaurants(res.data);
          setLoading(false);
        }
      });
    load();
    window.addEventListener('foodio_restaurants_updated', load);
    return () => {
      alive = false;
      window.removeEventListener('foodio_restaurants_updated', load);
    };
  }, [filters]);

  const pickCategory = (id: string) => {
    const next = filters.category === id ? 'all' : id;
    setFilters(prev => ({ ...prev, category: next }));
    const sp = new URLSearchParams(searchParams);
    if (next === 'all') sp.delete('category');
    else sp.set('category', next);
    setSearchParams(sp);
  };

  const resetFilters = () => {
    setFilters({
      search: '',
      location: userCoords ? 'all' : selectedLocation,
      category: 'all',
      cuisines: [],
      minRating: 0,
      deliveryFilter: 'all',
      priceRange: [],
      openOnly: false,
      sortBy: 'recommended',
    });
    setSearchParams({});
  };

  const pinTop = usePinTop();
  const visible = useMemo(() => {
    if (!userCoords) {
      const all = restaurants.map(r => ({ restaurant: r, distanceKm: undefined as number | undefined, approx: false }));
      return filters.sortBy === 'recommended' ? pinTop(all, x => x.restaurant) : all;
    }
    const list = withDistances(restaurants, userCoords).filter(x => x.distanceKm <= radiusKm);
    if (filters.sortBy !== 'recommended') return list;
    return pinTop(list.sort((a, b) => a.distanceKm - b.distanceKm), x => x.restaurant);
  }, [restaurants, userCoords, radiusKm, filters.sortBy, pinTop]);

  const activeFilterCount = useMemo(() => {
    let n = filters.cuisines.length + filters.priceRange.length;
    if (filters.minRating > 0) n += 1;
    if (filters.deliveryFilter !== 'all') n += 1;
    if (filters.openOnly) n += 1;
    return n;
  }, [filters]);

  const isSelected = (cat: (typeof categoriesData)[number]) => {
    const c = filters.category.toLowerCase();
    return c === cat.id.toLowerCase() || c === cat.name.toLowerCase() || c === cat.slug.toLowerCase();
  };

  return (
    <div className="pb-6 bg-neutral-50 min-h-screen">
      {/* ---------- Header ---------- */}
      <div
        className="bg-gradient-to-br from-[#FF7A00] to-[#FF3B14] rounded-b-[2rem] px-4 pb-5 shadow-lg shadow-orange-500/20"
        style={{ paddingTop: 'calc(var(--sat) + 14px)' }}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-white/80 text-[11px] font-semibold flex items-center gap-1">
              <MapPin className="w-3 h-3" /> Deliver to
            </p>
            <LocationSelector compact className="mt-0.5" />
          </div>
          <button
            type="button"
            onClick={() => (userCoords ? disableNearMe() : enableNearMe())}
            disabled={nearMeLoading}
            className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold transition-colors disabled:opacity-70 ${
              userCoords ? 'bg-white text-[#FF3B14]' : 'bg-white/20 text-white'
            }`}
          >
            {nearMeLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Navigation className="w-3.5 h-3.5" />}
            {nearMeLoading ? 'Finding…' : userCoords ? 'Near me: ON' : 'Near me'}
            {userCoords && !nearMeLoading && <X className="w-3 h-3" />}
          </button>
        </div>

        <h1 className="mt-3 text-white text-[24px] leading-tight font-extrabold tracking-tight">Explore</h1>

        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={() => navigate('/search')}
            className="flex-1 min-w-0 h-12 rounded-2xl bg-white shadow-md flex items-center gap-3 px-4 text-left text-neutral-400 text-sm font-medium"
          >
            <Search className="w-5 h-5 text-[#FF3B14] shrink-0" />
            <span className="truncate">Search restaurants or dishes</span>
          </button>
          <button
            type="button"
            onClick={() => setFilterOpen(true)}
            aria-label="Filters"
            className="relative w-12 h-12 rounded-2xl bg-white/20 text-white flex items-center justify-center shrink-0 active:bg-white/30"
          >
            <SlidersHorizontal className="w-5 h-5" />
            {activeFilterCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-white text-[#FF3B14] text-[10px] font-black flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ---------- Category chips ---------- */}
      <div className="mt-4 flex gap-2 overflow-x-auto no-scrollbar px-4">
        <button
          type="button"
          onClick={() => pickCategory('all')}
          className={`shrink-0 px-4 h-9 rounded-full text-xs font-extrabold transition-colors ${
            filters.category === 'all' ? 'bg-[#111418] text-white' : 'bg-white text-neutral-700 border border-neutral-200'
          }`}
        >
          All
        </button>
        {categoriesData.map(cat => (
          <button
            key={cat.id}
            type="button"
            onClick={() => pickCategory(cat.id)}
            className={`shrink-0 flex items-center gap-1.5 px-3.5 h-9 rounded-full text-xs font-extrabold transition-colors ${
              isSelected(cat) ? 'bg-[#FF3B14] text-white shadow-md shadow-orange-500/25' : 'bg-white text-neutral-700 border border-neutral-200'
            }`}
          >
            <span>{cat.icon}</span>
            <span>{cat.name}</span>
          </button>
        ))}
      </div>

      {/* ---------- Near me radius ---------- */}
      {nearMeError && (
        <div className="mx-4 mt-3 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
          {nearMeError}
        </div>
      )}
      {userCoords && (
        <div className="mt-3 px-4 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <span className="shrink-0 text-xs font-bold text-neutral-600 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[#FF3B14]" /> Within
          </span>
          {RADIUS_OPTIONS.map(km => (
            <button
              key={km}
              type="button"
              onClick={() => setRadiusKm(km)}
              className={`shrink-0 px-3 h-8 rounded-full text-xs font-bold ${
                radiusKm === km ? 'bg-[#111418] text-white' : 'bg-white text-neutral-700 border border-neutral-200'
              }`}
            >
              {km} km
            </button>
          ))}
        </div>
      )}

      {/* ---------- Count + sort ---------- */}
      <div className="mt-4 px-4 flex items-center justify-between gap-3">
        <p className="text-xs font-bold text-neutral-500 min-w-0 truncate">
          <span className="text-neutral-900 font-extrabold">{visible.length}</span>{' '}
          {userCoords ? (
            <>
              within <span className="text-[#FF3B14]">{radiusKm} km</span>
            </>
          ) : (
            <>
              in <span className="text-[#FF3B14]">{selectedLocation}</span>
            </>
          )}
        </p>
        <SortDropdown value={filters.sortBy} onChange={val => setFilters(prev => ({ ...prev, sortBy: val }))} />
      </div>

      {/* ---------- List ---------- */}
      <div className="mt-3 px-4 space-y-3">
        {loading ? (
          [0, 1, 2, 3].map(i => <RowSkeleton key={i} />)
        ) : visible.length > 0 ? (
          visible.map(v => <ExploreRow key={v.restaurant.id} r={v.restaurant} distanceKm={v.distanceKm} approx={v.approx} />)
        ) : (
          <EmptyState
            type="filter"
            title="No restaurants match"
            description={
              userCoords
                ? `Nothing within ${radiusKm} km of you. Try a bigger distance.`
                : `We couldn't find any places matching your filters in ${selectedLocation}.`
            }
            actionText="Reset filters"
            onAction={resetFilters}
          />
        )}
      </div>

      {filterOpen && (
        <RestaurantFilters
          filters={filters}
          onChange={setFilters}
          onReset={resetFilters}
          isMobileModal={true}
          onCloseMobileModal={() => setFilterOpen(false)}
          restaurantCount={visible.length}
        />
      )}
    </div>
  );
};
