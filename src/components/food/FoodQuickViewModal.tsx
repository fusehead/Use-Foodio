import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { useCart } from '../../context/CartContext';
import { MenuItem } from '../../types';
import { Plus, Minus, Star, ShoppingBag, Flame } from 'lucide-react';

interface FoodQuickViewModalProps {
  item: MenuItem | null;
  onClose: () => void;
  restaurantDeliveryFee?: number;
  closed?: boolean;
}

export const FoodQuickViewModal: React.FC<FoodQuickViewModalProps> = ({
  item,
  onClose,
  restaurantDeliveryFee = 20,
  closed = false,
}) => {
  const [quantity, setQuantity] = useState(1);
  const [variantId, setVariantId] = useState<string>('');
  const { addToCart, setIsCartOpen } = useCart();

  useEffect(() => {
    setQuantity(1);
    setVariantId(item?.variants && item.variants.length > 0 ? item.variants[0].id : '');
  }, [item]);

  if (!item) return null;

  const variants = item.variants && item.variants.length > 0 ? item.variants : null;
  const selectedVariant = variants ? variants.find(v => v.id === variantId) || variants[0] : undefined;
  const unitPrice = selectedVariant ? selectedVariant.price : item.price;
  const totalPrice = unitPrice * quantity;

  const handleAdd = () => {
    const success = addToCart(
      item,
      {
        id: item.restaurantId,
        name: item.restaurantName,
        deliveryFee: restaurantDeliveryFee,
      },
      quantity,
      selectedVariant
    );
    if (success) {
      onClose();
      setIsCartOpen(true);
    }
  };

  return (
    <Modal
      isOpen={!!item}
      onClose={onClose}
      title={item.name}
      subtitle={item.restaurantName}
      maxWidth="md"
    >
      <div className="space-y-5">
        {/* Large Image */}
        <div className="relative h-56 sm:h-64 rounded-2xl overflow-hidden bg-neutral-100">
          <img loading="lazy" decoding="async"
            src={item.image}
            alt={item.name}
            className="w-full h-full object-cover"
          />
          {item.popular && (
            <div className="absolute top-3 left-3 bg-[#FF3B14] text-white text-[11px] font-bold px-2.5 py-1 rounded-lg shadow-sm">
              Popular Choice
            </div>
          )}
          {item.spicy && (
            <div className="absolute top-3 right-3 bg-amber-500 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg shadow-sm flex items-center gap-1">
              <Flame className="w-3.5 h-3.5" /> Spicy
            </div>
          )}
        </div>

        {/* Details */}
        <div>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-xl font-bold text-neutral-900">{item.name}</h3>
              <p className="text-xs text-neutral-500 mt-0.5">{item.category} · {item.restaurantName}</p>
            </div>
            <div className="text-xl font-extrabold text-[#FF3B14] shrink-0">
              ৳{unitPrice}
            </div>
          </div>

          <p className="mt-3 text-sm text-neutral-600 leading-relaxed">
            {item.description}
          </p>

          {item.rating && (
            <div className="mt-3 flex items-center gap-1.5 text-xs text-neutral-700 font-semibold">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              <span>{item.rating.toFixed(1)} rating</span>
              <span className="text-neutral-400">·</span>
              <span className="text-emerald-600">Freshly prepared</span>
            </div>
          )}
        </div>

        {/* Size / portion selector */}
        {variants && (
          <div>
            <div className="text-xs font-bold text-neutral-900 mb-2">
              Choose size <span className="text-[#FF3B14]">*</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2" role="radiogroup" aria-label="Choose size">
              {variants.map(v => {
                const active = selectedVariant?.id === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setVariantId(v.id)}
                    className={`px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer active:scale-[0.98] ${
                      active
                        ? 'border-[#FF3B14] bg-orange-50 ring-2 ring-[#FF3B14]/20'
                        : 'border-neutral-200 bg-white hover:border-neutral-300'
                    }`}
                  >
                    <div className={`text-sm font-bold ${active ? 'text-[#FF3B14]' : 'text-neutral-900'}`}>
                      {v.label}
                    </div>
                    <div className="text-xs font-semibold text-neutral-500 mt-0.5">৳{v.price}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Quantity and Add CTA */}
        <div className="pt-4 border-t border-neutral-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Quantity Selector: [-] 1 [+] */}
          <div className="flex items-center gap-3 bg-neutral-100 p-1.5 rounded-xl">
            <button
              type="button"
              onClick={() => setQuantity(q => Math.max(1, q - 1))}
              disabled={quantity <= 1}
              className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-neutral-700 disabled:opacity-40 hover:bg-neutral-50 active:scale-95 transition-all shadow-xs"
              aria-label="Decrease quantity"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-8 text-center font-bold text-sm text-neutral-900">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity(q => q + 1)}
              className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-neutral-700 hover:bg-neutral-50 active:scale-95 transition-all shadow-xs"
              aria-label="Increase quantity"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* CTA: Add to Cart — ৳180 */}
          <Button
            variant="primary"
            size="lg"
            fullWidth
            icon={<ShoppingBag className="w-4 h-4" />}
            onClick={handleAdd}
            disabled={closed}
            className="sm:w-auto flex-1"
          >
            {closed ? 'Restaurant is closed right now' : `Add to Cart — ৳${totalPrice}`}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
