import React from 'react';
import { MenuItem } from '../../types';
import { Plus, Check, Flame } from 'lucide-react';
import { useCart } from '../../context/CartContext';

interface MenuItemCardProps {
  item: MenuItem;
  onQuickView: (item: MenuItem) => void;
  restaurantDeliveryFee?: number;
  /** Restaurant is closed / paused: dishes can be looked at but not ordered. */
  closed?: boolean;
}

export const MenuItemCard: React.FC<MenuItemCardProps> = ({
  item,
  onQuickView,
  restaurantDeliveryFee = 20,
  closed = false,
}) => {
  const { cartItems, addToCart } = useCart();
  const soldOut = item.available === false;
  const hasVariants = !!item.variants && item.variants.length > 0;
  // A dish with sizes can sit in the cart several times (one line per size)
  const inCartQty = cartItems
    .filter(ci => ci.item.id === item.id || ci.item.baseItemId === item.id)
    .reduce((sum, ci) => sum + ci.quantity, 0);

  const handleAddClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (closed || soldOut) return;
    if (hasVariants) {
      // size must be chosen first
      onQuickView(item);
      return;
    }
    addToCart(
      item,
      {
        id: item.restaurantId,
        name: item.restaurantName,
        deliveryFee: restaurantDeliveryFee,
      },
      1
    );
  };

  return (
    <div
      onClick={() => onQuickView(item)}
      className="bg-white rounded-2xl p-4 border border-neutral-100 hover:border-orange-200 hover:shadow-md transition-all duration-200 flex gap-4 cursor-pointer group justify-between items-center"
    >
      <div className="flex-1 min-w-0 pr-2">
        <div className="flex items-center gap-2">
          <h4 className="font-bold text-sm sm:text-base text-neutral-900 group-hover:text-[#FF3B14] transition-colors leading-snug">
            {item.name}
          </h4>
          {item.popular && (
            <span className="text-[10px] font-bold text-[#FF3B14] bg-orange-50 px-1.5 py-0.5 rounded shrink-0">
              Popular
            </span>
          )}
          {item.spicy && (
            <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded flex items-center gap-0.5 shrink-0">
              <Flame className="w-2.5 h-2.5" /> Spicy
            </span>
          )}
        </div>

        <p className="mt-1 text-xs text-neutral-500 line-clamp-2 leading-relaxed">
          {item.description}
        </p>

        <div className="mt-2.5 flex items-center gap-3">
          <span className="font-extrabold text-sm text-neutral-900">
            {hasVariants && (
              <span className="text-[10px] font-semibold text-neutral-400 mr-1">From</span>
            )}
            ৳{item.price}
          </span>
          {item.originalPrice && item.originalPrice > item.price && (
            <span className="text-[11px] text-neutral-400 line-through -ml-1.5">৳{item.originalPrice}</span>
          )}
          {soldOut && (
            <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded">Sold out</span>
          )}
          {hasVariants && (
            <span className="text-[10px] font-bold text-neutral-500 bg-neutral-100 px-1.5 py-0.5 rounded">
              {item.variants!.length} sizes
            </span>
          )}
        </div>
      </div>

      {/* Image & Add Button */}
      <div className="relative shrink-0">
        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden bg-neutral-100">
          <img
            src={item.image}
            alt={item.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
            loading="lazy"
          />
        </div>

        <button
          type="button"
          onClick={handleAddClick}
          disabled={closed || soldOut}
          className={`absolute -bottom-2 -right-2 px-2.5 py-1 rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-1 cursor-pointer active:scale-95 ${
            closed || soldOut
              ? 'bg-neutral-100 text-neutral-400 border border-neutral-200 cursor-not-allowed'
              : inCartQty > 0
              ? 'bg-[#FF3B14] text-white shadow-[#FF3B14]/30'
              : 'bg-white hover:bg-neutral-50 text-neutral-900 border border-neutral-200'
          }`}
          aria-label={`Add ${item.name} to cart`}
        >
          {soldOut ? (
            <span>Sold out</span>
          ) : closed ? (
            <span>Closed</span>
          ) : inCartQty > 0 ? (
            <>
              <Check className="w-3 h-3" />
              <span>{inCartQty}</span>
            </>
          ) : (
            <>
              <Plus className="w-3 h-3 text-[#FF3B14]" />
              <span>Add</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
