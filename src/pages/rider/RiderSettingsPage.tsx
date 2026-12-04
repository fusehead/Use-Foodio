import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRider } from '../../context/RiderContext';
import { RiderLayout } from '../../components/rider/RiderLayout';
import { Button } from '../../components/common/Button';
import {
  Settings,
  Volume2,
  Navigation,
  Globe,
  ShieldAlert,
  LogOut,
  RefreshCw,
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

  const handleResetDemo = () => {
    localStorage.removeItem('foodio_rider_profile');
    localStorage.removeItem('foodio_rider_active_delivery');
    localStorage.removeItem('foodio_rider_deliveries');
    window.location.reload();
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

            <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200/80 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-emerald-600" />
                <span className="font-bold text-neutral-900">Foodio Dispatch Lead</span>
              </div>
              <span className="font-mono font-bold text-emerald-600">+880 1800-FOODIO</span>
            </div>
          </div>
        </div>

        {/* SAVE & RESET ACTIONS */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
          <Button
            variant="outline"
            size="md"
            onClick={handleResetDemo}
            className="w-full sm:w-auto bg-white border-neutral-200/80 text-neutral-500 hover:text-neutral-900"
          >
            <RefreshCw className="w-4 h-4 mr-1.5" />
            <span>Reset Demo State</span>
          </Button>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <Button
              variant="outline"
              size="md"
              onClick={handleLogout}
              className="bg-rose-500/10 border-rose-500/30 text-rose-600 hover:bg-rose-500/20"
            >
              <LogOut className="w-4 h-4 mr-1.5" />
              <span>Log Out</span>
            </Button>

            <Button
              variant="primary"
              size="md"
              onClick={handleSave}
              className="shadow-md shadow-[#FF3B14]/20"
            >
              <span>Save Preferences</span>
            </Button>
          </div>
        </div>
      </div>
    </RiderLayout>
  );
};
