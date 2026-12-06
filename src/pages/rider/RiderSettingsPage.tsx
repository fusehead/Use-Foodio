import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRider } from '../../context/RiderContext';
import { RiderLayout } from '../../components/rider/RiderLayout';
import {
  Settings,
  Volume2,
  Navigation,
  Globe,
  ShieldAlert,
  LogOut,
  Mail,
  Bell,
  Smartphone,
  PhoneCall,
  CheckCircle2,
} from 'lucide-react';
import { isSoundOn, setSoundOn, playAlert } from '../../services/alertSound';

export const RiderSettingsPage: React.FC = () => {
  const { riderLogout } = useRider();
  const navigate = useNavigate();

  const [soundEnabled, setSoundEnabledState] = useState(() => isSoundOn('rider'));
  const setSoundEnabled = (on: boolean) => {
    setSoundEnabledState(on);
    setSoundOn('rider', on);
    if (on) playAlert('dispatch');
  };
  const [autoAccept, setAutoAccept] = useState(false);
  const [navApp, setNavApp] = useState<'in_app' | 'google_maps'>('in_app');
  const [language, setLanguage] = useState<'en' | 'bn'>('en');
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSave = () => {
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  const handleLogout = () => {
    if (riderLogout()) navigate('/rider/login');
  };

  return (
    <RiderLayout>
      <div className="space-y-6 max-w-3xl">
        {/* Header */}
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-neutral-900">Rider App Settings</h1>
          <p className="text-xs sm:text-sm text-neutral-500 mt-1">
            Configure order alert chimes, GPS routing preferences, and application behaviors.
          </p>
        </div>

        {savedSuccess && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-emerald-600 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>Preferences saved successfully.</span>
          </div>
        )}

        {/* SETTINGS SECTIONS */}
        <div className="bg-white border border-neutral-200/80 rounded-3xl divide-y divide-neutral-200 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
          {/* Sound & Notifications */}
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-orange-600">
              <Volume2 className="w-4 h-4" />
              <span>Audio & Dispatch Alerts</span>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-neutral-900">Order Chime & High Volume</p>
                <p className="text-xs text-neutral-500">
                  Plays audio chime when a new delivery request is dispatched to your device.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors cursor-pointer ${
                  soundEnabled ? 'bg-[#FF3B14]' : 'bg-neutral-200'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                    soundEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Navigation GPS */}
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600">
              <Navigation className="w-4 h-4" />
              <span>GPS & Navigation Mode</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label
                className={`p-4 rounded-2xl border cursor-pointer ${
                  navApp === 'in_app'
                    ? 'border-[#FF3B14] bg-[#FF3B14]/10 text-neutral-900'
                    : 'border-neutral-200/80 bg-neutral-50 text-neutral-500'
                }`}
              >
                <input
                  type="radio"
                  name="nav"
                  checked={navApp === 'in_app'}
                  onChange={() => setNavApp('in_app')}
                  className="hidden"
                />
                <p className="font-bold text-neutral-900 mb-0.5">Foodio In-App Map</p>
                <p className="text-[11px] text-neutral-500">
                  Optimized for Bangladesh alleys, shortcuts, and river crossings.
                </p>
              </label>

              <label
                className={`p-4 rounded-2xl border cursor-pointer ${
                  navApp === 'google_maps'
                    ? 'border-[#FF3B14] bg-[#FF3B14]/10 text-neutral-900'
                    : 'border-neutral-200/80 bg-neutral-50 text-neutral-500'
                }`}
              >
                <input
                  type="radio"
                  name="nav"
                  checked={navApp === 'google_maps'}
                  onChange={() => setNavApp('google_maps')}
                  className="hidden"
                />
                <p className="font-bold text-neutral-900 mb-0.5">External Google Maps</p>
                <p className="text-[11px] text-neutral-500">
                  Launches native Google Maps app upon accepting trip.
                </p>
              </label>
            </div>
          </div>

          {/* Language Preference */}
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600">
              <Globe className="w-4 h-4" />
              <span>Language / ভাষা</span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`p-3 rounded-2xl border font-bold transition-colors cursor-pointer ${
                  language === 'en'
                    ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600'
                    : 'border-neutral-200/80 bg-neutral-50 text-neutral-500'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage('bn')}
                className={`p-3 rounded-2xl border font-bold transition-colors cursor-pointer ${
                  language === 'bn'
                    ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600'
                    : 'border-neutral-200/80 bg-neutral-50 text-neutral-500'
                }`}
              >
                বাংলা (Bengali)
              </button>
            </div>
          </div>

          {/* Emergency Safety Hotline */}
          <div className="p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-600">
              <ShieldAlert className="w-4 h-4" />
              <span>Rider Safety & Emergency Contact</span>
            </div>

            <p className="text-xs text-neutral-500">
              In case of road accident, harassment, or vehicle emergency during delivery hours, contact Foodio Dispatch immediately:
            </p>

            <div className="space-y-2.5">
              <a
                href="tel:+88009617008877"
                className="p-3.5 bg-neutral-50 hover:bg-emerald-50/60 rounded-2xl border border-neutral-200/80 flex items-center justify-between gap-3 text-xs transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                    <PhoneCall className="w-4 h-4" />
                  </span>
                  <span className="font-bold text-neutral-900">Foodio Dispatch &amp; Emergency</span>
                </div>
                <span className="font-mono font-bold text-emerald-600 whitespace-nowrap">+880 09617-00-88-77</span>
              </a>

              <a
                href="mailto:support@usefoodio.com"
                className="p-3.5 bg-neutral-50 hover:bg-orange-50/60 rounded-2xl border border-neutral-200/80 flex items-center justify-between gap-3 text-xs transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-orange-500/10 text-[#FF3B14] flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </span>
                  <span className="font-bold text-neutral-900">Foodio Support</span>
                </div>
                <span className="font-mono font-bold text-[#FF3B14] break-all text-right">support@usefoodio.com</span>
              </a>
            </div>
          </div>
        </div>

        {/* ACTIONS */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={handleLogout}
            className="group flex items-center justify-center gap-2 min-h-[52px] rounded-2xl bg-white border border-rose-200 text-rose-600 text-sm font-bold shadow-sm transition-all hover:bg-rose-50 hover:border-rose-300 active:scale-[0.98] cursor-pointer"
          >
            <LogOut className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
            <span>Log Out</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="flex items-center justify-center gap-2 min-h-[52px] rounded-2xl bg-gradient-to-r from-[#FF5E1E] to-[#FF2E00] text-white text-sm font-bold shadow-lg shadow-[#FF3B14]/25 transition-all hover:brightness-105 hover:shadow-xl active:scale-[0.98] cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Save Preferences</span>
          </button>
        </div>
      </div>
    </RiderLayout>
  );
};
