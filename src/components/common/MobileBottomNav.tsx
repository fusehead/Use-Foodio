import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, Compass, Tag, ShoppingBag, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { IS_APP } from '../../appMode';

export const MobileBottomNav: React.FC = () => {
  const { isLoggedIn } = useAuth();
  const { itemCount } = useCart();
  const location = useLocation();

  // Hide on checkout, tracking, or dashboard routes
  if (
    location.pathname.startsWith('/checkout') ||
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/partner') ||
    location.pathname.startsWith('/rider') ||
    location.pathname.includes('/track')
  ) {
    return null;
  }

  const path = location.pathname;
  const onOrders = path.startsWith('/account/orders') || path.startsWith('/orders');
  const onNotifications = path.startsWith('/account/notifications');

  // Every tab has its own rule, so two tabs can never light up together
  // (before: Orders + Sign In both pointed to /login, and /account also matched /account/orders).
  const navItems = [
    { label: 'Home', to: '/', icon: Home, active: path === '/' },
    { label: 'Explore', to: '/restaurants', icon: Compass, active: path.startsWith('/restaurants') },
    { label: 'Offers', to: '/offers', icon: Tag, active: path.startsWith('/offers') },
    {
      label: 'Orders',
      to: isLoggedIn ? '/account/orders' : '/login',
      icon: ShoppingBag,
      active: isLoggedIn && onOrders,
    },
    {
      label: isLoggedIn ? 'Account' : 'Sign In',
      to: isLoggedIn ? '/account' : '/login',
      icon: User,
      active: isLoggedIn
        ? path.startsWith('/account') && !onOrders && !onNotifications
        : path === '/login' || path === '/register' || path.startsWith('/forgot-password'),
    },
  ];

  return (
    <nav
      className={`fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-neutral-200/80 px-2 pt-1.5 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] ${IS_APP ? 'rounded-t-3xl' : 'lg:hidden'}`}
      style={{ paddingBottom: 'calc(var(--sab) + 6px)' }}
      aria-label="Mobile Navigation"
    >
      <div className="grid grid-cols-5 items-center max-w-md mx-auto">
        {navItems.map(item => {
          const Icon = item.icon;
          const isActive = item.active;

          return (
            <NavLink
              key={item.label}
              to={item.to}
              end
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center py-1 px-1 rounded-2xl transition-colors relative outline-none ${
                isActive
                  ? 'text-[#FF3B14] font-bold bg-orange-50'
                  : 'text-neutral-500 hover:text-neutral-800 font-medium'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 transition-transform ${isActive ? 'scale-110' : ''}`} />
                {item.label === 'Orders' && itemCount > 0 && (
                  <span className="absolute -top-1 -right-2 bg-[#FF3B14] text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center ring-2 ring-white">
                    {itemCount}
                  </span>
                )}
              </div>
              <span className="text-[10px] mt-0.5 tracking-tight">{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};
