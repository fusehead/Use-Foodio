import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const TITLES: Array<[RegExp, string]> = [
  [/^\/restaurants\/?$/, 'Restaurants'],
  [/^\/categories\//, 'Category'],
  [/^\/search/, 'Search'],
  [/^\/offers/, 'Offers'],
  [/^\/checkout/, 'Checkout'],
  [/^\/login/, 'Sign in'],
  [/^\/register/, 'Create account'],
  [/^\/forgot-password/, 'Reset password'],
  [/^\/account\/profile/, 'My profile'],
  [/^\/account\/orders\/.+\/track|^\/orders\/.+\/track/, 'Track order'],
  [/^\/account\/orders\/.+|^\/orders\/.+/, 'Order details'],
  [/^\/account\/orders/, 'My orders'],
  [/^\/account\/addresses/, 'Addresses'],
  [/^\/account\/favorites/, 'Favorites'],
  [/^\/account\/settings/, 'Settings'],
  [/^\/account\/notifications/, 'Notifications'],
  [/^\/account/, 'Account'],
  [/^\/privacy/, 'Privacy policy'],
  [/^\/terms/, 'Terms'],
  [/^\/cookies/, 'Cookie policy'],
];

/** Compact app-style header with a back button (customer app only; the home screen has its own). */
export const AppTopBar: React.FC = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  // Explore, Offers and Search have their own app-style header
  if (/^\/(restaurants|offers|search)\/?$/.test(pathname)) return null;
  if (pathname === '/' || pathname === '/account' || pathname === '/account/' || pathname === '/login' || pathname === '/register') return null;

  // Restaurant page: the photo goes edge to edge, so only a floating back button
  const isRestaurantDetail = /^\/restaurants\/[^/]+/.test(pathname);
  const back = () => (window.history.length > 1 ? navigate(-1) : navigate('/'));

  if (isRestaurantDetail) {
    return (
      <button
        type="button"
        onClick={back}
        aria-label="Back"
        className="fixed left-3 z-40 w-10 h-10 rounded-full bg-white/95 shadow-lg flex items-center justify-center text-neutral-900"
        style={{ top: 'calc(var(--sat) + 12px)' }}
      >
        <ArrowLeft className="w-5 h-5" />
      </button>
    );
  }

  const title = TITLES.find(([re]) => re.test(pathname))?.[1] ?? 'Foodio';
  return (
    <header
      className="fixed top-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-b border-neutral-200/70"
      style={{ paddingTop: 'var(--sat)' }}
    >
      <div className="h-14 px-3 flex items-center gap-2">
        <button
          type="button"
          onClick={back}
          aria-label="Back"
          className="w-10 h-10 rounded-full flex items-center justify-center text-neutral-900 active:bg-neutral-100"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-base font-extrabold text-neutral-900 tracking-tight">{title}</h1>
      </div>
    </header>
  );
};
