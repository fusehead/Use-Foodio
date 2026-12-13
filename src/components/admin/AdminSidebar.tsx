import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import { FoodioLogo } from '../common/FoodioLogo';
import { subscribeAllPayouts } from '../../services/payouts';
import {
  LayoutDashboard,
  ShoppingBag,
  Store,
  Bike,
  Users,
  Navigation,
  CreditCard,
  Building2,
  Star,
  Tag,
  Grid,
  MapPin,
  Bell,
  BarChart3,
  TrendingUp,
  History,
  Settings,
  LogOut,
  ChevronRight,
  ShieldCheck,
  FileCheck2,
  Wallet,
  Trash2,
  Banknote,
} from 'lucide-react';

interface AdminSidebarProps {
  onCloseMobile?: () => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({ onCloseMobile }) => {
  const { currentAdmin, isSuperAdmin, canSeeFinance, logout, orders, restaurantApplications, riderApplications, deliveries } = useAdmin();
  const navigate = useNavigate();
  const location = useLocation();

  const [pendingPayoutsCount, setPendingPayoutsCount] = useState(0);
  useEffect(() => {
    const unsub = subscribeAllPayouts(rows => setPendingPayoutsCount(rows.filter(r => r.status === 'pending').length));
    return () => unsub();
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  const pendingOrdersCount = orders.filter(o => o.status === 'PENDING').length;
  const pendingRestAppsCount = restaurantApplications.filter(a => a.status === 'Pending').length;
  const pendingRiderAppsCount = riderApplications.filter(a => a.status === 'Pending').length;
  const activeDeliveriesCount = deliveries.filter(d => d.status !== 'DELIVERED' && d.status !== 'CANCELLED').length;

  const navGroups = [
    {
      group: 'Operations Core',
      items: [
        { label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
        { label: 'Orders', path: '/admin/orders', icon: ShoppingBag, badge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined, badgeColor: 'bg-amber-500' },
        { label: 'Deliveries', path: '/admin/deliveries', icon: Navigation, badge: activeDeliveriesCount > 0 ? activeDeliveriesCount : undefined, badgeColor: 'bg-[#FF3B14]' },
      ],
    },
    {
      group: 'Marketplace Partners',
      items: [
        { label: 'Restaurants', path: '/admin/restaurants', icon: Store, badge: pendingRestAppsCount > 0 ? `${pendingRestAppsCount} app` : undefined, badgeColor: 'bg-sky-500' },
        { label: 'Riders Fleet', path: '/admin/riders', icon: Bike, badge: pendingRiderAppsCount > 0 ? `${pendingRiderAppsCount} app` : undefined, badgeColor: 'bg-emerald-500' },
        { label: 'Customers', path: '/admin/customers', icon: Users },
      ],
    },
    {
      group: 'Finance & Growth',
      items: [
        { label: 'Payments', path: '/admin/payments', icon: CreditCard },
        { label: 'Payout Requests', path: '/admin/payouts', icon: Wallet, badge: pendingPayoutsCount > 0 ? pendingPayoutsCount : undefined, badgeColor: 'bg-emerald-500' },
        { label: 'Platform Revenue', path: '/admin/platform-revenue', icon: TrendingUp },
        { label: 'Settlements', path: '/admin/settlements', icon: Building2 },
        { label: 'Rider Cash', path: '/admin/rider-cash', icon: Banknote },
        { label: 'Reviews', path: '/admin/reviews', icon: Star },
        { label: 'Offers & Promos', path: '/admin/offers', icon: Tag },
      ],
    },
    {
      group: 'Catalog & Coverage',
      items: [
        { label: 'Categories', path: '/admin/categories', icon: Grid },
        { label: 'Service Areas', path: '/admin/areas', icon: MapPin },
        { label: 'Restaurant Locations', path: '/admin/restaurant-locations', icon: MapPin },
        { label: 'Notifications', path: '/admin/notifications', icon: Bell },
        { label: 'Reports', path: '/admin/reports', icon: BarChart3 },
      ],
    },
    {
      group: 'Administration',
      items: [
        { label: 'Staff & Roles', path: '/admin/staff', icon: ShieldCheck },
        { label: 'API Integrations', path: '/admin/integrations', icon: MapPin },
        { label: 'Activity Log', path: '/admin/activity-log', icon: History },
        { label: 'Settings', path: '/admin/settings', icon: Settings },
        { label: 'Test Data Cleanup', path: '/admin/data-cleanup', icon: Trash2 },
      ],
    },
  ];

  // Staff see a reduced menu: no money pages unless Finance/Operations, and no Administration controls.
  const financeOnly = ['/admin/payments', '/admin/payouts', '/admin/platform-revenue', '/admin/settlements', '/admin/rider-cash'];
  const superOnly = ['/admin/staff', '/admin/integrations', '/admin/settings', '/admin/data-cleanup'];
  const visibleGroups = navGroups
    .map(g => ({
      ...g,
      items: g.items.filter(i => (isSuperAdmin || !superOnly.includes(i.path)) && (canSeeFinance || !financeOnly.includes(i.path))),
    }))
    .filter(g => g.items.length > 0);

  return (
    <aside className="w-64 bg-neutral-950 border-r border-neutral-800/80 flex flex-col h-full text-neutral-300 select-none">
      {/* Brand Header */}
      <div className="p-5 border-b border-neutral-800/80 flex items-center justify-between">
        <div className="flex flex-col">
          <FoodioLogo size="sm" variant="dark" showTagline={false} />
          <div className="flex items-center gap-1.5 mt-1.5 pl-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[10px] font-black uppercase tracking-wider text-neutral-400">
              Operations Center
            </span>
          </div>
        </div>
      </div>

      {/* Navigation Links Scrollable */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5 scrollbar-thin scrollbar-thumb-neutral-800">
        {visibleGroups.map((group, gIdx) => (
          <div key={gIdx} className="space-y-1">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-neutral-500 mb-1.5">
              {group.group}
            </p>
            {group.items.map((item, iIdx) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path || (item.path !== '/admin/dashboard' && location.pathname.startsWith(item.path));
              return (
                <NavLink
                  key={iIdx}
                  to={item.path}
                  onClick={onCloseMobile}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-[#FF3B14] text-white shadow-md shadow-[#FF3B14]/20'
                      : 'text-neutral-400 hover:text-white hover:bg-neutral-900/80'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </div>

                  {item.badge && (
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full text-white ${
                        isActive ? 'bg-white/20' : item.badgeColor || 'bg-[#FF3B14]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>
        ))}
      </div>

      {/* Admin Profile & Logout Footer */}
      <div className="p-3 border-t border-neutral-800/80 bg-neutral-900/40 space-y-2">
        <div className="flex items-center gap-2.5 p-2 rounded-xl bg-neutral-900 border border-neutral-800">
          <div className="w-8 h-8 rounded-lg bg-orange-500/20 text-[#FF3B14] font-bold text-xs flex items-center justify-center border border-orange-500/30 shrink-0">
            {currentAdmin.name.charAt(0)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-white truncate">{currentAdmin.name}</p>
            <span className="inline-flex items-center text-[10px] font-medium text-emerald-400">
              <ShieldCheck className="w-3 h-3 mr-0.5" />
              <span>{currentAdmin.role}</span>
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
};
