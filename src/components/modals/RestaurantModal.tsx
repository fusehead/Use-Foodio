import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Restaurant, MenuItem } from '../../types';
import { Star, Clock, MapPin, Bike, Plus, Check } from 'lucide-react';

interface RestaurantModalProps {
  restaurant: Restaurant | null;
  isOpen: boolean;
  onClose: () => void;
  onOrderNow?: () => void;
}

export const RestaurantModal: React.FC<RestaurantModalProps> = ({
  restaurant,
  isOpen,
  onClose,
  onOrderNow,
}) => {
  const [addedItems, setAddedItems] = useState<Record<string, number>>({});

  if (!restaurant) return null;

  const handleAddItem = (item: MenuItem) => {
    setAddedItems(prev => ({
      ...prev,
      [item.id]: (prev[item.id] || 0) + 1,
    }));
  };

  const totalAdded = Object.values(addedItems).reduce((sum, count) => sum + count, 0);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={restaurant.name}
      subtitle={restaurant.address}
      maxWidth="lg"
    >
      <div className="space-y-6">
        {/* Banner with info overlay */}
        <div className="relative h-48 sm:h-56 rounded-2xl overflow-hidden shadow-inner">
          <img loading="lazy" decoding="async"
            src={restaurant.image}
            alt={restaurant.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

          <div className="absolute bottom-4 left-4 right-4 text-white">
            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm font-medium">
              <span className="flex items-center gap-1 bg-amber-500 text-white px-2 py-0.5 rounded-md font-bold">
                <Star className="w-3.5 h-3.5 fill-current" />{' '}
                {restaurant.reviewCount > 0 ? `${restaurant.rating.toFixed(1)} (${restaurant.reviewCount})` : 'New'}
              </span>
              <span className="flex items-center gap-1 bg-black/50 backdrop-blur-md px-2.5 py-0.5 rounded-md">
                <Clock className="w-3.5 h-3.5" /> {restaurant.deliveryTime}
              </span>
              <span className="flex items-center gap-1 bg-black/50 backdrop-blur-md px-2.5 py-0.5 rounded-md">
                <Bike className="w-3.5 h-3.5" /> Delivery {restaurant.deliveryFee}
              </span>
              <span className={`px-2.5 py-0.5 rounded-md font-semibold text-xs ${
                restaurant.isOpen ? 'bg-emerald-500/90 text-white' : 'bg-rose-500/90 text-white'
              }`}>
                {restaurant.isOpen ? 'Open Now' : restaurant.closedBySchedule && restaurant.nextOpenText ? `Closed · ${restaurant.nextOpenText}` : 'Closed for Orders'}
              </span>
            </div>

            <div className="mt-2 text-xs text-neutral-300 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>{restaurant.address} · {restaurant.area}</span>
            </div>
          </div>
        </div>

        {/* Cuisines unboxed text */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-600 font-medium">
          <span className="text-neutral-900 font-bold">Cuisines:</span>
          {restaurant.cuisine.map((c, i) => (
            <React.Fragment key={c}>
              <span>{c}</span>
              {i < restaurant.cuisine.length - 1 && <span className="text-neutral-300">·</span>}
            </React.Fragment>
          ))}
        </div>

        {/* Menu Items */}
        <div>
          <div className="flex items-center justify-between mb-3 border-b border-neutral-100 pb-2">
            <h4 className="font-bold text-neutral-900 text-base">Popular Menu Items</h4>
            <span className="text-xs text-neutral-500">Prices in BDT (৳)</span>
          </div>

          <div className="space-y-3">
            {restaurant.menu && restaurant.menu.length > 0 ? (
              restaurant.menu.map(item => {
                const count = addedItems[item.id] || 0;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 p-3 rounded-xl border border-neutral-100 hover:border-neutral-200 transition-colors bg-white hover:bg-neutral-50/50"
                  >
                    <img loading="lazy" decoding="async"
                      src={item.image}
                      alt={item.name}
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h5 className="font-semibold text-neutral-900 text-sm truncate">
                          {item.name}
                        </h5>
                        {item.popular && (
                          <span className="text-[10px] font-bold text-[#FF3B14] bg-orange-50 px-1.5 py-0.5 rounded">
                            Popular
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-neutral-500 line-clamp-2 mt-0.5">
                        {item.description}
                      </p>
                      <div className="mt-1 font-bold text-neutral-900 text-sm">
                        ৳{item.price}
                      </div>
                    </div>

                    <button
                      onClick={() => handleAddItem(item)}
                      className={`shrink-0 p-2 rounded-xl transition-all flex items-center justify-center ${
                        count > 0
                          ? 'bg-[#FF3B14] text-white shadow-sm'
                          : 'bg-neutral-100 hover:bg-orange-50 hover:text-[#FF3B14] text-neutral-700'
                      }`}
                      aria-label={`Add ${item.name} to order`}
                    >
                      {count > 0 ? (
                        <span className="flex items-center gap-1 text-xs font-bold px-1">
                          <Check className="w-3.5 h-3.5" />
                          <span>{count}</span>
                        </span>
                      ) : (
                        <Plus className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-neutral-500 py-4 text-center">
                Full digital menu loading from Foodio merchant catalog.
              </p>
            )}
          </div>
        </div>

        {/* Bottom Action */}
        <div className="pt-3 border-t border-neutral-100 flex items-center justify-between">
          <div className="text-xs text-neutral-500">
            {totalAdded > 0 ? (
              <span className="font-semibold text-neutral-900">
                {totalAdded} item{totalAdded > 1 ? 's' : ''} selected in order preview
              </span>
            ) : (
              'Browse and tap + to add items'
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Back
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                onClose();
                if (onOrderNow) onOrderNow();
              }}
            >
              Order on Foodio App
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
