import React, { useState, useEffect } from 'react';
import { Link, useLocation as useRouteLocation } from 'react-router-dom';
import { FoodioLogo } from './common/FoodioLogo';
import { Button } from './common/Button';
import { useCart } from '../context/CartContext';
import { LocationSelector } from './restaurants/LocationSelector';
import { useAuth } from '../context/AuthContext';
import {
  Menu,
  X,
  Smartphone,
  ArrowRight,
  ShoppingBag,
  Search,
  MapPin,
  Tag,
  User as UserIcon,
  Heart,
  LogOut,
  ChevronDown,
} from 'lucide-react';

interface NavbarProps {
  onOpenDownload: () => void;
  onOpenPartner: () => void;
  onOpenRider: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenDownload,
  onOpenPartner,
  onOpenRider,
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const { itemCount, setIsCartOpen } = useCart();
  const { user, isLoggedIn, logout } = useAuth();
  const routeLocation = useRouteLocation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close dropdown on route change
  useEffect(() => {
    setUserDropdownOpen(false);
    setMobileMenuOpen(false);
  }, [routeLocation.pathname]);

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Restaurants', path: '/restaurants' },
    { name: 'Offers', path: '/offers' },
    { name: 'Partner With Us', onClick: onOpenPartner },
    { name: 'Become a Rider', onClick: onOpenRider },
  ];

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
        isScrolled
          ? 'bg-white/95 backdrop-blur-md shadow-sm border-b border-neutral-100 py-2.5'
          : 'bg-white/80 backdrop-blur-sm py-3.5 border-b border-neutral-100/60'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          {/* Brand Logo & Location Indicator */}
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="flex items-center gap-2 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B14] rounded-lg"
              aria-label="Foodio Home"
            >
              <FoodioLogo size={isScrolled ? 'sm' : 'md'} showTagline={!isScrolled} />
            </Link>

            {/* Delivery location: tap to choose any district */}
            <LocationSelector compact className="hidden md:block" />
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center space-x-1 xl:space-x-2" aria-label="Main Navigation">
            {navLinks.map(link => {
              if (link.onClick) {
                return (
                  <button
                    key={link.name}
                    onClick={link.onClick}
                    className="px-3 py-2 text-sm font-medium text-neutral-600 hover:text-[#FF3B14] transition-colors rounded-lg hover:bg-orange-50/50 cursor-pointer"
                  >
                    {link.name}
                  </button>
                );
              }
              const isActive = routeLocation.pathname === link.path;
              return (
                <Link
                  key={link.name}
                  to={link.path!}
                  className={`px-3 py-2 text-sm font-medium transition-colors rounded-lg ${
                    isActive
                      ? 'text-[#FF3B14] font-bold bg-orange-50/60'
                      : 'text-neutral-600 hover:text-[#FF3B14] hover:bg-orange-50/50'
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </nav>

          {/* Right Action Group: Search, Cart & Download App */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Quick Search Button */}
            <Link
              to="/search"
              className="p-2 rounded-xl text-neutral-600 hover:text-[#FF3B14] hover:bg-neutral-100 transition-colors"
              aria-label="Search food and restaurants"
            >
              <Search className="w-5 h-5" />
            </Link>

            {/* Cart Button with dynamic badge */}
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="relative p-2 rounded-xl text-neutral-800 hover:text-[#FF3B14] hover:bg-orange-50 transition-colors cursor-pointer"
              aria-label={`View cart with ${itemCount} items`}
            >
              <ShoppingBag className="w-5 h-5" />
              {itemCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#FF3B14] text-white text-[10px] font-extrabold flex items-center justify-center shadow-xs animate-scaleIn">
                  {itemCount}
                </span>
              )}
            </button>

            {/* Account / Login Trigger (Desktop) */}
            <div className="relative hidden md:block">
              {user ? (
                <div>
                  <button
                    type="button"
                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full border border-neutral-200 hover:border-orange-300 hover:bg-orange-50/40 transition-colors cursor-pointer text-xs font-semibold text-neutral-800"
                    aria-label="User Account Menu"
                    aria-expanded={userDropdownOpen}
                  >
                    <img
                      src={user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'}
                      alt=""
                      className="w-6 h-6 rounded-full object-cover border border-neutral-200"
                    />
                    <span className="max-w-[100px] truncate">{user.name.split(' ')[0]}</span>
                    <ChevronDown className={`w-3.5 h-3.5 text-neutral-400 transition-transform ${userDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {userDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-neutral-100 py-2 z-50 animate-fadeIn">
                      <div className="px-4 py-2 border-b border-neutral-100">
                        <p className="text-xs font-bold text-neutral-900 truncate">{user.name}</p>
                        <p className="text-[11px] text-neutral-400 truncate">{user.email || user.phone}</p>
                      </div>

                      <div className="py-1 text-xs font-medium text-neutral-700">
                        <Link
                          to="/account"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 hover:bg-orange-50 hover:text-[#FF3B14] transition-colors"
                        >
                          <UserIcon className="w-4 h-4 text-neutral-400" />
                          <span>Account Overview</span>
                        </Link>
                        <Link
                          to="/account/orders"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 hover:bg-orange-50 hover:text-[#FF3B14] transition-colors"
                        >
                          <ShoppingBag className="w-4 h-4 text-neutral-400" />
                          <span>My Orders</span>
                        </Link>
                        <Link
                          to="/account/favorites"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 hover:bg-orange-50 hover:text-[#FF3B14] transition-colors"
                        >
                          <Heart className="w-4 h-4 text-neutral-400" />
                          <span>Favorites</span>
                        </Link>
                        <Link
                          to="/account/addresses"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 hover:bg-orange-50 hover:text-[#FF3B14] transition-colors"
                        >
                          <MapPin className="w-4 h-4 text-neutral-400" />
                          <span>Saved Addresses</span>
                        </Link>
                      </div>

                      <div className="pt-1 border-t border-neutral-100">
                        <button
                          type="button"
                          onClick={() => {
                            setUserDropdownOpen(false);
                            logout();
                          }}
                          className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Log Out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  to="/login"
                  className="px-3.5 py-1.5 text-xs font-bold text-neutral-700 hover:text-[#FF3B14] border border-neutral-200 hover:border-[#FF3B14]/40 rounded-xl transition-colors inline-flex items-center gap-1.5"
                >
                  <UserIcon className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </Link>
              )}
            </div>

            {/* Download App CTA (desktop) */}
            <div className="hidden sm:block">
              <Button
                variant="primary"
                size="sm"
                icon={<Smartphone className="w-4 h-4" />}
                onClick={onOpenDownload}
              >
                Download App
              </Button>
            </div>

            {/* Mobile menu trigger */}
            <div className="flex items-center lg:hidden">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-xl text-neutral-700 hover:text-[#FF3B14] hover:bg-orange-50/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B14]"
                aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Dropdown */}
        {mobileMenuOpen && (
          <div className="lg:hidden mt-3 pt-3 border-t border-neutral-100 bg-white rounded-2xl p-4 shadow-xl border space-y-2 animate-fadeIn">
            {/* User Account Mobile Header */}
            {user ? (
              <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-100 flex items-center justify-between mb-1">
                <Link
                  to="/account"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5"
                >
                  <img
                    src={user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'}
                    alt=""
                    className="w-9 h-9 rounded-full object-cover border border-neutral-200"
                  />
                  <div>
                    <div className="text-xs font-bold text-neutral-900">{user.name}</div>
                    <div className="text-[11px] text-[#FF3B14] font-medium">View Account →</div>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    logout();
                  }}
                  className="p-1.5 text-neutral-400 hover:text-rose-600 rounded-lg"
                  title="Log Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="pb-2 border-b border-neutral-100">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-orange-50 text-[#FF3B14] text-xs font-bold"
                >
                  <UserIcon className="w-4 h-4" />
                  <span>Log In / Sign Up</span>
                </Link>
              </div>
            )}

            <div className="flex items-center justify-between py-1 text-xs text-neutral-500">
              <LocationSelector compact />
              <span className="text-[11px] font-semibold text-neutral-400">By MABC Tech</span>
            </div>

            {navLinks.map(link => {
              if (link.onClick) {
                return (
                  <button
                    key={link.name}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      link.onClick!();
                    }}
                    className="w-full text-left px-3 py-2.5 text-sm font-semibold text-neutral-700 hover:text-[#FF3B14] hover:bg-orange-50 rounded-xl transition-colors flex items-center justify-between cursor-pointer"
                  >
                    <span>{link.name}</span>
                    <ArrowRight className="w-4 h-4 text-neutral-400" />
                  </button>
                );
              }
              const isActive = routeLocation.pathname === link.path;
              return (
                <Link
                  key={link.name}
                  to={link.path!}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`w-full block px-3 py-2.5 text-sm font-semibold rounded-xl transition-colors ${
                    isActive
                      ? 'bg-orange-50 text-[#FF3B14] font-bold'
                      : 'text-neutral-700 hover:text-[#FF3B14] hover:bg-orange-50'
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}

            <div className="pt-2">
              <Button
                variant="primary"
                fullWidth
                size="md"
                icon={<Smartphone className="w-4 h-4" />}
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenDownload();
                }}
              >
                Download Foodio App
              </Button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
