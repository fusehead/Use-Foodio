import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  User,
  ShoppingBag,
  Heart,
  MapPin,
  Settings,
  LogOut,
  ChevronDown,
  LayoutDashboard,
} from 'lucide-react';

export const UserMenu: React.FC = () => {
  const { user, isLoggedIn, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!isLoggedIn || !user) {
    return (
      <div className="flex items-center gap-2">
        <Link
          to="/login"
          className="text-xs sm:text-sm font-semibold text-neutral-700 hover:text-[#FF3B14] px-3 py-1.5 rounded-lg hover:bg-neutral-100 transition-colors"
        >
          Login
        </Link>
        <Link
          to="/register"
          className="text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-[#FF5E1E] to-[#FF2E00] px-3.5 py-1.5 rounded-xl hover:shadow-md transition-all active:scale-95"
        >
          Sign Up
        </Link>
      </div>
    );
  }

  const menuItems = [
    { label: 'Overview', path: '/account', icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: 'My Orders', path: '/account/orders', icon: <ShoppingBag className="w-4 h-4" /> },
    { label: 'Favorites', path: '/account/favorites', icon: <Heart className="w-4 h-4" /> },
    { label: 'Saved Addresses', path: '/account/addresses', icon: <MapPin className="w-4 h-4" /> },
    { label: 'Profile', path: '/account/profile', icon: <User className="w-4 h-4" /> },
    { label: 'Settings', path: '/account/settings', icon: <Settings className="w-4 h-4" /> },
  ];

  const handleLogout = () => {
    setIsOpen(false);
    logout();
    navigate('/');
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 p-1 sm:px-2.5 sm:py-1.5 rounded-xl border border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50 transition-all cursor-pointer"
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        <img
          src={user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'}
          alt={user.name}
          className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover border border-neutral-200 shrink-0"
        />
        <div className="hidden md:block text-left text-xs">
          <div className="font-bold text-neutral-900 truncate max-w-[100px] leading-tight">
            {user.name.split(' ')[0]}
          </div>
          <div className="text-[10px] text-neutral-400">Account</div>
        </div>
        <ChevronDown className={`w-3.5 h-3.5 text-neutral-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-xl border border-neutral-100 py-2 z-50 animate-fadeIn">
          {/* User Preview */}
          <div className="px-4 py-2 border-b border-neutral-100">
            <div className="font-bold text-sm text-neutral-900 truncate">{user.name}</div>
            <div className="text-[11px] text-neutral-400 truncate">{user.email || user.phone}</div>
          </div>

          {/* Links */}
          <div className="py-1">
            {menuItems.map(item => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-orange-50 hover:text-[#FF3B14] transition-colors"
              >
                <span className="text-neutral-400">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            ))}
          </div>

          {/* Logout */}
          <div className="pt-1 border-t border-neutral-100">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors text-left cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
