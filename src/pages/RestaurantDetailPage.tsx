import { realOffers } from '../services/realOffers';
import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { FoodioAPI } from '../services/api';
import { Restaurant, MenuItem } from '../types';
import { MenuItemCard } from '../components/food/MenuItemCard';
import { FoodQuickViewModal } from '../components/food/FoodQuickViewModal';
import { RestaurantDetailSkeleton } from '../components/common/Skeleton';
import { EmptyState } from '../components/common/EmptyState';
import { useFavorites } from '../context/FavoritesContext';
import { IS_APP } from '../appMode';
import {
  Star,
  Clock,
  Bike,
  MapPin,
  Heart,
  Share2,
  Search,
  Phone,
  Info,
  CheckCircle2,
  ChevronRight,
  Flame,
  Tag,
} from 'lucide-react';

export const RestaurantDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const [menuSearch, setMenuSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [quickViewItem, setQuickViewItem] = useState<MenuItem | null>(null);
  const [copied, setCopied] = useState(false);

  const { isFavorite, toggleFavorite } = useFavorites();

  useEffect(() => {
    let isMounted = true;
    if (!id) return;

    setLoading(true);
    FoodioAPI.getRestaurantById(id).then(res => {
      if (isMounted) {
        setRestaurant(res.data);
        setLoading(false);
      }
    });

    // Live: when the restaurant opens / closes (partner portal or admin) update this page at once
    const refresh = () => {
      FoodioAPI.getRestaurantById(id).then(res => {
        if (isMounted && res.data) setRestaurant(res.data);
      });
    };
    window.addEventListener('foodio_restaurants_updated', refresh);

    return () => {
      isMounted = false;
      window.removeEventListener('foodio_restaurants_updated', refresh);
    };
  }, [id]);

  // a discount price, or "Offer" in the dish or category name (for offers given by promo code)
  const isSpecial = (item: MenuItem) =>
    item.available !== false &&
    ((!!item.originalPrice && item.originalPrice > item.price) || /\boffer\b/i.test(`${item.name} ${item.category}`));

  // Extract menu categories
  const menuCategories = useMemo(() => {
    if (!restaurant) return [];
    const set = new Set<string>();
    restaurant.menu.forEach(item => set.add(item.category));
    return ['All', ...Array.from(set)];
  }, [restaurant]);

  // Filter menu items by selected category and menuSearch
  const filteredMenuItems = useMemo(() => {
    if (!restaurant) return [];
    return restaurant.menu.filter(item => {
      const matchesCategory =
        selectedCategory === 'All' || item.category === selectedCategory;
      const matchesSearch =
        menuSearch === '' ||
        item.name.toLowerCase().includes(menuSearch.toLowerCase()) ||
        item.description.toLowerCase().includes(menuSearch.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [restaurant, selectedCategory, menuSearch]);

  const handleShare = () => {
    try {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // fallback
    }
  };

  if (loading) {
    return (
      <div className="pt-24 min-h-screen bg-white">
        <RestaurantDetailSkeleton />
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div className="pt-28 min-h-screen bg-neutral-50 flex items-center justify-center p-4">
        <EmptyState
          type="error"
          title="Restaurant not found"
          description="We couldn't locate this restaurant in our Bangladesh catalog."
          actionText="Back to Restaurants"
          onAction={() => (window.location.href = '/restaurants')}
        />
      </div>
    );
  }

  const favorited = isFavorite(restaurant.id);

  return (
    <div className={`min-h-screen bg-neutral-50/40 pb-24 ${IS_APP ? 'pt-0' : 'pt-20'}`}>
      {/* Breadcrumb Navigation */}
      <div className={`bg-white border-b border-neutral-100 py-3 ${IS_APP ? 'hidden' : ''}`}>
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
            <span className="text-neutral-900 font-semibold truncate">{restaurant.name}</span>
          </nav>
        </div>
      </div>

      <div className={IS_APP ? 'mx-auto' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6'}>
        {/* Restaurant Hero Card */}
        <div className={IS_APP ? 'bg-white rounded-b-[2rem] overflow-hidden shadow-md' : 'bg-white rounded-3xl overflow-hidden border border-neutral-200/80 shadow-sm'}>
          {/* Cover Image */}
          <div className={`relative w-full overflow-hidden bg-neutral-900 ${IS_APP ? 'h-80' : 'h-60 sm:h-80'}`}>
            <img loading="lazy" decoding="async"
              src={restaurant.image}
              alt={restaurant.name}
              className="w-full h-full object-cover opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

            {/* Quick Actions (Favorite & Share) on top right of cover */}
            <div className="absolute top-4 right-4 flex items-center gap-2 z-10" style={IS_APP ? { top: 'calc(var(--sat) + 12px)' } : undefined}>
              <button
                type="button"
                onClick={() => toggleFavorite(restaurant.id)}
                className="w-10 h-10 rounded-full bg-white/90 backdrop-blur-xs flex items-center justify-center text-neutral-700 hover:text-rose-500 shadow-md transition-all active:scale-95 cursor-pointer"
                aria-label="Toggle favorite"
              >
                <Heart
                  className={`w-5 h-5 transition-colors ${
                    favorited ? 'fill-rose-500 text-rose-500' : ''
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="w-10 h-10 rounded-full bg-white/90 backdrop-blur-xs flex items-center justify-center text-neutral-700 hover:text-neutral-900 shadow-md transition-all active:scale-95 cursor-pointer"
                aria-label="Share restaurant"
              >
                <Share2 className="w-5 h-5" />
              </button>
            </div>

            {copied && (
              <div className="absolute top-16 right-4 bg-neutral-900/90 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-lg flex items-center gap-1.5 animate-fadeIn z-20">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Link copied to clipboard!</span>
              </div>
            )}

            {/* Overlay Meta on Cover */}
            <div className="absolute bottom-6 left-6 right-6 text-white flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="flex items-center gap-4">
                <img loading="lazy" decoding="async"
                  src={restaurant.logo || restaurant.image}
                  alt=""
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-white shadow-xl shrink-0"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                        restaurant.isOpen
                          ? 'bg-emerald-500 text-white'
                          : 'bg-neutral-800 text-neutral-300'
                      }`}
                    >
                      {restaurant.isOpen ? 'Open Now' : restaurant.closedBySchedule && restaurant.nextOpenText ? `Closed · ${restaurant.nextOpenText}` : 'Closed for Orders'}
                    </span>
                    <span className="text-xs text-neutral-300">{restaurant.priceRange}</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
                    {restaurant.name}
                  </h1>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-200 mt-1">
                    <span>{restaurant.cuisine.join(' · ')}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-orange-400" />
                      {restaurant.area}, {restaurant.location}
                    </span>
                  </div>
                </div>
              </div>

              {/* Badges Bar on desktop */}
              <div className="flex items-center gap-3 shrink-0">
                <div className="bg-black/50 backdrop-blur-md px-3 py-2 rounded-xl text-center border border-white/10">
                  <div className="flex items-center justify-center gap-1 text-sm font-bold text-amber-400">
                    <Star className="w-4 h-4 fill-current" />
                    <span>{restaurant.reviewCount > 0 ? restaurant.rating.toFixed(1) : 'New'}</span>
                  </div>
                  <div className="text-[10px] text-neutral-300">
                    {restaurant.reviewCount > 0 ? `${restaurant.reviewCount} review${restaurant.reviewCount > 1 ? 's' : ''}` : 'No reviews yet'}
                  </div>
                </div>

                <div className="bg-black/50 backdrop-blur-md px-3 py-2 rounded-xl text-center border border-white/10">
                  <div className="flex items-center justify-center gap-1 text-sm font-bold text-white">
                    <Clock className="w-4 h-4 text-orange-400" />
                    <span>{restaurant.deliveryTime}</span>
                  </div>
                  <div className="text-[10px] text-neutral-300">Delivery Time</div>
                </div>

                <div className="bg-black/50 backdrop-blur-md px-3 py-2 rounded-xl text-center border border-white/10">
                  <div className="flex items-center justify-center gap-1 text-sm font-bold text-white">
                    <Bike className="w-4 h-4 text-orange-400" />
                    <span>
                      {restaurant.deliveryFee === 0 ? 'Free' : restaurant.deliveryFeeFormatted}
                    </span>
                  </div>
                  <div className="text-[10px] text-neutral-300">Delivery Fee</div>
                </div>
              </div>
            </div>
          </div>

          {/* Restaurant Offers Strip */}
          {realOffers(restaurant.offers).length > 0 && (
            <div className="p-4 bg-orange-50/70 border-t border-orange-100 flex flex-wrap items-center gap-3 text-xs text-neutral-800">
              <span className="font-bold text-[#FF3B14] flex items-center gap-1 shrink-0">
                <Tag className="w-4 h-4" /> Available Offers:
              </span>
              {realOffers(restaurant.offers).map((offer, idx) => (
                <span
                  key={idx}
                  className="bg-white border border-orange-200/80 px-2.5 py-1 rounded-lg text-neutral-700 font-medium"
                >
                  {offer}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Two-Column Section: Menu on left/center, Info Sidebar on right */}
        <div className={`grid grid-cols-1 lg:grid-cols-12 gap-8 items-start ${IS_APP ? 'mt-5 px-4' : 'mt-8'}`}>
          {/* Left Column: Menu Search & Items (8 Cols) */}
          <div className="lg:col-span-8 space-y-6">
            {/* Menu Header & Search Bar */}
            <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
              <h2 className="text-xl font-extrabold text-neutral-900 shrink-0">
                Menu & Dishes
              </h2>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-3 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search menu..."
                  value={menuSearch}
                  onChange={e => setMenuSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-neutral-50 hover:bg-neutral-100/70 focus:bg-white border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14] focus:border-transparent"
                />
              </div>
            </div>

            {/* Menu Categories Horizontal Filter Bar */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {menuCategories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold shrink-0 transition-colors cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-[#111418] text-white shadow-xs'
                      : 'bg-white text-neutral-600 hover:text-neutral-900 border border-neutral-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {!restaurant.isOpen && (
              <div className="mb-4 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs sm:text-sm font-semibold text-amber-800">
                {restaurant.name} is not taking orders right now.{' '}
                {restaurant.closedBySchedule && restaurant.nextOpenText
                  ? `${restaurant.nextOpenText} (Bangladesh time). You can look at the menu now and order once it opens.`
                  : 'You can look at the menu, and ordering opens again as soon as the restaurant is back.'}
              </div>
            )}

            {/* Dishes the restaurant has put on offer (a discount price) always come first */}
            {selectedCategory === 'All' && menuSearch === '' && restaurant.menu.some(isSpecial) && (
              <section className="mb-6 rounded-3xl bg-orange-50 border border-orange-100 p-4 sm:p-5">
                <h2 className="text-lg font-black text-neutral-900 mb-3">🔥 Special Offers</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {restaurant.menu.filter(isSpecial).map(item => (
                    <MenuItemCard
                      key={`special-${item.id}`}
                      item={item}
                      onQuickView={setQuickViewItem}
                      restaurantDeliveryFee={restaurant.deliveryFee}
                      closed={!restaurant.isOpen}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Menu Item Cards Grid */}
            {filteredMenuItems.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredMenuItems.map(item => (
                  <MenuItemCard
                    key={item.id}
                    item={item}
                    onQuickView={setQuickViewItem}
                    restaurantDeliveryFee={restaurant.deliveryFee}
                    closed={!restaurant.isOpen}
                  />
                ))}
              </div>
            ) : restaurant.menu.length === 0 ? (
              <EmptyState
                type="filter"
                title="Menu updating soon"
                description="This restaurant has newly onboarded and their kitchen is updating the menu items."
                actionText="Explore other restaurants"
                onAction={() => (window.location.href = '/restaurants')}
              />
            ) : (
              <EmptyState
                type="search"
                title="No dishes found"
                description={`No menu items match "${menuSearch}".`}
                actionText="Reset Search"
                onAction={() => setMenuSearch('')}
              />
            )}
          </div>

          {/* Right Column: Restaurant Info Card (4 Cols) */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-2xl border border-neutral-200/90 p-5 shadow-xs space-y-5 sticky top-24">
              <div className="flex items-center gap-2 text-neutral-900 font-bold text-sm pb-3 border-b border-neutral-100">
                <Info className="w-4 h-4 text-[#FF3B14]" />
                <span>Restaurant Information</span>
              </div>

              {/* About */}
              <div>
                <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wider mb-1">
                  About
                </h4>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  {restaurant.about}
                </p>
              </div>

              {/* Opening hours & Address */}
              <div className="space-y-3 pt-2 border-t border-neutral-100 text-xs">
                <div>
                  <span className="font-bold text-neutral-700 block">Opening Hours</span>
                  <span className="text-neutral-500">{restaurant.openingHours}</span>
                </div>

                <div>
                  <span className="font-bold text-neutral-700 block">Address</span>
                  <span className="text-neutral-500">{restaurant.address}</span>
                </div>

                <div>
                  <span className="font-bold text-neutral-700 block">Minimum Order</span>
                  <span className="text-neutral-500">
                    {restaurant.minimumOrderFormatted}
                  </span>
                </div>

                <div>
                  <span className="font-bold text-neutral-700 block">Phone</span>
                  <span className="text-neutral-500 flex items-center gap-1.5 mt-0.5">
                    <Phone className="w-3.5 h-3.5 text-neutral-400" />
                    <span>{restaurant.phone}</span>
                  </span>
                </div>
              </div>

              {/* Note on Bangladesh Delivery */}
              <div className="pt-3 border-t border-neutral-100 bg-orange-50/60 p-3 rounded-xl border border-orange-200/60 text-[11px] text-neutral-700 space-y-1">
                <div className="font-bold text-[#FF3B14] flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Direct Local Delivery
                </div>
                <div>
                  Orders are picked up directly by Foodio riders in sealed thermal packs.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Food Quick View Modal */}
      <FoodQuickViewModal
        item={quickViewItem}
        onClose={() => setQuickViewItem(null)}
        restaurantDeliveryFee={restaurant.deliveryFee}
        closed={!restaurant.isOpen}
      />
    </div>
  );
};
