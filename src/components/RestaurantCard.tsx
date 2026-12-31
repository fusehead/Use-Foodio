import { realOffers } from '../services/realOffers';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Restaurant } from '../types';
import { Star, Clock, Bike, Heart, Tag, MapPin } from 'lucide-react';
import { formatDistance } from '../services/nearby';
import { useFavorites } from '../context/FavoritesContext';

interface RestaurantCardProps {
  restaurant: Restaurant;
  onClick?: (restaurant: Restaurant) => void;
  /** Straight-line distance from the customer ("Near me" mode). */
  distanceKm?: number;
  /** True when the restaurant has no exact map pin yet. */
  distanceApprox?: boolean;
}

export const RestaurantCard: React.FC<RestaurantCardProps> = ({ restaurant, onClick, distanceKm, distanceApprox }) => {
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite } = useFavorites();
  const favorited = isFavorite(restaurant.id);

  const handleClick = () => {
    if (onClick) {
      onClick(restaurant);
    } else {
      navigate(`/restaurants/${restaurant.id}`);
    }
  };

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFavorite(restaurant.id);
  };

  return (
    <div
      onClick={handleClick}
      className="bg-white rounded-2xl border border-neutral-200/80 hover:border-orange-200 overflow-hidden shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col cursor-pointer group relative"
    >
      {/* Cover Image Container */}
      <div className="relative h-44 sm:h-48 overflow-hidden bg-neutral-100">
        <img
          src={restaurant.image}
          alt={restaurant.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />

        {/* Favorite Button */}
        <button
          type="button"
          onClick={handleFavoriteClick}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 backdrop-blur-xs flex items-center justify-center text-neutral-700 hover:text-rose-500 hover:bg-white shadow-sm transition-all z-10"
          aria-label={favorited ? 'Remove from favorites' : 'Add to favorites'}
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              favorited ? 'fill-rose-500 text-rose-500' : 'text-neutral-600'
            }`}
          />
        </button>

        {/* Offer Badge if available */}
        {realOffers(restaurant.offers).length > 0 && (
          <div className="absolute top-3 left-3 bg-[#FF3B14] text-white text-[11px] font-bold px-2 py-0.5 rounded-md shadow-xs flex items-center gap-1 z-10">
            <Tag className="w-3 h-3" />
            <span>{realOffers(restaurant.offers)[0].split(' ')[0]} {realOffers(restaurant.offers)[0].split(' ')[1]}</span>
          </div>
        )}

        {/* Distance from the customer (Near me) */}
        {typeof distanceKm === 'number' && (
          <div className="absolute bottom-2.5 left-3 z-10 bg-white/95 text-neutral-900 text-[10px] font-bold px-2 py-0.5 rounded-md shadow-xs flex items-center gap-1">
            <MapPin className="w-3 h-3 text-[#FF3B14]" />
            <span>
              {distanceApprox ? '~' : ''}
              {formatDistance(distanceKm)} away
            </span>
          </div>
        )}

        {/* Open/Closed status */}
        <div className="absolute bottom-2.5 right-3 z-10">
          <span
            className={`px-2 py-0.5 rounded-md text-[10px] font-bold shadow-xs ${
              restaurant.isOpen
                ? 'bg-emerald-600/90 text-white backdrop-blur-xs'
                : 'bg-neutral-900/90 text-neutral-300 backdrop-blur-xs'
            }`}
          >
            {restaurant.isOpen ? 'Open Now' : restaurant.closedBySchedule && restaurant.nextOpenText ? restaurant.nextOpenText : 'Closed'}
          </span>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Logo & Title */}
          <div className="flex items-start gap-3">
            <img loading="lazy" decoding="async"
              src={restaurant.logo || restaurant.image}
              alt=""
              className="w-9 h-9 rounded-xl object-cover border border-neutral-100 shadow-xs shrink-0 mt-0.5"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-1">
                <h3 className="text-base font-bold text-neutral-900 group-hover:text-[#FF3B14] transition-colors truncate">
                  {restaurant.name}
                </h3>
                <span className="text-xs font-semibold text-neutral-400 shrink-0">
                  {restaurant.priceRange}
                </span>
              </div>

              {/* Unboxed Cuisines */}
              <div className="flex items-center gap-1 text-xs text-neutral-500 mt-0.5 truncate font-medium">
                {restaurant.cuisine.map((c, i) => (
                  <React.Fragment key={c}>
                    <span>{c}</span>
                    {i < restaurant.cuisine.length - 1 && (
                      <span className="text-neutral-300">·</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>

          {/* Delivery & Min Order Meta Bar */}
          <div className="mt-3.5 pt-3 border-t border-neutral-100 flex items-center justify-between text-xs text-neutral-600">
            {/* Rating */}
            <div className="flex items-center gap-1 font-bold text-neutral-900">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {restaurant.reviewCount > 0 ? (
                <>
                  <span>{restaurant.rating.toFixed(1)}</span>
                  <span className="text-[11px] text-neutral-400 font-normal">({restaurant.reviewCount})</span>
                </>
              ) : (
                <span>New</span>
              )}
            </div>

            {/* Delivery Time */}
            <div className="flex items-center gap-1 text-neutral-500">
              <Clock className="w-3 h-3 text-neutral-400" />
              <span>{restaurant.deliveryTime}</span>
            </div>

            {/* Delivery Fee */}
            <div className="flex items-center gap-1 font-semibold text-neutral-700">
              <Bike className="w-3.5 h-3.5 text-neutral-400" />
              <span>
                {restaurant.deliveryFee === 0 ? (
                  <span className="text-emerald-600 font-bold">Free</span>
                ) : (
                  restaurant.deliveryFeeFormatted
                )}
              </span>
            </div>
          </div>
        </div>

        {/* Location & Min Order footnote */}
        <div className="mt-3 pt-2 text-[11px] text-neutral-400 flex items-center justify-between border-t border-dashed border-neutral-100">
          <span className="truncate">{restaurant.location}</span>
          <span className="shrink-0">Min {restaurant.minimumOrderFormatted}</span>
        </div>
      </div>
    </div>
  );
};
