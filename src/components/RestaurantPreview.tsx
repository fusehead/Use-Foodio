import React, { useState, useMemo } from 'react';
import { usePinTop } from '../services/featured';
import { Link, useNavigate } from 'react-router-dom';
import { SectionHeading } from './common/SectionHeading';
import { RestaurantCard } from './RestaurantCard';
import { Restaurant } from '../types';
import { Search, Store, Plus, Sparkles, ArrowRight, Navigation, Loader2, X } from 'lucide-react';
import { useLocation } from '../context/LocationContext';
import { LocationSelector } from './restaurants/LocationSelector';
import { ALL_BANGLADESH, districtOf, isAllLocations } from '../data/bangladeshLocations';
import { withDistances } from '../services/nearby';

const RADIUS_OPTIONS = [3, 5, 10, 20];

interface RestaurantPreviewProps {
  restaurants: Restaurant[];
  selectedCategory: string;
  onSelectRestaurant: (restaurant: Restaurant) => void;
}

export const RestaurantPreview: React.FC<RestaurantPreviewProps> = ({
  restaurants,
  selectedCategory,
  onSelectRestaurant,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [radiusKm, setRadiusKm] = useState(10);
  const { selectedLocation, setSelectedLocation, userCoords, nearMeLoading, nearMeError, enableNearMe, disableNearMe } = useLocation();
  const navigate = useNavigate();

  const goToSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  const filteredRestaurants = useMemo(() => {
    return restaurants.filter(r => {
      // Category filter
      const matchesCategory =
        selectedCategory === 'all' ||
        r.cuisine.some(c => c.toLowerCase().includes(selectedCategory.toLowerCase())) ||
        r.name.toLowerCase().includes(selectedCategory.toLowerCase()) ||
        r.popularDishes.some(d => d.toLowerCase().includes(selectedCategory.toLowerCase()));

      // Search query filter
      const matchesSearch =
        searchQuery === '' ||
        r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.cuisine.some(c => c.toLowerCase().includes(searchQuery.toLowerCase())) ||
        r.popularDishes.some(d => d.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (r.menu || []).some(
          m =>
            m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            m.category.toLowerCase().includes(searchQuery.toLowerCase())
        );

      // Area filter
      const wanted = districtOf(selectedLocation).toLowerCase();
      const matchesArea =
        !!userCoords ||
        isAllLocations(selectedLocation) ||
        districtOf(r.location).toLowerCase() === wanted ||
        districtOf(r.area).toLowerCase() === wanted;

      return matchesCategory && matchesSearch && matchesArea;
    });
  }, [restaurants, selectedCategory, searchQuery, selectedLocation, userCoords]);

  // "Near me": distance on every card, only restaurants inside the radius, nearest first
  const pinTop = usePinTop();
  const visible = useMemo(() => {
    if (!userCoords) {
      return pinTop(filteredRestaurants.map(r => ({ restaurant: r, distanceKm: undefined as number | undefined, approx: false })), x => x.restaurant);
    }
    const near = withDistances(filteredRestaurants, userCoords)
      .filter(x => x.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm);
    return pinTop(near, x => x.restaurant);
  }, [filteredRestaurants, userCoords, radiusKm, pinTop]);

  return (
    <section id="restaurants" className="py-16 sm:py-24 bg-white relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          kicker="Bangladesh Dining"
          title="Your Favorite Restaurants,"
          highlightText="All in One Place"
          description="Explore handpicked local kitchens and top-rated eateries across Bangladesh ready for fast doorstep delivery."
        />

        {/* If restaurants list is currently empty, show warm customer-facing coming-soon dining card */}
        {restaurants.length === 0 ? (
          <div className="mt-8 bg-gradient-to-br from-orange-50/80 via-white to-amber-50/60 border border-orange-100 rounded-3xl p-8 sm:p-14 text-center max-w-2xl mx-auto shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-orange-100 border border-orange-200 text-[#FF3B14] flex items-center justify-center mx-auto mb-4">
              <Store className="w-8 h-8" />
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-100/80 border border-orange-200 text-[#FF3B14] text-xs font-bold mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Bangladesh's Best Flavors Are Loading</span>
            </div>

            <h3 className="text-2xl sm:text-3xl font-extrabold text-[#111418] tracking-tight">
              Delicious Dining Coming Soon!
            </h3>
            <p className="text-sm text-neutral-600 mt-2.5 max-w-md mx-auto leading-relaxed">
              We are actively partnering with top local kitchens, biryani hubs, and cafes across Bangladesh to bring hot, fresh meals to your doorstep.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/offers"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#FF3B14] hover:bg-[#e03410] text-white text-xs font-bold shadow-lg shadow-[#FF3B14]/20 transition-all cursor-pointer"
              >
                <span>Explore Daily Offers</span>
              </Link>
              <Link
                to="/partner/apply"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white hover:bg-neutral-50 text-neutral-800 text-xs font-bold border border-neutral-200 transition-all cursor-pointer"
              >
                <span>Restaurant Owner? Partner With Us</span>
                <ArrowRight className="w-3.5 h-3.5 text-neutral-400" />
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Search, Location dropdown & Near me */}
            <div className="mb-8 flex flex-col md:flex-row md:items-center gap-3 bg-neutral-50 p-3 rounded-2xl border border-neutral-200/80">
              {/* Search Input (Enter = full search page with dishes) */}
              <form onSubmit={goToSearch} className="relative w-full md:flex-1">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search restaurant or dish..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  enterKeyHint="search"
                  className="w-full pl-10 pr-24 py-2.5 text-sm bg-white border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14] focus:border-transparent"
                />
                <button
                  type="submit"
                  disabled={!searchQuery.trim()}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-lg bg-[#FF3B14] hover:bg-[#e03410] disabled:bg-neutral-200 disabled:text-neutral-400 text-white text-xs font-bold cursor-pointer disabled:cursor-not-allowed transition-colors"
                >
                  Search
                </button>
              </form>

              {/* Location dropdown */}
              <LocationSelector className="w-full md:w-60 shrink-0" />

              {/* Near me */}
              <button
                type="button"
                onClick={userCoords ? disableNearMe : enableNearMe}
                disabled={nearMeLoading}
                className={`w-full md:w-auto shrink-0 flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-70 ${
                  userCoords
                    ? 'bg-[#FF3B14] text-white shadow-xs shadow-[#FF3B14]/30'
                    : 'bg-white text-[#FF3B14] border border-[#FF3B14]/40 hover:bg-orange-50'
                }`}
              >
                {nearMeLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
                <span>{nearMeLoading ? 'Finding you...' : userCoords ? 'Near me: ON' : 'Near me'}</span>
                {userCoords && !nearMeLoading && <X className="w-3.5 h-3.5 opacity-80" />}
              </button>
            </div>

            {nearMeError && (
              <div className="mb-6 -mt-4 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                {nearMeError}
              </div>
            )}

            {userCoords && (
              <div className="mb-6 -mt-4 flex flex-wrap items-center gap-2 text-xs">
                <span className="flex items-center gap-1.5 font-bold text-neutral-600">
                  <Navigation className="w-3.5 h-3.5 text-[#FF3B14]" /> Within
                </span>
                {RADIUS_OPTIONS.map(km => (
                  <button
                    key={km}
                    type="button"
                    onClick={() => setRadiusKm(km)}
                    className={`px-3 py-1 rounded-lg font-bold cursor-pointer transition-colors ${
                      radiusKm === km
                        ? 'bg-[#111418] text-white'
                        : 'bg-white text-neutral-700 border border-neutral-200 hover:bg-neutral-100'
                    }`}
                  >
                    {km} km
                  </button>
                ))}
                <span className="text-neutral-400 font-semibold">nearest first</span>
              </div>
            )}

            {/* Restaurants Grid */}
            {visible.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                {visible.map(v => (
                  <RestaurantCard
                    key={v.restaurant.id}
                    restaurant={v.restaurant}
                    onClick={onSelectRestaurant}
                    distanceKm={v.distanceKm}
                    distanceApprox={v.approx}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-16 bg-neutral-50 rounded-2xl border border-dashed border-neutral-200">
                <p className="text-sm font-semibold text-neutral-700">
                  {userCoords ? `No restaurants found within ${radiusKm} km of you` : 'No restaurants found matching your criteria'}
                </p>
                <p className="text-xs text-neutral-400 mt-1">
                  {userCoords
                    ? 'Try a bigger distance above.'
                    : isAllLocations(selectedLocation)
                    ? 'Try a different search.'
                    : `Nothing matches in ${selectedLocation} yet. Try another district or see all of Bangladesh.`}
                </p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedLocation(ALL_BANGLADESH);
                    if (userCoords) disableNearMe();
                  }}
                  className="mt-4 px-4 py-2 text-xs font-bold text-[#FF3B14] bg-orange-50 rounded-xl hover:bg-orange-100 transition-colors"
                >
                  Show all Bangladesh
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};
