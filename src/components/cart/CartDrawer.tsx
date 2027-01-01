import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../common/Button';
import { UpsellCarousel } from './UpsellCarousel';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, Store, Bike } from 'lucide-react';

export const CartDrawer: React.FC = () => {
  const {
    cartItems,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeFromCart,
    clearCart,
    currentRestaurantName,
    subtotal,
    deliveryFee,
    total,
  } = useCart();

  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsCartOpen(false);
    };

    if (isCartOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isCartOpen, setIsCartOpen]);

  if (!isCartOpen) return null;

  const handleCheckout = () => {
    setIsCartOpen(false);
    navigate('/checkout');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden" role="dialog" aria-modal="true">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-neutral-900/60 backdrop-blur-xs transition-opacity"
        onClick={() => setIsCartOpen(false)}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md min-w-0 overflow-x-hidden bg-white shadow-2xl flex flex-col justify-between">
          {/* Header */}
          <div className="p-5 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/70">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-orange-100 text-[#FF3B14] flex items-center justify-center font-bold">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-neutral-900 text-base">Your Cart</h3>
                {currentRestaurantName && (
                  <div className="flex items-center gap-1 text-xs text-neutral-500">
                    <Store className="w-3 h-3 text-[#FF3B14]" />
                    <span className="truncate max-w-[200px]">{currentRestaurantName}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {cartItems.length > 0 && (
                <button
                  onClick={clearCart}
                  className="text-xs text-neutral-400 hover:text-rose-600 transition-colors px-2 py-1"
                >
                  Clear
                </button>
              )}
              <button
                onClick={() => setIsCartOpen(false)}
                className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition-colors"
                aria-label="Close cart drawer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Cart Item List */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {cartItems.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12">
                <div className="w-16 h-16 rounded-full bg-orange-50 flex items-center justify-center text-neutral-400 mb-3">
                  <ShoppingBag className="w-8 h-8 text-[#FF3B14]/60" />
                </div>
                <h4 className="text-base font-bold text-neutral-900">Your cart is empty</h4>
                <p className="text-xs text-neutral-500 mt-1 max-w-xs">
                  Browse delicious restaurants in Bangladesh and add your favorite dishes.
                </p>
                <div className="mt-6">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setIsCartOpen(false);
                      navigate('/restaurants');
                    }}
                  >
                    Explore Restaurants
                  </Button>
                </div>
              </div>
            ) : (
              cartItems.map(({ item, quantity }) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 p-3 rounded-xl border border-neutral-100 bg-white hover:border-neutral-200 transition-colors"
                >
                  <img loading="lazy" decoding="async"
                    src={item.image}
                    alt={item.name}
                    className="w-16 h-16 rounded-lg object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <h5 className="text-xs font-bold text-neutral-900 truncate">{item.name}</h5>
                    <div className="text-xs font-semibold text-[#FF3B14] mt-0.5">
                      ৳{item.price * quantity}
                      <span className="text-[10px] text-neutral-400 font-normal ml-1">
                        (৳{item.price} each)
                      </span>
                    </div>

                    {/* Quantity Selector */}
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        onClick={() => updateQuantity(item.id, -1)}
                        className="w-6 h-6 rounded bg-neutral-100 flex items-center justify-center text-neutral-700 hover:bg-neutral-200"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-bold w-4 text-center text-neutral-900">
                        {quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.id, 1)}
                        className="w-6 h-6 rounded bg-neutral-100 flex items-center justify-center text-neutral-700 hover:bg-neutral-200"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={() => removeFromCart(item.id)}
                    className="text-neutral-300 hover:text-rose-500 transition-colors p-1"
                    aria-label={`Remove ${item.name} from cart`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
            {cartItems.length > 0 && (
              <div className="pt-3 mt-1 border-t border-neutral-100">
                <UpsellCarousel />
              </div>
            )}
          </div>

          {/* Footer & Checkout Summary */}
          {cartItems.length > 0 && (
            <div className="p-5 border-t border-neutral-100 bg-neutral-50/80 space-y-3">
              <div className="space-y-1.5 text-xs text-neutral-600">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold text-neutral-900">৳{subtotal}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="flex items-center gap-1">
                    <Bike className="w-3.5 h-3.5 text-neutral-400" /> Delivery Fee
                  </span>
                  <span className="font-semibold text-neutral-900">
                    {deliveryFee === 0 ? (
                      <span className="text-emerald-600 font-bold">FREE</span>
                    ) : (
                      `৳${deliveryFee}`
                    )}
                  </span>
                </div>
                <div className="pt-2 border-t border-neutral-200 flex justify-between text-sm font-bold text-neutral-900">
                  <span>Total</span>
                  <span className="text-[#FF3B14] font-extrabold text-base">৳{total}</span>
                </div>
              </div>

              <Button
                variant="primary"
                fullWidth
                size="lg"
                icon={<ArrowRight className="w-4 h-4" />}
                iconPosition="right"
                onClick={handleCheckout}
              >
                {isLoggedIn ? 'Proceed to Checkout' : 'Log in to Checkout'}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
