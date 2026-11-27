import React, { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { FoodioAPI } from '../services/api';
import { Restaurant, MenuItem } from '../types';
import { RestaurantCard } from '../components/RestaurantCard';
import { MenuItemCard } from '../components/food/MenuItemCard';
import { FoodQuickViewModal } from '../components/food/FoodQuickViewModal';
import { RestaurantCardSkeleton, FoodItemSkeleton } from '../components/common/Skeleton';
import { EmptyState } from '../components/common/EmptyState';
import { Search, ChevronRight, Store, UtensilsCrossed } from 'lucide-react';

export const SearchPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const query = searchParams.get('q') || '';

  const [inputVal, setInputVal] = useState(query);
  const [activeTab, setActiveTab] = useState<'restaurants' | 'food'>('restaurants');
  const [loading, setLoading] = useState(true);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [foods, setFoods] = useState<MenuItem[]>([]);
  const [quickViewItem, setQuickViewItem] = useState<MenuItem | null>(null);

  useEffect(() => {
    setInputVal(query);
  }, [query]);

  useEffect(() => {
    let isMounted = true;
    if (!query.trim()) {
      setRestaurants([]);
      setFoods([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    Promise.all([
      FoodioAPI.getRestaurants({ search: query }),
      FoodioAPI.searchFoods(query),
    ]).then(([resRestaurants, resFoods]) => {
      if (isMounted) {
        setRestaurants(resRestaurants.data);
        setFoods(resFoods.data);
        setLoading(false);

        // Auto select tab if one has results and other doesn't
        if (resRestaurants.data.length === 0 && resFoods.data.length > 0) {
          setActiveTab('food');
        } else if (resRestaurants.data.length > 0 && resFoods.data.length === 0) {
          setActiveTab('restaurants');
        }
      }
    });

    return () => {
      isMounted = false;
    };
  }, [query]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputVal.trim()) {
      setSearchParams({ q: inputVal.trim() });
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
            <Link to="/restaurants" className="hover:text-neutral-900 transition-colors">
              Restaurants
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
            <span className="text-neutral-900 font-semibold truncate">Search Results</span>
          </nav>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        {/* Search Input Banner */}
        <div className="bg-white p-5 rounded-3xl border border-neutral-200/90 shadow-sm mb-8">
          <form onSubmit={handleSearchSubmit} className="relative max-w-2xl mx-auto">
            <Search className="w-5 h-5 text-neutral-400 absolute left-4 top-3.5 pointer-events-none" />
            <input
              type="text"
              placeholder="Search for restaurants, burgers, biriyani, pizza..."
              value={inputVal}
              onChange={e => setInputVal(e.target.value)}
              className="w-full pl-12 pr-28 py-3 text-sm sm:text-base bg-neutral-50 focus:bg-white border border-neutral-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14] focus:border-transparent transition-all"
            />
            <button
              type="submit"
              className="absolute right-2 top-2 bottom-2 px-5 bg-[#FF3B14] text-white rounded-xl text-xs font-bold hover:bg-[#e02600] transition-colors cursor-pointer"
            >
              Search
            </button>
          </form>

          {/* Quick chips */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-neutral-500">
            <span className="font-semibold text-neutral-400">Popular searches:</span>
            {['Burger', 'Kacchi', 'Pizza', 'Chicken', 'Chinese', 'Chai'].map(term => (
              <button
                key={term}
                type="button"
                onClick={() => setSearchParams({ q: term })}
                className="px-2.5 py-1 bg-neutral-100 hover:bg-orange-50 hover:text-[#FF3B14] rounded-lg transition-colors cursor-pointer"
              >
                {term}
              </button>
            ))}
          </div>
        </div>

        {/* Results Heading */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111418] tracking-tight">
              Search Results for <span className="text-[#FF3B14]">"{query}"</span>
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-neutral-500">
              Found {restaurants.length} restaurants and {foods.length} food items in Bangladesh
            </p>
          </div>

          {/* Tabs: Restaurants & Food */}
          <div className="flex items-center gap-1.5 p-1 bg-white border border-neutral-200 rounded-xl shadow-xs shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('restaurants')}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'restaurants'
                  ? 'bg-[#111418] text-white shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span>Restaurants ({restaurants.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('food')}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'food'
                  ? 'bg-[#111418] text-white shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <UtensilsCrossed className="w-3.5 h-3.5" />
              <span>Food Items ({foods.length})</span>
            </button>
          </div>
        </div>

        {/* Results Display */}
        {loading ? (
          activeTab === 'restaurants' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map(n => (
                <RestaurantCardSkeleton key={n} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map(n => (
                <FoodItemSkeleton key={n} />
              ))}
            </div>
          )
        ) : activeTab === 'restaurants' ? (
          restaurants.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {restaurants.map(r => (
                <RestaurantCard key={r.id} restaurant={r} />
              ))}
            </div>
          ) : (
            <EmptyState
              type="search"
              title={`No restaurants matching "${query}"`}
              description="Check the Food Items tab or try another keyword."
              actionText="View Food Items"
              onAction={() => setActiveTab('food')}
            />
          )
        ) : foods.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {foods.map(item => (
              <MenuItemCard
                key={item.id}
                item={item}
                onQuickView={setQuickViewItem}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            type="search"
            title={`No food dishes matching "${query}"`}
            description="Check the Restaurants tab or try searching for another dish."
            actionText="View Restaurants"
            onAction={() => setActiveTab('restaurants')}
          />
        )}
      </div>

      {/* Quick View Modal */}
      <FoodQuickViewModal
        item={quickViewItem}
        onClose={() => setQuickViewItem(null)}
      />
    </div>
  );
};
