import React, { useState } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { useRider } from '../../context/RiderContext';
import { FoodioLogo } from '../common/FoodioLogo';
import { RiderStatusBadge } from './RiderStatusBadge';
import { Button } from '../common/Button';
import {
  LayoutDashboard,
  Bike,
  Navigation,
  Clock,
  DollarSign,
  User,
  Bell,
  Settings,
  LogOut,
  Power,
  Flame,
  Radio,
  ExternalLink,
  ChevronRight,
  Menu,
  X,
  Compass,
} from 'lucide-react';
import { SoundGate } from '../common/SoundGate';
import { RiderAvatar } from './RiderAvatar';
import { RiderKycGate } from './RiderKycGate';
import { RiderToast } from './RiderToast';

interface RiderLayoutProps {
  children: React.ReactNode;
}

export const RiderLayout: React.FC<RiderLayoutProps> = ({ children }) => {
  const {
    profile,
    riderStatus,
    toggleOnlineStatus,
    availableRequests,
    activeDelivery,
    notifications,
    unreadNotificationCount,
    riderLogout,
    isRiderLoggedIn,
    kyc,
    kycLoaded,
  } = useRider();

  const navigate = useNavigate();
  const location = useLocation();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Authentication Guard for Rider Portal
  React.useEffect(() => {
    if (!isRiderLoggedIn) {
      navigate('/rider/login', { replace: true });
    }
  }, [isRiderLoggedIn, navigate]);

  if (!isRiderLoggedIn) {
    return (
      <div className="min-h-screen bg-neutral-900 flex items-center justify-center text-neutral-400 text-xs">
        Checking rider authentication...
      </div>
    );
  }

  // First login: the rider must upload their own photo + NID + driving licence before using the portal.
  // (Also shown again if the admin rejected the documents.)
  if (!kycLoaded) {
    return (
      <div className="min-h-screen bg-neutral-100 flex items-center justify-center text-neutral-500 text-xs">
        Loading your profile...
      </div>
    );
  }
  // Documents sent but not checked yet: wait here until the admin presses Verify.
  if (kyc && kyc.status !== 'rejected' && kyc.status !== 'verified') {
    return (
      <div className="min-h-screen bg-neutral-100 flex flex-col items-center justify-center text-center px-8">
        <h1 className="text-xl font-black text-neutral-900">Documents received</h1>
        <p className="mt-2 text-sm text-neutral-500">Our team is checking them. This page opens by itself once you are verified.</p>
        <button type="button" onClick={() => riderLogout()} className="mt-6 text-sm font-bold text-[#FF3B14]">Sign out</button>
      </div>
    );
  }
  if (!kyc || kyc.status === 'rejected') {
    return (
      <>
        <RiderKycGate />
        <RiderToast />
      </>
    );
  }

  const availableCount = availableRequests.length;

  const navItems = [
    {
      label: 'Dashboard',
      path: '/rider/dashboard',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      label: 'Available Deliveries',
      path: '/rider/deliveries',
      icon: <Bike className="w-4 h-4" />,
      badge: availableCount > 0 ? `${availableCount} New` : undefined,
      badgeColor: 'bg-[#FF3B14] text-white animate-pulse',
    },
    {
      label: 'Active Delivery',
      path: '/rider/active-delivery',
      icon: <Navigation className="w-4 h-4" />,
      badge: activeDelivery ? 'LIVE' : undefined,
      badgeColor: 'bg-emerald-500 text-white font-black animate-bounce',
    },
    {
      label: 'Delivery History',
      path: '/rider/history',
      icon: <Clock className="w-4 h-4" />,
    },
    {
      label: 'Earnings',
      path: '/rider/earnings',
      icon: <DollarSign className="w-4 h-4" />,
    },
    {
      label: 'Rider Profile',
      path: '/rider/profile',
      icon: <User className="w-4 h-4" />,
    },
    {
      label: 'Notifications',
      path: '/rider/notifications',
      icon: <Bell className="w-4 h-4" />,
      badge: unreadNotificationCount > 0 ? `${unreadNotificationCount}` : undefined,
      badgeColor: 'bg-orange-500 text-white',
    },
    {
      label: 'Settings',
      path: '/rider/settings',
      icon: <Settings className="w-4 h-4" />,
    },
  ];

  // Mobile bottom bar items
  const mobileBottomItems = [
    {
      label: 'Home',
      path: '/rider/dashboard',
      icon: <LayoutDashboard className="w-5 h-5" />,
    },
    {
      label: 'Deliveries',
      path: '/rider/deliveries',
      icon: <Bike className="w-5 h-5" />,
      badge: availableCount > 0 ? availableCount : undefined,
    },
    {
      label: 'Active',
      path: '/rider/active-delivery',
      icon: <Navigation className="w-5 h-5" />,
      highlight: !!activeDelivery,
    },
    {
      label: 'Earnings',
      path: '/rider/earnings',
      icon: <DollarSign className="w-5 h-5" />,
    },
    {
      label: 'Profile',
      path: '/rider/profile',
      icon: <User className="w-5 h-5" />,
    },
  ];

  const handleLogout = () => {
    if (riderLogout()) navigate('/rider/login');
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-neutral-900 flex">
      <SoundGate />
      <RiderToast />
      {/* ================= DESKTOP SIDEBAR ================= */}
      <aside className="hidden lg:flex lg:flex-col w-64 bg-white border-r border-neutral-200/90 shrink-0 select-none">
        {/* Brand header */}
        <div className="p-5 border-b border-neutral-100 flex items-center justify-between">
          <Link to="/rider/dashboard" className="flex items-center gap-2">
            <FoodioLogo size="sm" showTagline={false} />
            <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-extrabold text-[10px] uppercase tracking-wider">
              RIDER
            </span>
          </Link>
        </div>

        {/* Rider Profile Card */}
        <div className="px-5 py-4 border-b border-neutral-100 bg-neutral-50/60 flex items-center gap-3">
          <RiderAvatar
            src={profile.avatar}
            name={profile.name}
            className="w-10 h-10 rounded-full border-2 border-white shadow-xs"
          />
          <div className="min-w-0 flex-1">
            <h4 className="text-xs font-bold text-neutral-900 truncate">
              {profile.name}
            </h4>
            <div className="flex items-center gap-1.5 text-[11px] text-neutral-500">
              <span className="text-[#FF3B14] font-bold">★ {profile.rating > 0 ? profile.rating.toFixed(1) : '0'}</span>
              <span>•</span>
              <span className="truncate">{profile.vehicleModel.split(' ')[0]}</span>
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

        {/* Footer controls */}
        <div className="p-4 border-t border-neutral-100 space-y-2">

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
            <span>Rider Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ================= MAIN COLUMN ================= */}
      <div className="flex-1 flex flex-col min-w-0 pb-24 lg:pb-8">
        {/* Topbar */}
        <header className="sticky top-0 z-30 bg-white border-b border-neutral-200/90 px-4 sm:px-6 lg:px-8 flex items-center justify-between shadow-xs" style={{ height: 'calc(4rem + var(--sat))', paddingTop: 'var(--sat)' }}>
          {/* Left: Mobile trigger & Status indicator */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden p-2 rounded-xl text-neutral-700 hover:bg-neutral-100 focus:outline-none"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div>
              <RiderStatusBadge status={riderStatus} showDetails={true} />
            </div>
          </div>

          {/* Right Controls: Online Toggle Button + Bell */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Online / Offline Switch */}
            <button
              type="button"
              onClick={toggleOnlineStatus}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-extrabold shadow-sm transition-all cursor-pointer ${
                riderStatus === 'online'
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : riderStatus === 'on_delivery'
                  ? 'bg-[#FF3B14] hover:bg-[#e02600] text-white'
                  : 'bg-neutral-800 hover:bg-neutral-900 text-white'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span>
                {riderStatus === 'online'
                  ? 'Go Offline'
                  : riderStatus === 'on_delivery'
                  ? 'Active Delivery'
                  : 'Go Online'}
              </span>
            </button>

            {/* Notification Bell */}
            <Link
              to="/rider/notifications"
              className="relative p-2 rounded-xl text-neutral-700 hover:text-[#FF3B14] hover:bg-neutral-100 transition-colors"
              aria-label="Rider Notifications"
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
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-5xl w-full mx-auto">
          {kyc.status === 'submitted' && (
            <div className="mb-4 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              <strong>Documents under review.</strong> Your NID and driving licence were sent to Foodio. You will see “Verified” on your profile once the
              admin approves them.
            </div>
          )}
          {children}
        </main>
      </div>

      {/* ================= MOBILE BOTTOM NAVIGATION (SECTION 41) ================= */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-neutral-200 px-2 pt-2 rounded-t-3xl flex items-center justify-around shadow-xl" style={{ paddingBottom: 'calc(var(--sab) + 8px)' }}>
        {mobileBottomItems.map(item => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`relative flex flex-col items-center gap-1 py-1 px-3 rounded-2xl transition-all ${
                isActive
                  ? 'text-[#FF3B14] font-extrabold bg-[#FF3B14]/10'
                  : item.highlight
                  ? 'text-emerald-600 font-bold'
                  : 'text-neutral-500 hover:text-neutral-900 font-medium'
              }`}
            >
              <div className="relative">
                {item.icon}
                {item.badge && (
                  <span className="absolute -top-1.5 -right-2.5 px-1.5 py-0.2 bg-[#FF3B14] text-white text-[9px] font-extrabold rounded-full animate-bounce">
                    {item.badge}
                  </span>
                )}
                {item.highlight && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 bg-emerald-500 rounded-full animate-ping" />
                )}
              </div>
              <span className="text-[10px] tracking-tight">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* ================= MOBILE SIDE DRAWER ================= */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-neutral-900/50 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative w-72 max-w-[80vw] bg-white h-full flex flex-col z-10 animate-slideRight">
            <div className="p-4 border-b border-neutral-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FoodioLogo size="sm" showTagline={false} />
                <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-extrabold text-[10px]">
                  RIDER
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="p-1.5 text-neutral-500 hover:bg-neutral-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-neutral-50 border-b border-neutral-100 flex items-center gap-3">
              <RiderAvatar
                src={profile.avatar}
                name={profile.name}
                className="w-10 h-10 rounded-full border"
              />
              <div className="min-w-0 flex-1">
                <div className="font-bold text-xs text-neutral-900">{profile.name}</div>
                <div className="text-[11px] text-neutral-500">{profile.phone}</div>
              </div>
            </div>

            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {navItems.map(item => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileDrawerOpen(false)}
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
                  setMobileDrawerOpen(false);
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
    </div>
  );
};
