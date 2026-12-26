import React, { useState, useEffect, useMemo } from 'react';
import { usePinTop } from '../services/featured';
import { useCityStates, isCityOpen } from '../services/serviceAreas';
import { IS_APP } from '../appMode';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { FoodioAPI } from '../services/api';
import { categoriesData } from '../data/categories';
import { Restaurant, FilterState } from '../types';
import { RestaurantCard } from '../components/RestaurantCard';
import { RestaurantFilters } from '../components/restaurants/RestaurantFilters';
import { LocationSelector } from '../components/restaurants/LocationSelector';
import { SortDropdown, SortOption } from '../components/restaurants/SortDropdown';
import { RestaurantCardSkeleton } from '../components/common/Skeleton';
import { EmptyState } from '../components/common/EmptyState';
import { useLocation } from '../context/LocationContext';
import { withDistances } from '../services/nearby';
import { Search, SlidersHorizontal, MapPin, Navigation, Loader2, X } from 'lucide-react';

const RADIUS_OPTIONS = [3, 5, 10, 20];

export const RestaurantsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { selectedLocation, userCoords, nearMeLoading, nearMeError, outOfCoverage, enableNearMe, disableNearMe } = useLocation();
  const [radiusKm, setRadiusKm] = useState(10);
  const cityStates = useCityStates();

  const initialCategory = searchParams.get('category') || 'all';
  const initialSearch = searchParams.get('q') || '';

  const [loading, setLoading] = useState(true);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const [filters, setFilters] = useState<FilterState>({
    search: initialSearch,
    location: selectedLocation,
    category: initialCategory,
    cuisines: [],
    minRating: 0,
    deliveryFilter: 'all',
    priceRange: [],
    openOnly: false,
    sortBy: 'recommended',
  });

  // Keep location in sync with global location context
  // In "Near me" mode the district filter is off: we show everything around the customer.
  useEffect(() => {
    setFilters(prev => ({ ...prev, location: userCoords ? 'all' : selectedLocation }));
  }, [selectedLocation, userCoords]);

  // Keep category in sync with URL searchParams
  useEffect(() => {
    const cat = searchParams.get('category') || 'all';
    const q = searchParams.get('q') || '';
    setFilters(prev => ({ ...prev, category: cat, search: q }));
  }, [searchParams]);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    const loadData = () => {
      FoodioAPI.getRestaurants(filters).then(res => {
        if (isMounted) {
          setRestaurants(res.data);
          setLoading(false);
        }
      });
    };

    loadData();

    // Listen to real-time additions/edits from admin and firestore
    const handleUpdate = () => {
      loadData();
    };
    window.addEventListener('foodio_restaurants_updated', handleUpdate);

    return () => {
      isMounted = false;
      window.removeEventListener('foodio_restaurants_updated', handleUpdate);
    };
  }, [filters]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (filters.search.trim()) {
      navigate(`/search?q=${encodeURIComponent(filters.search.trim())}`);
    }
  };

  const handleCategoryClick = (categoryId: string) => {
    const newCat = filters.category === categoryId ? 'all' : categoryId;
    setFilters(prev => ({ ...prev, category: newCat }));
    if (newCat === 'all') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', newCat);
    }
    setSearchParams(searchParams);
  };

  const handleResetFilters = () => {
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

  // "Near me": attach distance, keep only restaurants inside the radius, nearest first.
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
    let count = 0;
    if (filters.cuisines.length > 0) count += filters.cuisines.length;
    if (filters.minRating > 0) count += 1;
    if (filters.deliveryFilter !== 'all') count += 1;
    if (filters.priceRange.length > 0) count += filters.priceRange.length;
    if (filters.openOnly) count += 1;
    return count;
  }, [filters]);

  return (
    <div className="min-h-screen bg-neutral-50/50 pt-24 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className={`py-6 sm:py-8 ${IS_APP ? 'hidden' : ''}`}>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#FF3B14] mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FF3B14]" />
            <span>Bangladesh Dining</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#111418] tracking-tight">
            Explore Restaurants
          </h1>
          <p className="mt-2 text-sm sm:text-base text-neutral-500 max-w-xl">
            {userCoords
              ? 'Showing restaurants closest to your current location.'
              : `Discover great food from restaurants around you in ${selectedLocation}.`}
          </p>
        </div>

        {/* Search & Location Bar */}
        <div className={`bg-white p-3 rounded-2xl border border-neutral-200 shadow-sm gap-3 mb-6 ${IS_APP ? 'flex flex-wrap items-center !gap-2 !mb-5' : 'flex flex-col md:flex-row items-center'}`}>
          {/* Location Selector */}
          <LocationSelector className={IS_APP ? 'order-2 flex-1 min-w-[9rem]' : 'w-full md:w-64 shrink-0'} />

          {/* Near me */}
          <button
            type="button"
            onClick={userCoords ? disableNearMe : enableNearMe}
            disabled={nearMeLoading}
            className={`${IS_APP ? 'order-3 w-auto' : 'w-full md:w-auto'} shrink-0 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-70 ${
              userCoords
                ? 'bg-[#FF3B14] text-white shadow-xs shadow-[#FF3B14]/30'
                : 'bg-white text-neutral-800 border border-neutral-200 hover:border-[#FF3B14] hover:text-[#FF3B14]'
            }`}
          >
            {nearMeLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
            <span>{nearMeLoading ? 'Finding you...' : userCoords ? 'Near me: ON' : 'Near me'}</span>
            {userCoords && !nearMeLoading && <X className="w-3.5 h-3.5 opacity-80" />}
          </button>

          {/* Search Input */}
          <form onSubmit={handleSearchSubmit} className={`relative flex-1 w-full ${IS_APP ? 'order-1 basis-full' : ''}`}>
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3.5 pointer-events-none" />
            <input
              type="text"
              placeholder="Search restaurants or food (e.g. Burger, Kacchi, Pizza)..."
              value={filters.search}
              onChange={e => setFilters({ ...filters, search: e.target.value })}
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-neutral-50 hover:bg-neutral-100/70 focus:bg-white border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14] focus:border-transparent transition-colors"
            />
          </form>

          {/* Mobile Filter Toggle Button */}
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className={`lg:hidden ${IS_APP ? 'order-4 w-auto' : 'w-full md:w-auto'} flex items-center justify-center gap-2 px-4 py-2.5 bg-neutral-900 text-white rounded-xl text-xs font-bold cursor-pointer`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}</span>
          </button>
        </div>

        {nearMeError && (
          <div className="mb-6 -mt-3 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
            {nearMeError}
          </div>
        )}

        {!outOfCoverage && !isCityOpen(selectedLocation, cityStates) && (
          <div className="mb-6 -mt-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold px-4 py-3">
            Foodio ordering is paused in {selectedLocation} right now. You can still look around, but orders will open again soon.
          </div>
        )}

        {outOfCoverage && (
          <div className="mb-6 -mt-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold px-4 py-3">
            Foodio is not in your area yet. We currently deliver in Narsingdi, Chattogram, Cox's Bazar and Sylhet.
          </div>
        )}

        {userCoords && (
          <div className="mb-6 -mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="flex items-center gap-1.5 font-bold text-neutral-600">
              <MapPin className="w-3.5 h-3.5 text-[#FF3B14]" />
              Within
            </span>
            {RADIUS_OPTIONS.map(km => (
              <button
                key={km}
                type="button"
                onClick={() => setRadiusKm(km)}
                className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                  radiusKm === km
                    ? 'bg-[#111418] text-white'
                    : 'bg-white text-neutral-700 border border-neutral-200 hover:bg-neutral-100'
                }`}
              >
                {km} km
              </button>
            ))}
          </div>
        )}

        {/* Horizontal Category Carousel */}
        <div className="mb-8">
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            <button
              onClick={() => handleCategoryClick('all')}
              className={`px-4 py-2 rounded-xl text-xs font-bold shrink-0 transition-all cursor-pointer ${
                filters.category === 'all'
                  ? 'bg-[#111418] text-white shadow-xs'
                  : 'bg-white text-neutral-700 hover:bg-neutral-100 border border-neutral-200'
              }`}
            >
              All Restaurants
            </button>

            {categoriesData.map(cat => {
              const isSelected =
                filters.category.toLowerCase() === cat.id.toLowerCase() ||
                filters.category.toLowerCase() === cat.name.toLowerCase() ||
                filters.category.toLowerCase() === cat.slug.toLowerCase();

              return (
                <button
                  key={cat.id}
                  onClick={() => handleCategoryClick(cat.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#FF3B14] text-white shadow-xs shadow-[#FF3B14]/30'
                      : 'bg-white text-neutral-700 hover:bg-orange-50/60 hover:text-[#FF3B14] border border-neutral-200'
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Layout: Left Sidebar Filters + Restaurant Grid */}
        <div className="flex gap-8 items-start">
          {/* Desktop Left Sidebar Filters */}
          <RestaurantFilters
            filters={filters}
            onChange={setFilters}
            onReset={handleResetFilters}
            restaurantCount={visible.length}
          />

          {/* Right Main Content */}
          <div className="flex-1 min-w-0">
            {/* Meta toolbar: Count & Sort */}
            <div className="flex items-center justify-between mb-5">
              <div className="text-xs font-bold text-neutral-500">
                Showing{' '}
                <span className="text-neutral-900 font-extrabold">{visible.length}</span>{' '}
                {userCoords ? (
                  <>restaurants within <span className="text-[#FF3B14]">{radiusKm} km</span> of you</>
                ) : (
                  <>restaurants in <span className="text-[#FF3B14]">{selectedLocation}</span></>
                )}
              </div>

              <SortDropdown
                value={filters.sortBy}
                onChange={val => setFilters({ ...filters, sortBy: val })}
              />
            </div>

            {/* Restaurant Cards Grid / Loading / Empty */}
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map(n => (
                  <RestaurantCardSkeleton key={n} />
                ))}
              </div>
            ) : visible.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {visible.map(v => (
                  <RestaurantCard
                    key={v.restaurant.id}
                    restaurant={v.restaurant}
                    distanceKm={v.distanceKm}
                    distanceApprox={v.approx}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                type="filter"
                title="No restaurants match your filters"
                description={
                  userCoords
                    ? `No restaurants found within ${radiusKm} km of you. Try a bigger distance.`
                    : `We couldn't find any places matching your criteria in ${selectedLocation}.`
                }
                actionText="Reset All Filters"
                onAction={handleResetFilters}
              />
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Modal */}
      {mobileFilterOpen && (
        <RestaurantFilters
          filters={filters}
          onChange={setFilters}
          onReset={handleResetFilters}
          isMobileModal={true}
          onCloseMobileModal={() => setMobileFilterOpen(false)}
          restaurantCount={visible.length}
        />
      )}
    </div>
  );
};
