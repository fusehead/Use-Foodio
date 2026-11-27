import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Hero } from '../components/Hero';
import { TrustSection } from '../components/TrustSection';
import { HowItWorks } from '../components/HowItWorks';
import { Categories } from '../components/Categories';
import { RestaurantPreview } from '../components/RestaurantPreview';
import { AppPromotion } from '../components/AppPromotion';
import { RestaurantPartner } from '../components/RestaurantPartner';
import { RiderSection } from '../components/RiderSection';
import { CoverageSection } from '../components/CoverageSection';
import { Testimonials } from '../components/Testimonials';
import { FinalCTA } from '../components/FinalCTA';
import { RestaurantModal } from '../components/modals/RestaurantModal';

import { categoriesData } from '../data/categories';
import { getStoredRestaurants } from '../services/restaurantStorage';
import { testimonialsData } from '../data/testimonials';
import { Restaurant } from '../types';

interface HomePageProps {
  onOpenDownload: () => void;
  onOpenPartner: () => void;
  onOpenRider: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  onOpenDownload,
  onOpenPartner,
  onOpenRider,
}) => {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [restaurants, setRestaurants] = useState<Restaurant[]>(() => getStoredRestaurants());
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);

  useEffect(() => {
    const handleUpdate = () => {
      setRestaurants(getStoredRestaurants());
    };
    window.addEventListener('foodio_restaurants_updated', handleUpdate);
    return () => window.removeEventListener('foodio_restaurants_updated', handleUpdate);
  }, []);

  const handleCategorySelect = (categoryId: string) => {
    setSelectedCategory(categoryId);
    navigate(`/restaurants?category=${encodeURIComponent(categoryId)}`);
  };

  const handleOrderNow = () => {
    navigate('/restaurants');
  };

  return (
    <>
      {/* 1. Hero Section */}
      <Hero
        onOrderNow={handleOrderNow}
        onDownloadApp={onOpenDownload}
        onExploreRestaurants={() => navigate('/restaurants')}
      />

      {/* 2. Trust Section (Made for Bangladesh) */}
      <TrustSection />

      {/* 3. How Foodio Works */}
      <HowItWorks />

      {/* 4. Food Categories */}
      <Categories
        categories={categoriesData}
        selectedCategory={selectedCategory}
        onSelectCategory={handleCategorySelect}
      />

      {/* 5. Restaurant Discovery Preview */}
      <RestaurantPreview
        restaurants={restaurants}
        selectedCategory={selectedCategory}
        onSelectRestaurant={r => navigate(`/restaurants/${r.id}`)}
      />

      {/* 6. Foodio App Promotion */}
      <AppPromotion onDownloadApp={onOpenDownload} />

      {/* 7. Restaurant Partner CTA */}
      <RestaurantPartner onOpenPartnerModal={onOpenPartner} />

      {/* 8. Rider Section */}
      <RiderSection onOpenRiderModal={onOpenRider} />

      {/* 9. Bangladesh Local Launch Section */}
      <CoverageSection />

      {/* 10. Customer Reviews (Rendered once genuine orders are reviewed) */}
      {testimonialsData.length > 0 && <Testimonials testimonials={testimonialsData} />}

      {/* 11. Final CTA */}
      <FinalCTA
        onOrderNow={handleOrderNow}
        onDownloadApp={onOpenDownload}
      />

      {/* Optional Quick Restaurant modal if triggered from preview */}
      <RestaurantModal
        restaurant={selectedRestaurant}
        isOpen={!!selectedRestaurant}
        onClose={() => setSelectedRestaurant(null)}
        onOrderNow={() => {
          setSelectedRestaurant(null);
          navigate(`/restaurants/${selectedRestaurant?.id}`);
        }}
      />
    </>
  );
};
