import React from 'react';
import { createPortal } from 'react-dom';
import { FilterState } from '../../types';
import { Button } from '../common/Button';
import { RotateCcw, Star, Check, X } from 'lucide-react';

interface RestaurantFiltersProps {
  filters: FilterState;
  onChange: (filters: FilterState) => void;
  onReset: () => void;
  isMobileModal?: boolean;
  onCloseMobileModal?: () => void;
  restaurantCount?: number;
}

const CUISINES = ['Fast Food', 'Bangla', 'Chinese', 'Indian', 'Pizza', 'Burger', 'Dessert'];
const RATINGS = [
  { label: '4.5+ Rating', value: 4.5 },
  { label: '4.0+ Rating', value: 4.0 },
  { label: '3.5+ Rating', value: 3.5 },
];
const PRICES = ['৳', '৳৳', '৳৳৳'];

export const RestaurantFilters: React.FC<RestaurantFiltersProps> = ({
  filters,
  onChange,
  onReset,
  isMobileModal = false,
  onCloseMobileModal,
  restaurantCount,
}) => {
  const handleCuisineToggle = (cuisine: string) => {
    const exists = filters.cuisines.includes(cuisine);
    const updated = exists
      ? filters.cuisines.filter(c => c !== cuisine)
      : [...filters.cuisines, cuisine];
    onChange({ ...filters, cuisines: updated });
  };

  const handlePriceToggle = (price: string) => {
    const exists = filters.priceRange.includes(price);
    const updated = exists
      ? filters.priceRange.filter(p => p !== price)
      : [...filters.priceRange, price];
    onChange({ ...filters, priceRange: updated });
  };

  const content = (
    <div className="space-y-6">
      {/* Header if desktop */}
      {!isMobileModal && (
        <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
          <h3 className="text-base font-bold text-neutral-900">Filters</h3>
          <button
            onClick={onReset}
            className="text-xs font-semibold text-neutral-400 hover:text-[#FF3B14] transition-colors flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        </div>
      )}

      {/* Restaurant Status: Open Now toggle */}
      <div>
        <label className="flex items-center justify-between p-3 rounded-xl bg-neutral-50 hover:bg-neutral-100/70 border border-neutral-100 cursor-pointer transition-colors">
          <span className="text-xs font-bold text-neutral-800">Open Now Only</span>
          <input
            type="checkbox"
            checked={filters.openOnly}
            onChange={e => onChange({ ...filters, openOnly: e.target.checked })}
            className="w-4 h-4 text-[#FF3B14] rounded border-neutral-300 focus:ring-[#FF3B14] accent-[#FF3B14]"
          />
        </label>
      </div>

      {/* Delivery: Free / Fast */}
      <div>
        <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wider mb-2.5">
          Delivery Options
        </h4>
        <div className="space-y-1.5">
          {[
            { id: 'all', label: 'All Deliveries' },
            { id: 'free', label: 'Free Delivery' },
            { id: 'fast', label: 'Fast Delivery (< 30 min)' },
          ].map(opt => (
            <label
              key={opt.id}
              className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                filters.deliveryFilter === opt.id
                  ? 'bg-orange-50 text-[#FF3B14] font-semibold border border-orange-200/60'
                  : 'text-neutral-600 hover:bg-neutral-50 border border-transparent'
              }`}
            >
              <span>{opt.label}</span>
              <input
                type="radio"
                name="deliveryFilter"
                checked={filters.deliveryFilter === opt.id}
                onChange={() => onChange({ ...filters, deliveryFilter: opt.id as any })}
                className="w-3.5 h-3.5 accent-[#FF3B14]"
              />
            </label>
          ))}
        </div>
      </div>

      {/* Cuisines */}
      <div>
        <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wider mb-2.5">
          Cuisine
        </h4>
        <div className="space-y-1">
          {CUISINES.map(cuisine => {
            const isChecked = filters.cuisines.includes(cuisine);
            return (
              <label
                key={cuisine}
                className="flex items-center gap-2.5 py-1.5 px-1 text-xs text-neutral-700 hover:text-neutral-900 cursor-pointer"
              >
                <div
                  className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                    isChecked
                      ? 'bg-[#FF3B14] border-[#FF3B14] text-white'
                      : 'border-neutral-300 bg-white'
                  }`}
                >
                  {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                </div>
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => handleCuisineToggle(cuisine)}
                  className="sr-only"
                />
                <span>{cuisine}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Minimum Rating */}
      <div>
        <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wider mb-2.5">
          Minimum Rating
        </h4>
        <div className="space-y-1.5">
          {RATINGS.map(r => (
            <label
              key={r.value}
              className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                filters.minRating === r.value
                  ? 'bg-orange-50 text-[#FF3B14] font-semibold border border-orange-200/60'
                  : 'text-neutral-600 hover:bg-neutral-50 border border-transparent'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span>{r.label}</span>
              </div>
              <input
                type="radio"
                name="minRating"
                checked={filters.minRating === r.value}
                onChange={() =>
                  onChange({
                    ...filters,
                    minRating: filters.minRating === r.value ? 0 : r.value,
                  })
                }
                className="w-3.5 h-3.5 accent-[#FF3B14]"
              />
            </label>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wider mb-2.5">
          Price Range
        </h4>
        <div className="grid grid-cols-3 gap-2">
          {PRICES.map(price => {
            const isSelected = filters.priceRange.includes(price);
            return (
              <button
                key={price}
                type="button"
                onClick={() => handlePriceToggle(price)}
                className={`py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[#FF3B14] bg-orange-50 text-[#FF3B14]'
                    : 'border-neutral-200 text-neutral-600 hover:border-neutral-300 bg-white'
                }`}
              >
                {price}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  if (isMobileModal) {
    // Rendered into <body>: inside the page, the app's fade-in animation (a transform) would make this
    // "fixed" sheet position itself against the whole tall page instead of the screen.
    return createPortal(
      <div className="fixed inset-0 z-[100] overflow-hidden flex flex-col justify-end bg-neutral-900/60 backdrop-blur-xs">
        <div className="bg-white rounded-t-3xl max-h-[85vh] max-h-[85dvh] flex flex-col shadow-2xl animate-slideUp">
          <div className="p-4 border-b border-neutral-100 flex items-center justify-between">
            <h3 className="font-bold text-neutral-900 text-base">Filter Restaurants</h3>
            <button
              onClick={onCloseMobileModal}
              className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 overflow-y-auto flex-1">{content}</div>

          <div className="p-4 border-t border-neutral-100 bg-neutral-50 flex items-center gap-3" style={{ paddingBottom: 'calc(1rem + var(--sab))' }}>
            <Button variant="outline" size="md" onClick={onReset} className="w-1/3">
              Reset
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={onCloseMobileModal}
              className="w-2/3"
            >
              View {restaurantCount !== undefined ? `${restaurantCount} ` : ''}Places
            </Button>
          </div>
        </div>
      </div>,
      document.body
    );
  }

  return (
    <aside className="w-64 bg-white rounded-2xl border border-neutral-200/80 p-5 shadow-xs sticky top-24 shrink-0 hidden lg:block">
      {content}
    </aside>
  );
};
