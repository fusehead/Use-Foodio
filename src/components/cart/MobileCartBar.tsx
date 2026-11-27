import React from 'react';
import { useCart } from '../../context/CartContext';
import { ShoppingBag, ArrowRight } from 'lucide-react';
import { useLocation } from 'react-router-dom';

export const MobileCartBar: React.FC = () => {
  const { itemCount, total, setIsCartOpen } = useCart();
  const location = useLocation();

  // Hide on checkout page
  if (itemCount === 0 || location.pathname === '/checkout') return null;

  return (
    <div className="fixed left-3 right-3 z-40 lg:hidden" style={{ bottom: 'calc(4.75rem + var(--sab))' }}>
      <div
        onClick={() => setIsCartOpen(true)}
        className="bg-[#111418] text-white p-3.5 rounded-2xl shadow-xl flex items-center justify-between cursor-pointer border border-neutral-700/80 active:scale-[0.99] transition-transform"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#FF3B14] flex items-center justify-center text-white font-bold text-xs shrink-0">
            <ShoppingBag className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-white">
              {itemCount} {itemCount === 1 ? 'item' : 'items'} • ৳{total}
            </div>
            <div className="text-[10px] text-neutral-400">Tap to inspect or checkout</div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-bold text-[#FF5E1E] bg-white/10 px-3 py-1.5 rounded-xl">
          <span>View Cart</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </div>
      </div>
    </div>
  );
};
