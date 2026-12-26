import React, { useState, useEffect, useMemo } from 'react';
import { usePinTop } from '../services/featured';
import { useParams, Link } from 'react-router-dom';
import { FoodioAPI } from '../services/api';
import { categoriesData } from '../data/categories';
import { Restaurant, MenuItem, Category } from '../types';
import { RestaurantCard } from '../components/RestaurantCard';
import { MenuItemCard } from '../components/food/MenuItemCard';
import { FoodQuickViewModal } from '../components/food/FoodQuickViewModal';
import { SortDropdown, SortOption } from '../components/restaurants/SortDropdown';
import { RestaurantCardSkeleton } from '../components/common/Skeleton';
import { EmptyState } from '../components/common/EmptyState';
import { useLocation } from '../context/LocationContext';
import { ChevronRight, ArrowRight } from 'lucide-react';

export const CategoryPage: React.FC = () => {
  const { category: categorySlug } = useParams<{ category: string }>();
  const { selectedLocation } = useLocation();

  const [loading, setLoading] = useState(true);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [popularDishes, setPopularDishes] = useState<MenuItem[]>([]);
  const [quickViewItem, setQuickViewItem] = useState<MenuItem | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('recommended');

  const pinTop = usePinTop();
  const categoryMeta: Category | undefined = useMemo(() => {
    return categoriesData.find(
      c =>
        c.slug.toLowerCase() === categorySlug?.toLowerCase() ||
        c.id.toLowerCase() === categorySlug?.toLowerCase()
    );
  }, [categorySlug]);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    const queryKey = categoryMeta?.name || categorySlug || '';

    Promise.all([
      FoodioAPI.getRestaurants({ category: queryKey, sortBy }),
      FoodioAPI.searchFoods(queryKey),
    ]).then(([resRestaurants, resFoods]) => {
      if (isMounted) {
        setRestaurants(resRestaurants.data);
        setPopularDishes(resFoods.data.slice(0, 6));
        setLoading(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [categorySlug, categoryMeta, sortBy]);

  const categoryTitle = categoryMeta ? categoryMeta.name : categorySlug || 'Category';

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
              Categories
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
            <span className="text-neutral-900 font-semibold">{categoryTitle}</span>
          </nav>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        {/* Category Hero Banner */}
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#121418] to-[#1e232a] text-white p-6 sm:p-10 mb-10 shadow-sm border border-neutral-800">
          <div className="relative z-10 max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FF5E1E]">
              <span className="text-lg">{categoryMeta?.icon || '🍴'}</span>
              <span>Bangladesh Specialty</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              Best {categoryTitle} Near You
            </h1>

            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed max-w-xl">
              {categoryMeta?.description ||
                `Explore top kitchens in ${selectedLocation} preparing delicious ${categoryTitle} for fast doorstep delivery.`}
            </p>
          </div>

          {categoryMeta && (
            <div className="hidden md:block absolute right-8 top-1/2 -translate-y-1/2 w-48 h-48 rounded-2xl overflow-hidden shadow-2xl border-2 border-white/10 opacity-90">
              <img loading="lazy" decoding="async"
                src={categoryMeta.image}
                alt={categoryMeta.name}
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </div>

        {/* Popular Dishes Strip */}
        {popularDishes.length > 0 && (
          <div className="mb-12">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg sm:text-xl font-bold text-neutral-900">
                Popular {categoryTitle} Dishes in Bangladesh
              </h2>
              <span className="text-xs text-neutral-500 font-medium">Quick Add to Cart</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {popularDishes.map(dish => (
                <MenuItemCard
                  key={dish.id}
                  item={dish}
                  onQuickView={setQuickViewItem}
                />
              ))}
            </div>
          </div>
        )}

        {/* Restaurants Serving This Category */}
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
            <div>
              <h2 className="text-xl font-extrabold text-neutral-900">
                Restaurants Serving {categoryTitle}
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                {restaurants.length} {restaurants.length === 1 ? 'place' : 'places'} found in Bangladesh
              </p>
            </div>

            <SortDropdown value={sortBy} onChange={setSortBy} />
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map(n => (
                <RestaurantCardSkeleton key={n} />
              ))}
            </div>
          ) : restaurants.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {(sortBy === 'recommended' ? pinTop(restaurants, r => r) : restaurants).map(r => (
                <RestaurantCard key={r.id} restaurant={r} />
              ))}
            </div>
          ) : (
            <EmptyState
              type="filter"
              title={`No ${categoryTitle} restaurants found`}
              description="Try browsing all restaurants or checking another category."
              actionText="Browse All Restaurants"
              onAction={() => (window.location.href = '/restaurants')}
            />
          )}
        </div>
      </div>

      {/* Quick View Modal */}
      <FoodQuickViewModal
        item={quickViewItem}
        onClose={() => setQuickViewItem(null)}
      />
    </div>
  );
};
