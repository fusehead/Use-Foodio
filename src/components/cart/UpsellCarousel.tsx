import React, { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { FoodioAPI } from '../../services/api';
import type { MenuItem, Restaurant } from '../../types';

// Dishes that are usually bought on top of a main dish
const ADDON = /sauce|dip|mayo|drink|beverage|juice|soda|cola|water|side|fries|dessert|sweet|extra|add-?on|salad|bread|naan/i;

/**
 * "Add something extra": sauces, drinks, sides and the restaurant's popular dishes, taken from the SAME restaurant as the cart.
 * Only dishes that can be added with one tap: in stock, no size to choose, not already in the cart.
 */
export const UpsellCarousel: React.FC = () => {
  const { cartItems, currentRestaurantId, addToCart } = useCart();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);

  useEffect(() => {
    if (!currentRestaurantId) {
      setRestaurant(null);
      return;
    }
    let alive = true;
    const load = () =>
      FoodioAPI.getRestaurantById(currentRestaurantId).then(res => {
        if (alive) setRestaurant(res.data || null);
      });
    load();
    window.addEventListener('foodio_restaurants_updated', load);
    return () => {
      alive = false;
      window.removeEventListener('foodio_restaurants_updated', load);
    };
  }, [currentRestaurantId]);

  const suggestions = useMemo<MenuItem[]>(() => {
    if (!restaurant || !restaurant.menu) return [];
    const inCart = new Set<string>();
    cartItems.forEach(ci => {
      inCart.add(ci.item.id);
      if (ci.item.baseItemId) inCart.add(ci.item.baseItemId);
    });
    return restaurant.menu
      .filter(m => m.available !== false && !(m.variants && m.variants.length) && !inCart.has(m.id) && m.price > 0 && m.price <= 500)
      .map(m => ({ m, score: (ADDON.test(m.category || '') || ADDON.test(m.name) ? 2 : 0) + (m.popular ? 1 : 0) }))
      .filter(x => x.score > 0)
      .sort((a, b) => b.score - a.score || a.m.price - b.m.price)
      .slice(0, 8)
      .map(x => x.m);
  }, [restaurant, cartItems]);

  if (!restaurant || suggestions.length === 0) return null;

  return (
    <div>
      <h4 className="font-extrabold text-sm text-neutral-900">Add something extra</h4>
      <p className="text-[11px] text-neutral-500">From {restaurant.name}</p>
      <div className="mt-2 -mx-1 px-1 flex gap-3 overflow-x-auto snap-x pb-1">
        {suggestions.map(m => (
          <div key={m.id} className="snap-start shrink-0 w-[124px]">
            <div className="relative w-[124px] h-[92px] rounded-2xl overflow-hidden bg-neutral-100">
              {m.image ? (
                <img
                  src={m.image}
                  alt=""
                  loading="lazy"
                  className="w-full h-full object-cover"
                  onError={e => ((e.currentTarget as HTMLImageElement).style.display = 'none')}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-2xl font-black text-neutral-300">{m.name.slice(0, 1)}</div>
              )}
              <button
                type="button"
                onClick={() => addToCart(m, { id: restaurant.id, name: restaurant.name, deliveryFee: restaurant.deliveryFee })}
                aria-label={`Add ${m.name}`}
                className="absolute right-1.5 bottom-1.5 w-8 h-8 rounded-full bg-white shadow-md border border-neutral-200 flex items-center justify-center active:scale-95"
              >
                <Plus className="w-4 h-4 text-[#FF3B14]" />
              </button>
            </div>
            <div className="mt-1.5 text-xs font-bold text-neutral-900 leading-tight line-clamp-2">{m.name}</div>
            <div className="text-[11px] font-extrabold text-neutral-700">৳{m.price}</div>
          </div>
        ))}
      </div>
    </div>
  );
};
