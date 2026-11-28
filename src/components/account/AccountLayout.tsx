import React from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { IS_APP } from '../../appMode';
import {
  LayoutDashboard,
  ShoppingBag,
  Heart,
  MapPin,
  User,
  Settings,
  LogOut,
  ChevronRight,
  ShieldCheck,
  Phone,
} from 'lucide-react';

interface AccountLayoutProps {
  children: React.ReactNode;
}

export const AccountLayout: React.FC<AccountLayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (!user) {
    // If somehow landed here while logged out, show pleasant redirect
    return (
      <div className="min-h-screen bg-neutral-50/50 pt-32 pb-20 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-3xl border border-neutral-200 text-center max-w-md w-full space-y-4 shadow-sm">
          <h2 className="text-xl font-bold text-neutral-900">Please log in</h2>
          <p className="text-xs text-neutral-500">
            You need to be logged into your Foodio customer account to access this page.
          </p>
          <button
            onClick={() => navigate('/login')}
            className="w-full py-2.5 bg-[#FF3B14] text-white rounded-xl font-bold text-xs"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  const navItems = [
    { label: 'Overview', path: '/account', end: true, icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: 'My Orders', path: '/account/orders', end: false, icon: <ShoppingBag className="w-4 h-4" /> },
    { label: 'Favorites', path: '/account/favorites', end: true, icon: <Heart className="w-4 h-4" /> },
    { label: 'Saved Addresses', path: '/account/addresses', end: true, icon: <MapPin className="w-4 h-4" /> },
    { label: 'Profile', path: '/account/profile', end: true, icon: <User className="w-4 h-4" /> },
    { label: 'Settings', path: '/account/settings', end: true, icon: <Settings className="w-4 h-4" /> },
  ];

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isRoot = location.pathname === '/account' || location.pathname === '/account/';

  // ---------- Android app: profile header + settings-style menu ----------
  if (IS_APP) {
    const menu = navItems.filter(i => i.path !== '/account');
    return (
      <div className="min-h-screen bg-neutral-50 pb-24" style={isRoot ? undefined : { paddingTop: 'calc(var(--sat) + 4.5rem)' }}>
        {isRoot && (
          <div
            className="bg-gradient-to-br from-[#FF7A00] to-[#FF3B14] rounded-b-[2rem] px-4 pb-7 shadow-lg shadow-orange-500/20"
            style={{ paddingTop: 'calc(var(--sat) + 20px)' }}
          >
            <div className="flex items-center gap-3.5">
              <img
                src={user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'}
                alt={user.name}
                className="w-16 h-16 rounded-full object-cover border-[3px] border-white/80 shadow-md"
              />
              <div className="min-w-0 text-white">
                <h2 className="text-xl font-extrabold truncate">{user.name}</h2>
                <p className="text-xs text-white/85 truncate">{user.email}</p>
                {user.phone && (
                  <p className="text-xs text-white/85 flex items-center gap-1 mt-0.5">
                    <Phone className="w-3 h-3" /> {user.phone}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="px-4 mt-5 space-y-5">
          {isRoot && (
            <nav className="bg-white rounded-3xl border border-neutral-100 shadow-sm overflow-hidden divide-y divide-neutral-100">
              {menu.map(item => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className="flex items-center gap-3 px-4 py-3.5 active:bg-neutral-50"
                >
                  <span className="w-9 h-9 rounded-xl bg-orange-50 text-[#FF3B14] flex items-center justify-center">{item.icon}</span>
                  <span className="flex-1 text-sm font-bold text-neutral-900">{item.label}</span>
                  <ChevronRight className="w-4 h-4 text-neutral-400" />
                </NavLink>
              ))}
            </nav>
          )}

          <section className="min-w-0">{children}</section>

          {isRoot && (
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-white border border-rose-100 text-rose-600 font-extrabold text-sm shadow-sm active:bg-rose-50"
            >
              <LogOut className="w-4 h-4" /> Log out
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50/60 pt-20 pb-24">
      {/* Breadcrumb Navigation */}
      <div className="bg-white border-b border-neutral-100 py-3">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex items-center gap-1.5 text-xs text-neutral-500 font-medium">
            <NavLink to="/" className="hover:text-neutral-900 transition-colors">
              Home
            </NavLink>
            <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
            <span className="text-neutral-900 font-semibold">Account Dashboard</span>
          </nav>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        {/* Mobile Header Card */}
        <div className="lg:hidden bg-white rounded-3xl p-5 border border-neutral-200 shadow-xs mb-6">
          <div className="flex items-center gap-3">
            <img
              src={user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'}
              alt={user.name}
              className="w-14 h-14 rounded-2xl object-cover border border-neutral-100 shadow-xs"
            />
            <div className="flex-1 min-w-0">
              <h2 className="text-base font-bold text-neutral-900 truncate">{user.name}</h2>
              <div className="text-xs text-neutral-500 truncate">{user.email || user.phone}</div>
              <div className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                <ShieldCheck className="w-3 h-3" />
                <span>Verified Bangladesh Foodie</span>
              </div>
            </div>
          </div>

          {/* Mobile Horizontal Navigation Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pt-4 mt-3 border-t border-neutral-100 scrollbar-none">
            {navItems.map(item => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-colors ${
                    isActive
                      ? 'bg-[#111418] text-white shadow-xs'
                      : 'bg-neutral-100 text-neutral-600 hover:text-neutral-900'
                  }`
                }
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>
        </div>

        {/* Main Grid: Desktop Sidebar + Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Desktop Left Sidebar Navigation */}
          <aside className="hidden lg:block lg:col-span-3 bg-white rounded-3xl border border-neutral-200/90 p-5 shadow-xs sticky top-24 space-y-6">
            {/* User Profile Card */}
            <div className="flex items-center gap-3 pb-5 border-b border-neutral-100">
              <img
                src={user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'}
                alt={user.name}
                className="w-12 h-12 rounded-2xl object-cover border border-neutral-100 shadow-xs shrink-0"
              />
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-neutral-900 truncate">{user.name}</h3>
                <p className="text-[11px] text-neutral-400 truncate">{user.email || user.phone}</p>
                <span className="inline-block mt-1 text-[10px] font-bold text-[#FF3B14] bg-orange-50 px-2 py-0.5 rounded-md">
                  Foodio Member
                </span>
              </div>
            </div>

            {/* Nav list */}
            <nav className="space-y-1">
              {navItems.map(item => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-orange-50 text-[#FF3B14] font-extrabold shadow-xs'
                        : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50'
                    }`
                  }
                >
                  <span className="shrink-0">{item.icon}</span>
                  <span>{item.label}</span>
                </NavLink>
              ))}

              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors mt-4 text-left cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Logout</span>
              </button>
            </nav>
          </aside>

          {/* Right Main Content */}
          <section className="lg:col-span-9 min-w-0">
            {children}
          </section>
        </div>
      </div>
    </div>
  );
};
