import React, { useState } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { usePartner } from '../../context/PartnerContext';
import { FoodioLogo } from '../common/FoodioLogo';
import { Button } from '../common/Button';
import {
  LayoutDashboard,
  ShoppingBag,
  UtensilsCrossed,
  Store,
  Clock,
  Bike,
  DollarSign,
  Star,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
  ChevronDown,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Flame,
} from 'lucide-react';
import { SoundGate } from '../common/SoundGate';
import { scheduleState } from '../../services/openingHours';

interface PartnerLayoutProps {
  children: React.ReactNode;
}

export const PartnerLayout: React.FC<PartnerLayoutProps> = ({ children }) => {
  const {
    restaurant,
    updateRestaurantStatus,
    orders,
    notifications,
    unreadNotificationCount,
    newOrderAlert,
    dismissNewOrderAlert,
    updateOrderStatus,
    rejectOrder,
    partnerLogout,
    isPartnerLoggedIn,
  } = usePartner();
  // refreshed whenever this layout re-renders (status changes, new orders, ...)
  const scheduleNow = scheduleState(restaurant.openingHours);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('Item unavailable');
  const navigate = useNavigate();
  const location = useLocation();

  // Authentication Guard for Merchant Portal
  React.useEffect(() => {
    if (!isPartnerLoggedIn) {
      navigate('/partner/login', { replace: true });
    }
  }, [isPartnerLoggedIn, navigate]);

  if (!isPartnerLoggedIn) {
    return (
      <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center text-neutral-500 text-xs">
        Checking restaurant credentials...
      </div>
    );
  }

  const activeOrdersCount = orders.filter(
    o => o.status === 'new' || o.status === 'accepted' || o.status === 'preparing' || o.status === 'ready'
  ).length;

  const newOrdersCount = orders.filter(o => o.status === 'new').length;

  const navItems = [
    {
      label: 'Dashboard',
      path: '/partner/dashboard',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      label: 'Orders',
      path: '/partner/orders',
      icon: <ShoppingBag className="w-4 h-4" />,
      badge: newOrdersCount > 0 ? `${newOrdersCount} New` : activeOrdersCount > 0 ? `${activeOrdersCount}` : undefined,
      badgeColor: newOrdersCount > 0 ? 'bg-[#FF3B14] text-white animate-pulse' : 'bg-neutral-100 text-neutral-700',
    },
    {
      label: 'Menu',
      path: '/partner/menu',
      icon: <UtensilsCrossed className="w-4 h-4" />,
    },
    {
      label: 'Restaurant Profile',
      path: '/partner/restaurant',
      icon: <Store className="w-4 h-4" />,
    },
    {
      label: 'Opening Hours',
      path: '/partner/restaurant/hours',
      icon: <Clock className="w-4 h-4" />,
    },
    {
      label: 'Delivery Settings',
      path: '/partner/restaurant/delivery',
      icon: <Bike className="w-4 h-4" />,
    },
    {
      label: 'Earnings',
      path: '/partner/earnings',
      icon: <DollarSign className="w-4 h-4" />,
    },
    {
      label: 'Reviews',
      path: '/partner/reviews',
      icon: <Star className="w-4 h-4" />,
    },
    {
      label: 'Notifications',
      path: '/partner/notifications',
      icon: <Bell className="w-4 h-4" />,
      badge: unreadNotificationCount > 0 ? `${unreadNotificationCount}` : undefined,
      badgeColor: 'bg-orange-500 text-white',
    },
    {
      label: 'Settings',
      path: '/partner/settings',
      icon: <Settings className="w-4 h-4" />,
    },
  ];

  const handleStatusChange = (status: 'open' | 'temporarily_closed' | 'closed', duration?: string) => {
    updateRestaurantStatus(status, duration);
    setStatusMenuOpen(false);
  };

  const handleAcceptNewOrder = () => {
    if (newOrderAlert) {
      updateOrderStatus(newOrderAlert.id, 'accepted');
      dismissNewOrderAlert();
      navigate(`/partner/orders/${newOrderAlert.id}`);
    }
  };

  const handleConfirmReject = () => {
    if (newOrderAlert) {
      rejectOrder(newOrderAlert.id, rejectReason);
      setRejectModalOpen(false);
      dismissNewOrderAlert();
    }
  };

  const handleLogout = () => {
    partnerLogout();
    navigate('/partner/login');
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-neutral-900 flex">
      <SoundGate />
      {/* ================= DESKTOP SIDEBAR ================= */}
      <aside className="hidden lg:flex lg:flex-col w-64 bg-white border-r border-neutral-200/90 shrink-0 select-none">
        {/* Brand header */}
        <div className="p-5 border-b border-neutral-100 flex items-center justify-between">
          <Link to="/partner/dashboard" className="flex items-center gap-2">
            <FoodioLogo size="sm" showTagline={false} />
            <span className="px-1.5 py-0.5 rounded-md bg-orange-100 text-[#FF3B14] font-extrabold text-[10px] uppercase tracking-wider">
              Partner
            </span>
          </Link>
        </div>

        {/* Restaurant Mini Identity */}
        <div className="px-5 py-4 border-b border-neutral-100 bg-neutral-50/60 flex items-center gap-3">
          <img loading="lazy" decoding="async"
            src={restaurant.logo}
            alt=""
            className="w-10 h-10 rounded-xl object-cover border border-neutral-200 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <h4 className="text-xs font-bold text-neutral-900 truncate">
              {restaurant.name}
            </h4>
            <div className="flex items-center gap-1.5 text-[11px] text-neutral-500">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
              <span className="truncate">{restaurant.area}</span>
            </div>
          </div>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map(item => {
            const isActive = location.pathname === item.path;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-[#111418] text-white shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className={isActive ? 'text-[#FF3B14]' : 'text-neutral-400'}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-full ${item.badgeColor}`}
                  >
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Footer actions */}
        <div className="p-4 border-t border-neutral-100 space-y-2">
          <Link
            to={`/restaurants/${restaurant.id}`}
            target="_blank"
            className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-neutral-600 hover:text-[#FF3B14] hover:bg-orange-50 rounded-xl transition-colors"
          >
            <span className="flex items-center gap-2">
              <ExternalLink className="w-3.5 h-3.5 text-neutral-400" />
              <span>Customer Storefront</span>
            </span>
            <span className="text-[10px] text-neutral-400">Preview</span>
          </Link>

          <Link
            to="/"
            className="w-full block text-left px-3 py-1.5 text-[11px] font-medium text-neutral-400 hover:text-neutral-700"
          >
            ← Back to Foodio Home
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Partner Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ================= MAIN COLUMN ================= */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 bg-white border-b border-neutral-200/90 px-4 sm:px-6 lg:px-8 flex items-center justify-between shadow-xs" style={{ height: 'calc(4rem + var(--sat))', paddingTop: 'var(--sat)' }}>
          {/* Left: Mobile trigger & Page status */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-neutral-700 hover:bg-neutral-100 focus:outline-none"
              aria-label="Open sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="min-w-0 max-w-[9.5rem] sm:max-w-none">
              <h2 className="text-sm font-bold text-neutral-900 leading-tight truncate">
                {restaurant.name}
              </h2>
              <div className="flex items-center gap-2 text-[11px] text-neutral-400">
                <span className="hidden sm:inline">Bangladesh Partner Portal</span>
                <span className="hidden sm:inline">•</span>
                <span className="text-emerald-600 font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                  Live Orders
                </span>
              </div>
            </div>
          </div>

          {/* Right Controls: Status Dropdown + Bell */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {restaurant.status === 'open' && !scheduleNow.open && (
              <span className="hidden md:inline text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1">
                Outside your opening hours: customers see Closed. {scheduleNow.nextOpenText}
              </span>
            )}
            {/* Restaurant Status Selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setStatusMenuOpen(!statusMenuOpen)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  restaurant.status === 'open'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100/70'
                    : restaurant.status === 'temporarily_closed'
                    ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100/70'
                    : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100/70'
                }`}
                aria-expanded={statusMenuOpen}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    restaurant.status === 'open'
                      ? 'bg-emerald-500 animate-pulse'
                      : restaurant.status === 'temporarily_closed'
                      ? 'bg-amber-500'
                      : 'bg-rose-500'
                  }`}
                />
                <span className="capitalize">
                  {restaurant.status === 'temporarily_closed'
                    ? `Paused (${restaurant.temporaryCloseUntil || '30m'})`
                    : restaurant.status}
                </span>
                <ChevronDown className="w-3 h-3 text-neutral-400" />
              </button>

              {statusMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-neutral-100 py-2 z-50 animate-fadeIn text-xs">
                  <div className="px-4 py-2 border-b border-neutral-100 font-bold text-neutral-500 text-[11px] uppercase tracking-wide">
                    Restaurant Availability
                  </div>

                  <button
                    type="button"
                    onClick={() => handleStatusChange('open')}
                    className="w-full text-left px-4 py-2 hover:bg-emerald-50 flex items-center justify-between text-neutral-800 cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                      <strong>Open</strong> (Accepting orders)
                    </span>
                    {restaurant.status === 'open' && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    )}
                  </button>

                  <div className="border-t border-neutral-100 my-1"></div>

                  <div className="px-4 py-1 text-[11px] font-semibold text-amber-700">
                    Temporarily Pause Orders:
                  </div>

                  <button
                    type="button"
                    onClick={() => handleStatusChange('temporarily_closed', '30 min')}
                    className="w-full text-left px-4 py-1.5 hover:bg-amber-50 flex items-center justify-between text-neutral-700 cursor-pointer pl-7"
                  >
                    <span>Pause for 30 minutes</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStatusChange('temporarily_closed', '1 hour')}
                    className="w-full text-left px-4 py-1.5 hover:bg-amber-50 flex items-center justify-between text-neutral-700 cursor-pointer pl-7"
                  >
                    <span>Pause for 1 hour</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStatusChange('temporarily_closed', '2 hours')}
                    className="w-full text-left px-4 py-1.5 hover:bg-amber-50 flex items-center justify-between text-neutral-700 cursor-pointer pl-7"
                  >
                    <span>Pause for 2 hours</span>
                  </button>

                  <div className="border-t border-neutral-100 my-1"></div>

                  <button
                    type="button"
                    onClick={() => handleStatusChange('closed')}
                    className="w-full text-left px-4 py-2 hover:bg-rose-50 flex items-center justify-between text-rose-700 cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                      <strong>Closed for the day</strong>
                    </span>
                    {restaurant.status === 'closed' && (
                      <CheckCircle2 className="w-4 h-4 text-rose-600" />
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* Notification Bell */}
            <Link
              to="/partner/notifications"
              className="relative p-2 rounded-xl text-neutral-700 hover:text-[#FF3B14] hover:bg-neutral-100 transition-colors"
              aria-label="Partner Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadNotificationCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#FF3B14] text-white text-[9px] font-extrabold flex items-center justify-center animate-scaleIn">
                  {unreadNotificationCount}
                </span>
              )}
            </Link>
          </div>
        </header>

        {/* Content area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-5xl w-full mx-auto pb-28 lg:pb-8">
          {children}
        </main>
      </div>

      {/* ================= MOBILE BOTTOM NAVIGATION (restaurant app) ================= */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-neutral-200 px-2 pt-1.5 rounded-t-3xl shadow-xl grid grid-cols-5"
        style={{ paddingBottom: 'calc(var(--sab) + 6px)' }}
        aria-label="Restaurant navigation"
      >
        {[
          { label: 'Home', path: '/partner/dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
          { label: 'Orders', path: '/partner/orders', icon: <ShoppingBag className="w-5 h-5" />, badge: newOrdersCount > 0 ? String(newOrdersCount) : undefined },
          { label: 'Menu', path: '/partner/menu', icon: <UtensilsCrossed className="w-5 h-5" /> },
          { label: 'Earnings', path: '/partner/earnings', icon: <DollarSign className="w-5 h-5" /> },
        ].map(item => {
          const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`relative flex flex-col items-center gap-0.5 py-1.5 rounded-2xl transition-colors ${
                isActive ? 'text-[#FF3B14] font-extrabold bg-[#FF3B14]/10' : 'text-neutral-500 hover:text-neutral-900 font-medium'
              }`}
            >
              <div className="relative">
                {item.icon}
                {item.badge && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 bg-[#FF3B14] text-white text-[9px] font-extrabold rounded-full flex items-center justify-center animate-pulse">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] tracking-tight">{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="flex flex-col items-center gap-0.5 py-1.5 rounded-2xl text-neutral-500 font-medium"
        >
          <Menu className="w-5 h-5" />
          <span className="text-[10px] tracking-tight">More</span>
        </button>
      </nav>

      {/* ================= MOBILE SIDEBAR DRAWER ================= */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-neutral-900/50 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative w-72 max-w-[80vw] bg-white h-full flex flex-col z-10 animate-slideRight">
            <div className="p-4 border-b border-neutral-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FoodioLogo size="sm" showTagline={false} />
                <span className="px-1.5 py-0.5 rounded bg-orange-100 text-[#FF3B14] font-extrabold text-[10px]">
                  PARTNER
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="p-1.5 text-neutral-500 hover:bg-neutral-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-neutral-50 border-b border-neutral-100 flex items-center gap-3">
              <img loading="lazy" decoding="async" src={restaurant.logo} alt="" className="w-10 h-10 rounded-xl object-cover border border-neutral-200 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="font-bold text-xs text-neutral-900 truncate">{restaurant.name}</div>
                <div className="text-[11px] text-neutral-500 truncate">{restaurant.phone || restaurant.area}</div>
              </div>
            </div>

            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {navItems.map(item => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold ${
                    location.pathname === item.path
                      ? 'bg-[#111418] text-white'
                      : 'text-neutral-700 hover:bg-neutral-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${item.badgeColor}`}>
                      {item.badge}
                    </span>
                  )}
                </Link>
              ))}
            </nav>

            <div className="p-4 border-t border-neutral-100 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  handleLogout();
                }}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= REALISTIC INCOMING ORDER MODAL (SECTIONS 18 & 19) ================= */}
      {newOrderAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-neutral-200 space-y-5 animate-scaleIn">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div className="flex items-center gap-2 text-[#FF3B14]">
                <div className="w-10 h-10 rounded-2xl bg-orange-100 flex items-center justify-center animate-bounce">
                  <Bell className="w-5 h-5 text-[#FF3B14]" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-neutral-900 leading-tight">
                    New Order Received!
                  </h3>
                  <div className="text-xs font-mono font-bold text-[#FF3B14]">
                    #{newOrderAlert.id}
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                Just Now
              </span>
            </div>

            {/* Customer & Location */}
            <div className="bg-neutral-50 rounded-2xl p-3.5 border border-neutral-100 text-xs space-y-1">
              <div className="flex justify-between font-bold text-neutral-800">
                <span>Customer: {newOrderAlert.customer.name}</span>
                <span className="text-[#FF3B14]">{newOrderAlert.customer.area}</span>
              </div>
              <p className="text-neutral-500 text-[11px] truncate">
                {newOrderAlert.customer.address}
              </p>
              {newOrderAlert.customer.instructions && (
                <div className="text-[11px] text-amber-800 bg-amber-50 p-1.5 rounded-lg border border-amber-200 mt-1">
                  Note: {newOrderAlert.customer.instructions}
                </div>
              )}
            </div>

            {/* Dishes Summary */}
            <div className="space-y-2 text-xs">
              <div className="font-bold text-neutral-600 text-[11px] uppercase tracking-wide">
                Items to Prepare:
              </div>
              {newOrderAlert.items.map(it => (
                <div key={it.id} className="flex items-center justify-between font-medium text-neutral-800">
                  <span className="flex items-center gap-2">
                    <strong className="text-[#FF3B14]">{it.quantity}x</strong>
                    <span>{it.name}</span>
                  </span>
                  <span className="font-bold">৳{it.price * it.quantity}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-neutral-100 flex items-center justify-between font-extrabold text-sm text-neutral-900">
                <span>Total Amount:</span>
                <span className="text-[#FF3B14]">৳{newOrderAlert.total}</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRejectModalOpen(true)}
                className="py-2.5 px-4 rounded-xl border border-neutral-200 hover:bg-neutral-50 text-neutral-700 font-bold text-xs transition-colors cursor-pointer"
              >
                Reject Order
              </button>
              <button
                type="button"
                onClick={handleAcceptNewOrder}
                className="py-2.5 px-4 rounded-xl bg-[#FF3B14] hover:bg-[#e02600] text-white font-extrabold text-xs shadow-md transition-colors cursor-pointer"
              >
                Accept Order ✓
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= REJECT ORDER MODAL (SECTION 20) ================= */}
      {rejectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-neutral-200 space-y-4 animate-scaleIn">
            <div className="flex items-center gap-2 text-rose-600">
              <AlertCircle className="w-6 h-6" />
              <h3 className="font-bold text-base text-neutral-900">
                Reject this order?
              </h3>
            </div>
            <p className="text-xs text-neutral-500">
              Please specify the reason for cancelling order #{newOrderAlert?.id}. The customer will be informed immediately.
            </p>

            <div className="space-y-2 text-xs">
              {[
                'Restaurant too busy',
                'Item unavailable',
                'Restaurant temporarily closed',
                'Other kitchen emergency',
              ].map(reason => (
                <label
                  key={reason}
                  className="flex items-center gap-2.5 p-2 rounded-xl border border-neutral-200 hover:bg-neutral-50 cursor-pointer"
                >
                  <input
                    type="radio"
                    name="rejectReason"
                    value={reason}
                    checked={rejectReason === reason}
                    onChange={() => setRejectReason(reason)}
                    className="text-[#FF3B14] focus:ring-[#FF3B14]"
                  />
                  <span className="font-medium text-neutral-800">{reason}</span>
                </label>
              ))}
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setRejectModalOpen(false)}
              >
                Back
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleConfirmReject}
                className="bg-rose-600 hover:bg-rose-700 text-white"
              >
                Confirm Rejection
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
