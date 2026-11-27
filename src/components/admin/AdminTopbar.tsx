import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import { AdminRole } from '../../types/admin';
import {
  Search,
  Bell,
  Menu,
  ShieldCheck,
  ChevronDown,
  ShoppingBag,
  Store,
  Bike,
  Users,
  Navigation,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  X,
  ExternalLink,
} from 'lucide-react';

interface AdminTopbarProps {
  onToggleMobileMenu: () => void;
  onOpenSimulator: () => void;
}

export const AdminTopbar: React.FC<AdminTopbarProps> = ({
  onToggleMobileMenu,
  onOpenSimulator,
}) => {
  const {
    currentAdmin,
    switchRole,
    isSuperAdmin,
    orders,
    restaurants,
    riders,
    customers,
    deliveries,
    notifications,
    restaurantApplications,
    riderApplications,
    getRiderKyc,
  } = useAdmin();

  const navigate = useNavigate();

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  // Notification center state
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  // Role switcher dropdown
  const [isRoleOpen, setIsRoleOpen] = useState(false);
  const roleRef = useRef<HTMLDivElement>(null);

  // Close popovers on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotifOpen(false);
      }
      if (roleRef.current && !roleRef.current.contains(e.target as Node)) {
        setIsRoleOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter entities based on query
  const q = searchQuery.trim().toLowerCase();
  const matchedOrders = q
    ? orders.filter(o => o.orderNumber.toLowerCase().includes(q) || o.customer.name.toLowerCase().includes(q)).slice(0, 3)
    : [];
  const matchedRestaurants = q
    ? restaurants.filter(r => r.name.toLowerCase().includes(q) || r.area.toLowerCase().includes(q)).slice(0, 3)
    : [];
  const matchedRiders = q
    ? riders.filter(r => r.name.toLowerCase().includes(q) || r.phone.includes(q)).slice(0, 3)
    : [];
  const matchedCustomers = q
    ? customers.filter(c => c.name.toLowerCase().includes(q) || c.phone.includes(q)).slice(0, 3)
    : [];

  const totalResultsCount =
    matchedOrders.length + matchedRestaurants.length + matchedRiders.length + matchedCustomers.length;

  const handleSelectResult = (path: string) => {
    setIsSearchOpen(false);
    setSearchQuery('');
    navigate(path);
  };

  const roles: AdminRole[] = [
    'Super Admin',
    'Operations Manager',
    'Support Agent',
    'Finance Manager',
    'Content Manager',
  ];

  // Real alerts only, built from live data. Nothing here is hardcoded.
  const unreadAlerts: { title: string; desc: string; time: string; icon: any; color: string; path: string }[] = [];

  const pendingOrders = orders.filter(o => o.status === 'PENDING').length;
  if (pendingOrders > 0) {
    unreadAlerts.push({
      title: 'New Orders Waiting',
      desc: `${pendingOrders} order${pendingOrders > 1 ? 's are' : ' is'} waiting for the restaurant to accept.`,
      time: 'Now',
      icon: ShoppingBag,
      color: 'text-amber-400',
      path: '/admin/orders',
    });
  }

  const riderDocsToReview = riders.filter(r => getRiderKyc(r.id)?.status === 'submitted');
  if (riderDocsToReview.length > 0) {
    unreadAlerts.push({
      title: 'Rider Documents To Verify',
      desc:
        riderDocsToReview.length === 1
          ? `${riderDocsToReview[0].name} uploaded NID${riderDocsToReview[0].vehicleType === 'bicycle' ? '' : ' and driving license'} for verification.`
          : `${riderDocsToReview.length} riders uploaded their documents for verification.`,
      time: 'Pending',
      icon: Bike,
      color: 'text-emerald-400',
      path: riderDocsToReview.length === 1 ? `/admin/riders/${riderDocsToReview[0].id}` : '/admin/riders',
    });
  }

  const pendingRestApps = restaurantApplications.filter(a => a.status === 'Pending').length;
  if (pendingRestApps > 0) {
    unreadAlerts.push({
      title: 'New Restaurant Applications',
      desc: `${pendingRestApps} restaurant application${pendingRestApps > 1 ? 's are' : ' is'} waiting for review.`,
      time: 'Pending',
      icon: Store,
      color: 'text-sky-400',
      path: '/admin/restaurants/applications',
    });
  }

  const pendingRiderApps = riderApplications.filter(a => a.status === 'Pending').length;
  if (pendingRiderApps > 0) {
    unreadAlerts.push({
      title: 'New Rider Applications',
      desc: `${pendingRiderApps} rider application${pendingRiderApps > 1 ? 's are' : ' is'} waiting for review.`,
      time: 'Pending',
      icon: Bike,
      color: 'text-emerald-400',
      path: '/admin/riders/applications',
    });
  }

  return (
    <header className="h-16 bg-neutral-950/90 backdrop-blur-md border-b border-neutral-800/80 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30 select-none">
      {/* Left: Mobile Toggle & Search */}
      <div className="flex items-center gap-3 flex-1 max-w-xl">
        <button
          type="button"
          onClick={onToggleMobileMenu}
          className="lg:hidden p-2 rounded-xl bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-white cursor-pointer"
          aria-label="Open Navigation Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Global Search Input with Popover */}
        <div ref={searchRef} className="relative w-full">
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search Orders, Restaurants, Riders, Customers..."
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value);
                setIsSearchOpen(true);
              }}
              onFocus={() => setIsSearchOpen(true)}
              className="w-full pl-9 pr-8 py-2 bg-neutral-900 border border-neutral-800 rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Grouped Live Search Popover */}
          {isSearchOpen && searchQuery && (
            <div className="absolute left-0 right-0 top-full mt-2 bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl overflow-hidden z-50 max-h-96 overflow-y-auto">
              {totalResultsCount === 0 ? (
                <div className="p-6 text-center text-xs text-neutral-500">
                  No matching orders, partners or customers found for "{searchQuery}".
                </div>
              ) : (
                <div className="p-2 divide-y divide-neutral-800/80 text-xs">
                  {matchedOrders.length > 0 && (
                    <div className="py-2">
                      <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-neutral-500 mb-1">
                        Orders ({matchedOrders.length})
                      </p>
                      {matchedOrders.map(ord => (
                        <button
                          key={ord.id}
                          type="button"
                          onClick={() => handleSelectResult(`/admin/orders/${ord.id}`)}
                          className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-neutral-800/80 text-left transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <ShoppingBag className="w-3.5 h-3.5 text-[#FF3B14]" />
                            <span className="font-bold text-white">{ord.orderNumber}</span>
                            <span className="text-neutral-400">• {ord.customer.name}</span>
                          </div>
                          <span className="text-emerald-400 font-bold">৳{ord.total}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {matchedRestaurants.length > 0 && (
                    <div className="py-2">
                      <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-neutral-500 mb-1">
                        Restaurants ({matchedRestaurants.length})
                      </p>
                      {matchedRestaurants.map(rest => (
                        <button
                          key={rest.id}
                          type="button"
                          onClick={() => handleSelectResult(`/admin/restaurants/${rest.id}`)}
                          className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-neutral-800/80 text-left transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <Store className="w-3.5 h-3.5 text-sky-400" />
                            <span className="font-bold text-white">{rest.name}</span>
                            <span className="text-neutral-500">({rest.area})</span>
                          </div>
                          <span className="text-amber-400 font-bold">★ {rest.rating}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {matchedRiders.length > 0 && (
                    <div className="py-2">
                      <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-neutral-500 mb-1">
                        Riders Fleet ({matchedRiders.length})
                      </p>
                      {matchedRiders.map(rider => (
                        <button
                          key={rider.id}
                          type="button"
                          onClick={() => handleSelectResult(`/admin/riders/${rider.id}`)}
                          className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-neutral-800/80 text-left transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <Bike className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="font-bold text-white">{rider.name}</span>
                            <span className="text-neutral-500 font-mono text-[11px]">{rider.phone}</span>
                          </div>
                          <span className="text-neutral-400 capitalize">{rider.status}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {matchedCustomers.length > 0 && (
                    <div className="py-2">
                      <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-neutral-500 mb-1">
                        Customers ({matchedCustomers.length})
                      </p>
                      {matchedCustomers.map(cust => (
                        <button
                          key={cust.id}
                          type="button"
                          onClick={() => handleSelectResult(`/admin/customers/${cust.id}`)}
                          className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-neutral-800/80 text-left transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <Users className="w-3.5 h-3.5 text-purple-400" />
                            <span className="font-bold text-white">{cust.name}</span>
                            <span className="text-neutral-500 text-[11px]">{cust.area}</span>
                          </div>
                          <span className="text-neutral-400">{cust.totalOrders} orders</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right: Quick Sandbox Simulator, Notifications & Role Switcher */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Customer Storefront Link */}
        <Link
          to="/"
          className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-neutral-800 text-xs font-semibold transition-all"
          title="Open Customer Storefront"
        >
          <ExternalLink className="w-3.5 h-3.5 text-neutral-400" />
          <span>Storefront</span>
        </Link>


        {/* Notification Dropdown */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setIsNotifOpen(!isNotifOpen)}
            className="p-2 rounded-xl bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-white transition-colors relative cursor-pointer"
            aria-label="View Operational Alerts"
          >
            <Bell className="w-4 h-4" />
            {unreadAlerts.length > 0 && (
              <>
                <span className="w-2 h-2 rounded-full bg-[#FF3B14] absolute top-2 right-2 animate-ping" />
                <span className="w-2 h-2 rounded-full bg-[#FF3B14] absolute top-2 right-2" />
              </>
            )}
          </button>

          {isNotifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl p-4 z-50 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-800">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white">Live Platform Alerts</span>
                  {unreadAlerts.length > 0 && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-rose-500/20 text-rose-400">
                      {unreadAlerts.length} Unresolved
                    </span>
                  )}
                </div>
                <Link
                  to="/admin/notifications"
                  onClick={() => setIsNotifOpen(false)}
                  className="text-[11px] font-semibold text-orange-400 hover:underline"
                >
                  View All &rarr;
                </Link>
              </div>

              <div className="space-y-2">
                {unreadAlerts.length === 0 && (
                  <p className="p-4 text-center text-xs text-neutral-500">No alerts right now. Everything is up to date.</p>
                )}
                {unreadAlerts.map((alert, idx) => {
                  const Icon = alert.icon;
                  return (
                    <div
                      key={idx}
                      onClick={() => {
                        setIsNotifOpen(false);
                        navigate(alert.path);
                      }}
                      className="p-2.5 rounded-xl bg-neutral-950/60 hover:bg-neutral-800/60 border border-neutral-800 transition-colors cursor-pointer flex items-start gap-3 text-xs"
                    >
                      <div className={`p-2 rounded-lg bg-neutral-900 shrink-0 ${alert.color}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="font-bold text-white truncate">{alert.title}</p>
                          <span className="text-[10px] text-neutral-500 whitespace-nowrap ml-1">
                            {alert.time}
                          </span>
                        </div>
                        <p className="text-[11px] text-neutral-400 mt-0.5 leading-relaxed">
                          {alert.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Staff: fixed role badge. Super Admin: role switcher */}
        {!isSuperAdmin && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-neutral-900 border border-neutral-800 text-xs font-bold text-white">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden md:inline">{currentAdmin.name} · {currentAdmin.role}</span>
          </div>
        )}
        {isSuperAdmin && (        <div ref={roleRef} className="relative">
          <button
            type="button"
            onClick={() => setIsRoleOpen(!isRoleOpen)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-neutral-900 border border-neutral-800 hover:border-neutral-700 text-xs font-bold text-white transition-all cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden md:inline">{currentAdmin.role}</span>
            <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
          </button>

          {isRoleOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl p-2 z-50 space-y-1">
              <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-500 border-b border-neutral-800">
                Switch Operational Role
              </p>
              {roles.map(r => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    switchRole(r);
                    setIsRoleOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-left transition-colors cursor-pointer ${
                    currentAdmin.role === r
                      ? 'bg-[#FF3B14]/15 text-[#FF3B14] font-bold'
                      : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
                  }`}
                >
                  <span>{r}</span>
                  {currentAdmin.role === r && <CheckCircle2 className="w-3.5 h-3.5 text-[#FF3B14]" />}
                </button>
              ))}
            </div>
          )}
        </div>
        )}
      </div>
    </header>
  );
};
