import React, { useState } from 'react';
import { AccountLayout } from '../../components/account/AccountLayout';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/common/Button';
import { Bell, Globe, Shield, Lock, CheckCircle2 } from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { user, updateProfile, logout } = useAuth();

  const [orderUpdates, setOrderUpdates] = useState(user?.preferences.orderUpdates ?? true);
  const [offersPromotions, setOffersPromotions] = useState(user?.preferences.offersPromotions ?? true);
  const [recommendations, setRecommendations] = useState(user?.preferences.restaurantRecommendations ?? true);
  const [riderUpdates, setRiderUpdates] = useState(user?.preferences.riderUpdates ?? true);
  const [language, setLanguage] = useState<'English' | 'Bangla'>(user?.preferences.language || 'English');
  const [currency, setCurrency] = useState<'BDT (৳)'>(user?.preferences.currency || 'BDT (৳)');

  const [savedToast, setSavedToast] = useState(false);

  const handleSavePreferences = () => {
    updateProfile({
      preferences: {
        orderUpdates,
        offersPromotions,
        restaurantRecommendations: recommendations,
        riderUpdates,
        language,
        currency,
      },
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  return (
    <AccountLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111418] tracking-tight">
            Account Settings
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-neutral-500">
            Control notification alerts, regional preferences, and security options.
          </p>
        </div>

        {/* 1. Notifications Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/90 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-neutral-100 font-bold text-sm text-neutral-900">
            <Bell className="w-4 h-4 text-[#FF3B14]" />
            <span>Notification Preferences</span>
          </div>

          <div className="space-y-4 text-xs">
            <label className="flex items-center justify-between p-3 rounded-xl hover:bg-neutral-50 transition-colors cursor-pointer">
              <div>
                <span className="font-bold text-neutral-900 block">Order Status Updates</span>
                <span className="text-neutral-500 block mt-0.5">
                  Real-time alerts when your meal is accepted, preparing, or picked up.
                </span>
              </div>
              <input
                type="checkbox"
                checked={orderUpdates}
                onChange={e => setOrderUpdates(e.target.checked)}
                className="w-4 h-4 text-[#FF3B14] rounded border-neutral-300 accent-[#FF3B14]"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl hover:bg-neutral-50 transition-colors cursor-pointer">
              <div>
                <span className="font-bold text-neutral-900 block">Rider Arrival Alerts</span>
                <span className="text-neutral-500 block mt-0.5">
                  SMS & push notifications when rider is nearby your gate.
                </span>
              </div>
              <input
                type="checkbox"
                checked={riderUpdates}
                onChange={e => setRiderUpdates(e.target.checked)}
                className="w-4 h-4 text-[#FF3B14] rounded border-neutral-300 accent-[#FF3B14]"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl hover:bg-neutral-50 transition-colors cursor-pointer">
              <div>
                <span className="font-bold text-neutral-900 block">Offers & Vouchers</span>
                <span className="text-neutral-500 block mt-0.5">
                  Exclusive promo codes, weekend discounts, and free delivery vouchers in Bangladesh.
                </span>
              </div>
              <input
                type="checkbox"
                checked={offersPromotions}
                onChange={e => setOffersPromotions(e.target.checked)}
                className="w-4 h-4 text-[#FF3B14] rounded border-neutral-300 accent-[#FF3B14]"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl hover:bg-neutral-50 transition-colors cursor-pointer">
              <div>
                <span className="font-bold text-neutral-900 block">Restaurant Recommendations</span>
                <span className="text-neutral-500 block mt-0.5">
                  Tailored suggestions based on your craving history.
                </span>
              </div>
              <input
                type="checkbox"
                checked={recommendations}
                onChange={e => setRecommendations(e.target.checked)}
                className="w-4 h-4 text-[#FF3B14] rounded border-neutral-300 accent-[#FF3B14]"
              />
            </label>
          </div>
        </div>

        {/* 2. Preferences Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/90 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-neutral-100 font-bold text-sm text-neutral-900">
            <Globe className="w-4 h-4 text-[#FF3B14]" />
            <span>Regional Preferences</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Display Language
              </label>
              <select
                value={language}
                onChange={e => setLanguage(e.target.value as any)}
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#FF3B14]"
              >
                <option value="English">English</option>
                <option value="Bangla">বাংলা (Bangla)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Currency
              </label>
              <select
                value={currency}
                onChange={e => setCurrency(e.target.value as any)}
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#FF3B14]"
              >
                <option value="BDT (৳)">BDT (৳) — Bangladeshi Taka</option>
              </select>
            </div>
          </div>
        </div>

        {/* 3. Security & Sessions */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/90 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-neutral-100 font-bold text-sm text-neutral-900">
            <Lock className="w-4 h-4 text-[#FF3B14]" />
            <span>Security & Sessions</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-neutral-600">
            <div>
              <span className="font-bold text-neutral-900 block">Logout from all devices</span>
              <span className="text-neutral-500">Sign out of your active Foodio web and app sessions.</span>
            </div>
            <button
              type="button"
              onClick={logout}
              className="px-4 py-2 bg-neutral-100 hover:bg-rose-50 text-neutral-700 hover:text-rose-600 font-bold rounded-xl transition-colors cursor-pointer self-start sm:self-auto"
            >
              Sign Out All
            </button>
          </div>
        </div>

        {savedToast && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Preferences saved successfully!</span>
          </div>
        )}

        <div className="flex justify-end">
          <Button variant="primary" size="md" onClick={handleSavePreferences}>
            Save Preferences
          </Button>
        </div>
      </div>
    </AccountLayout>
  );
};
