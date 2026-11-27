import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AccountLayout } from '../../components/account/AccountLayout';
import { useFavorites } from '../../context/FavoritesContext';
import { getStoredRestaurants } from '../../services/restaurantStorage';
import { RestaurantCard } from '../../components/RestaurantCard';
import { EmptyState } from '../../components/common/EmptyState';

export const FavoritesPage: React.FC = () => {
  const { favorites } = useFavorites();
  const navigate = useNavigate();

  const favoriteRestaurants = useMemo(() => {
    return getStoredRestaurants().filter(r => favorites.includes(r.id));
  }, [favorites]);

  return (
    <AccountLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111418] tracking-tight">
            Your Favorites ❤️
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-neutral-500">
            Quickly order from your most beloved restaurants in Bangladesh.
          </p>
        </div>

        {favoriteRestaurants.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {favoriteRestaurants.map(restaurant => (
              <RestaurantCard
                key={restaurant.id}
                restaurant={restaurant}
                onClick={r => navigate(`/restaurants/${r.id}`)}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            type="filter"
            title="No favorite restaurants yet"
            description="Tap the heart icon on any restaurant to save it here for quick access."
            actionText="Discover Restaurants"
            onAction={() => navigate('/restaurants')}
          />
        )}
      </div>
    </AccountLayout>
  );
};
