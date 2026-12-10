import React, { useState } from 'react';
import { useAdmin } from '../../context/AdminContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import {
  Settings,
  Shield,
  DollarSign,
  Truck,
  ShoppingBag,
  Bell,
  CheckCircle2,
  AlertTriangle,
  Save,
  RotateCcw,
  Sliders,
  Users,
  MapPin,
  Globe,
  Key,
  ExternalLink,
  Smartphone,
  Send,
  Radio,
  CreditCard,
} from 'lucide-react';
import { onSecretsChange, useCloudMapKeys } from '../../services/platformStore';
import { LogoManager } from '../../components/admin/LogoManager';
import { AdminPlatformSettings } from '../../types/admin';
import {
  getGoogleMapsApiKey,
  saveGoogleMapsApiKeyCloud,
  isGoogleMapsConfigured,
  getGoogleMapsEmbedUrl,
  DEFAULT_MAP_LOCATION,
} from '../../services/mapsConfig';
import {
  getBarikoiApiKey,
  saveBarikoiApiKey,
  getSmsConfig,
  saveSmsConfig,
  SmsGatewayConfig,
} from '../../services/authStorage';

export const AdminSettingsPage: React.FC = () => {
  const { settings, updateSettings, currentAdmin } = useAdmin();

  const [form, setForm] = useState<AdminPlatformSettings>(settings);

  // Pick up published values when they arrive from the server
  // Commission / delivery / order / security rules also come from Firestore: refresh the form when they arrive.
  React.useEffect(() => {
    setForm(prev => ({ ...prev, orders: settings.orders, delivery: settings.delivery, commission: settings.commission, security: settings.security }));
  }, [settings.orders, settings.delivery, settings.commission, settings.security]);
  React.useEffect(() => {
    setForm(prev => ({ ...prev, general: { ...prev.general, ...settings.general } }));
  }, [settings.general.platformName, settings.general.supportPhone, settings.general.supportEmail, settings.general.supportAddress, settings.general.emergencyHotline, settings.general.maintenanceMode]);
  const [saveNotice, setSaveNotice] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [mapsApiKey, setMapsApiKey] = useState(getGoogleMapsApiKey());
  const [mapsNotice, setMapsNotice] = useState(false);

  const [barikoiApiKey, setBarikoiApiKey] = useState(getBarikoiApiKey());
  const [barikoiNotice, setBarikoiNotice] = useState(false);
  const [smsConfig, setSmsConfig] = useState<SmsGatewayConfig>(getSmsConfig());
  const [smsNotice, setSmsNotice] = useState(false);

  const cloudKeys = useCloudMapKeys();
  React.useEffect(() => { if (cloudKeys.googleMapsApiKey) setMapsApiKey(cloudKeys.googleMapsApiKey); }, [cloudKeys.googleMapsApiKey]);
  React.useEffect(() => { if (cloudKeys.barikoiApiKey) setBarikoiApiKey(cloudKeys.barikoiApiKey); }, [cloudKeys.barikoiApiKey]);
  React.useEffect(() => onSecretsChange(() => setSmsConfig(getSmsConfig())), []);
  const cloudFail = (what: string, err: any) =>
    alert(`${what} could NOT be saved to the cloud (${err?.code || err?.message || err}). Sign in as the Super Admin and publish the new firestore.rules.`);

  const handleSaveMapsKey = (e: React.FormEvent) => {
    e.preventDefault();
    saveGoogleMapsApiKeyCloud(mapsApiKey)
      .then(() => { setMapsNotice(true); setTimeout(() => setMapsNotice(false), 3000); })
      .catch(err => cloudFail('The Google Maps key', err));
  };

  const handleSaveBarikoiKey = (e: React.FormEvent) => {
    e.preventDefault();
    saveBarikoiApiKey(barikoiApiKey)
      .then(() => { setBarikoiNotice(true); setTimeout(() => setBarikoiNotice(false), 3000); })
      .catch(err => cloudFail('The Barikoi key', err));
  };

  const handleSaveSmsConfig = (e: React.FormEvent) => {
    e.preventDefault();
    saveSmsConfig(smsConfig)
      .then(() => { setSmsNotice(true); setTimeout(() => setSmsNotice(false), 3000); })
      .catch(err => cloudFail('The SMS gateway settings', err));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError('');
    updateSettings(form)
      .then(() => { setSaveNotice(true); setTimeout(() => setSaveNotice(false), 3500); })
      .catch((err: any) => setSaveError(`Not saved: ${err?.code || err?.message || err}. Sign in as the Super Admin and publish the new firestore.rules.`));
  };

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-5xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-black text-white">Platform Settings & Control</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-neutral-800 text-neutral-300 border border-neutral-700">
                System Governance
              </span>
            </div>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Global marketplace commission rates, courier fees, operational hours, security rules & administrative RBAC.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white text-xs font-bold transition-all shadow-md shadow-[#FF3B14]/20 cursor-pointer"
          >
            <Save className="w-4 h-4" /> Save Settings
          </button>
        </div>

        {saveNotice && (
          <div className="p-3 bg-emerald-500/15 border border-emerald-500/30 rounded-2xl text-xs font-bold text-emerald-400 flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4" />
            <span>Saved to the cloud. The website, app and every device now use these settings.</span>
          </div>
        )}
        {saveError && (
          <div className="p-3 bg-rose-500/15 border border-rose-500/30 rounded-2xl text-xs font-bold text-rose-400 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            <span>{saveError}</span>
          </div>
        )}

        <LogoManager />

        <form onSubmit={handleSave} className="space-y-6">
          {/* General & Support Configuration */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-neutral-800">
              <Sliders className="w-4 h-4 text-[#FF3B14]" />
              <h3 className="text-sm font-bold text-white">General Platform Identity & Support</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                  Platform Name
                </label>
                <input
                  type="text"
                  value={form.general.platformName}
                  onChange={e =>
                    setForm(prev => ({
                      ...prev,
                      general: { ...prev.general, platformName: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                  Customer Support Hotline
                </label>
                <input
                  type="text"
                  value={form.general.supportPhone}
                  onChange={e =>
                    setForm(prev => ({
                      ...prev,
                      general: { ...prev.general, supportPhone: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                  Operations Email
                </label>
                <input
                  type="email"
                  value={form.general.supportEmail}
                  onChange={e =>
                    setForm(prev => ({
                      ...prev,
                      general: { ...prev.general, supportEmail: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                  Address / Service Line (shown in website footer)
                </label>
                <input
                  type="text"
                  value={form.general.supportAddress}
                  onChange={e =>
                    setForm(prev => ({
                      ...prev,
                      general: { ...prev.general, supportAddress: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                  Emergency Dispatch Hotline
                </label>
                <input
                  type="text"
                  value={form.general.emergencyHotline}
                  onChange={e =>
                    setForm(prev => ({
                      ...prev,
                      general: { ...prev.general, emergencyHotline: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                />
              </div>
            </div>

            {/* Maintenance Mode Toggle */}
            <div className="pt-3 border-t border-neutral-800 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-white">System Maintenance Mode</p>
                <p className="text-[11px] text-neutral-400">
                  When enabled, customers see a maintenance page instead of the website. Admin, restaurant and rider portals keep working.
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setForm(prev => ({
                    ...prev,
                    general: { ...prev.general, maintenanceMode: !prev.general.maintenanceMode },
                  }))
                }
                className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-colors cursor-pointer ${
                  form.general.maintenanceMode
                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                    : 'bg-neutral-800 text-neutral-400'
                }`}
              >
                {form.general.maintenanceMode ? 'Active (Locked)' : 'Disabled (Live)'}
              </button>
            </div>
          </div>

          {/* Commission & Settlement Parameters */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-neutral-800">
              <DollarSign className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-bold text-white">Commission & Financial Settlement Rules</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                  Default Restaurant Commission (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={form.commission.defaultRestaurantCommission}
                  onChange={e =>
                    setForm(prev => ({
                      ...prev,
                      commission: { ...prev.commission, defaultRestaurantCommission: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                  Promotional Rate (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={form.commission.promotionalCommission}
                  onChange={e =>
                    setForm(prev => ({
                      ...prev,
                      commission: { ...prev.commission, promotionalCommission: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                  Settlement Cycle
                </label>
                <select
                  value={form.commission.settlementCycle}
                  onChange={e =>
                    setForm(prev => ({
                      ...prev,
                      commission: { ...prev.commission, settlementCycle: e.target.value as any },
                    }))
                  }
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                >
                  <option value="Sunday-Wednesday">Sunday – Wednesday (Standard Foodio Cycle)</option>
                  <option value="Weekly-Monday">Weekly on Monday</option>
                  <option value="Monthly">Monthly Banking Cycle</option>
                </select>
              </div>
            </div>
          </div>

          {/* Delivery & Fleet Rates */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-neutral-800">
              <Truck className="w-4 h-4 text-sky-400" />
              <h3 className="text-sm font-bold text-white">Delivery Pricing & Dispatch Mechanics</h3>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                  Customer Base Fee (৳)
                </label>
                <input
                  type="number"
                  min={10}
                  value={form.delivery.baseDeliveryFee}
                  onChange={e =>
                    setForm(prev => ({
                      ...prev,
                      delivery: { ...prev.delivery, baseDeliveryFee: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                  Per-km Surcharge (৳)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.delivery.perKmFee}
                  onChange={e =>
                    setForm(prev => ({
                      ...prev,
                      delivery: { ...prev.delivery, perKmFee: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                  Rider Base Payout (৳)
                </label>
                <input
                  type="number"
                  min={20}
                  value={form.delivery.riderBasePay}
                  onChange={e =>
                    setForm(prev => ({
                      ...prev,
                      delivery: { ...prev.delivery, riderBasePay: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                  Max Radius (km)
                </label>
                <input
                  type="number"
                  min={3}
                  max={30}
                  value={form.orders.maxDeliveryDistanceKm}
                  onChange={e =>
                    setForm(prev => ({
                      ...prev,
                      orders: { ...prev.orders, maxDeliveryDistanceKm: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                />
              </div>
            </div>
          </div>

          {/* Google Maps Platform & Location Geocoding API Configuration */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-neutral-800">
              <div className="flex items-center gap-2.5">
                <Globe className="w-5 h-5 text-sky-400" />
                <div>
                  <h3 className="text-sm font-bold text-white">Google Maps Platform & Location API</h3>
                  <p className="text-[11px] text-neutral-400">
                    Live GPS tracking, address geocoding, and map routing for Bangladesh city.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {isGoogleMapsConfigured() ? (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>API Connected</span>
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    <span>Awaiting API Key</span>
                  </span>
                )}
              </div>
            </div>

            {mapsNotice && (
              <div className="p-3 bg-emerald-500/15 border border-emerald-500/30 rounded-xl text-xs font-bold text-emerald-400 flex items-center gap-2 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4" />
                <span>Google Maps API Key saved successfully and active across all delivery routes!</span>
              </div>
            )}

            {/* API Key Input */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-neutral-200 mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-neutral-400" />
                    <span>Google Maps API Key (Client / Web)</span>
                  </span>
                  <a
                    href="https://console.cloud.google.com/google/maps-apis/credentials"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] text-sky-400 hover:text-sky-300 flex items-center gap-1"
                  >
                    <span>Get Key from Google Cloud</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="password"
                    placeholder="AIzaSy..."
                    value={mapsApiKey}
                    onChange={e => setMapsApiKey(e.target.value)}
                    className="flex-1 px-3.5 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-white font-mono text-xs placeholder-neutral-600 focus:outline-none focus:border-[#FF3B14]"
                  />
                  <button
                    type="button"
                    onClick={handleSaveMapsKey}
                    className="px-5 py-2.5 bg-sky-500 hover:bg-sky-600 text-white rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap"
                  >
                    Save API Key
                  </button>
                </div>
              </div>

              {/* Step by step Bangla & English Guidance */}
              <div className="bg-neutral-950 p-4 rounded-2xl border border-neutral-800/80 space-y-2 text-xs">
                <h4 className="font-bold text-neutral-200 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#FF3B14]" />
                  <span>How to connect Google Maps API (কোথায় ও কীভাবে কানেক্ট করবেন):</span>
                </h4>
                <ol className="list-decimal list-inside space-y-1.5 text-neutral-400 text-[11px] leading-relaxed">
                  <li>
                    <strong className="text-white">Option 1 (.env ফাইল):</strong> আপনার প্রোজেক্টের <code className="text-orange-400 font-mono">.env</code> ফাইলে যোগ করুন: <code className="text-emerald-400 font-mono">VITE_GOOGLE_MAPS_API_KEY="আপনার_Google_Maps_Key"</code>
                  </li>
                  <li>
                    <strong className="text-white">Option 2 (Admin Settings):</strong> উপরের ইনপুট বক্সে আপনার Google Cloud API Key পেস্ট করে <strong className="text-sky-400">"Save API Key"</strong> বাটনে ক্লিক করলেই সাথে সাথে সেভ হয়ে যাবে।
                  </li>
                  <li>
                    <strong className="text-white">Google Cloud Console Services to Enable:</strong> Maps JavaScript API, Places API (নতুন অটোকমপ্লিটের জন্য), এবং Geocoding API সক্রিয় করুন।
                  </li>
                  <li>
                    <strong className="text-white">Default Coordinates:</strong> নরসিংদী সদর কেন্দ্র (Lat: <span className="font-mono text-white">23.9193</span>, Lng: <span className="font-mono text-white">90.7176</span>)।
                  </li>
                </ol>
              </div>

              {/* Map Preview embed */}
              <div className="rounded-2xl overflow-hidden border border-neutral-800 bg-neutral-950">
                <div className="px-3.5 py-2 bg-neutral-900 border-b border-neutral-800 text-[11px] font-bold text-neutral-300 flex items-center justify-between">
                  <span>Live Map Preview (Bangladesh City Center)</span>
                  <span className="text-[10px] text-neutral-500 font-mono">23.9193° N, 90.7176° E</span>
                </div>
                <iframe
                  title="Bangladesh Map Preview"
                  src={getGoogleMapsEmbedUrl('Dhaka, Bangladesh')}
                  className="w-full h-48 border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          </div>

          {/* Barikoi.com Maps API Integration (Bangladesh Localized Spatial Data) */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-neutral-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center font-black">
                  ব
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white">Barikoi Maps Platform (barikoi.com)</h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      Recommended for Bangladesh
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-400">
                    High-precision Bangladesh spatial data, house/holding addresses, geocoding & route distance matrix.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {barikoiApiKey ? (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Barikoi Connected</span>
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    <span>Awaiting Barikoi API Key</span>
                  </span>
                )}
              </div>
            </div>

            {barikoiNotice && (
              <div className="p-3 bg-emerald-500/15 border border-emerald-500/30 rounded-xl text-xs font-bold text-emerald-400 flex items-center gap-2 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4" />
                <span>Barikoi API Key saved successfully and active for Bangladesh geocoding!</span>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-neutral-200 mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Barikoi API Key (Client / Access Token)</span>
                  </span>
                  <a
                    href="https://barikoi.com/developer"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                  >
                    <span>Get Key from Barikoi Developer Portal</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="password"
                    placeholder="bko_live_..."
                    value={barikoiApiKey}
                    onChange={e => setBarikoiApiKey(e.target.value)}
                    className="flex-1 px-3.5 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-white font-mono text-xs placeholder-neutral-600 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={handleSaveBarikoiKey}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shadow-md shadow-emerald-600/20"
                  >
                    Save Barikoi Key
                  </button>
                </div>
              </div>

              {/* Barikoi details & APIs enabled */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                <div className="p-3 bg-neutral-950 border border-neutral-800/80 rounded-2xl space-y-1">
                  <p className="text-[11px] font-bold text-white flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Autocomplete & Search</span>
                  </p>
                  <p className="text-[10px] text-neutral-400 leading-relaxed">
                    Searches addresses across Bangladesh in Bangla/English.
                  </p>
                </div>

                <div className="p-3 bg-neutral-950 border border-neutral-800/80 rounded-2xl space-y-1">
                  <p className="text-[11px] font-bold text-white flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Reverse Geocoding</span>
                  </p>
                  <p className="text-[10px] text-neutral-400 leading-relaxed">
                    Converts rider GPS coordinates into exact house numbers, road names, and district sub-zones.
                  </p>
                </div>

                <div className="p-3 bg-neutral-950 border border-neutral-800/80 rounded-2xl space-y-1">
                  <p className="text-[11px] font-bold text-white flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Distance Matrix</span>
                  </p>
                  <p className="text-[10px] text-neutral-400 leading-relaxed">
                    Calculates real motorcycle driving distance (km) and rider payout based on Bangladesh road layout.
                  </p>
                </div>
              </div>

              <div className="bg-neutral-950 p-4 rounded-2xl border border-neutral-800/80 text-xs text-neutral-400 space-y-1">
                <p className="font-bold text-white text-[11px]">
                  📌 Connecting Barikoi in Production:
                </p>
                <p className="text-[11px]">
                  You can set <code className="text-emerald-400 font-mono">VITE_BARIKOI_API_KEY="your_barikoi_token"</code> in your environment, or paste it in the box above. Both portals (Customer and Rider) will automatically prioritize Barikoi for Bangladeshi reverse-geocoding and autocomplete.
                </p>
              </div>
            </div>
          </div>

          {/* Bangladeshi SMS OTP Gateway Configuration */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-neutral-800">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-5 h-5 text-orange-400" />
                <div>
                  <h3 className="text-sm font-bold text-white">Bangladeshi SMS OTP & Alert Gateway</h3>
                  <p className="text-[11px] text-neutral-400">
                    Connect local SMS gateways (Greenweb, BulkSMS BD, SSL Wireless) for customer OTP login and order alerts.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {smsConfig.isActive && smsConfig.apiKey ? (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>SMS Active</span>
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-neutral-800 text-neutral-400 border border-neutral-700 flex items-center gap-1">
                    <span>Awaiting SMS Gateway Key</span>
                  </span>
                )}
              </div>
            </div>

            {smsNotice && (
              <div className="p-3 bg-emerald-500/15 border border-emerald-500/30 rounded-xl text-xs font-bold text-emerald-400 flex items-center gap-2 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4" />
                <span>SMS Gateway credentials successfully saved and activated!</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                  SMS Gateway Provider
                </label>
                <select
                  value={smsConfig.provider}
                  onChange={e =>
                    setSmsConfig(prev => ({ ...prev, provider: e.target.value as any }))
                  }
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                >
                  <option value="greenweb">Greenweb BD (api.smsnet24.com)</option>
                  <option value="bulksmsbd">BulkSMSBD.com (bangladeshbulksms.com)</option>
                  <option value="sslwireless">SSL Wireless SMS API</option>
                  <option value="alphasms">Alpha Net SMS (alphasms.biz)</option>
                  <option value="custom">Custom HTTP POST Gateway</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                  Sender ID / Approved Masking
                </label>
                <input
                  type="text"
                  placeholder="FOODIO / 8809612xxxxxx"
                  value={smsConfig.senderId}
                  onChange={e =>
                    setSmsConfig(prev => ({ ...prev, senderId: e.target.value }))
                  }
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white font-mono focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                  API Token / Secret Key
                </label>
                <input
                  type="password"
                  placeholder="Enter token from your SMS gateway dashboard..."
                  value={smsConfig.apiKey}
                  onChange={e =>
                    setSmsConfig(prev => ({ ...prev, apiKey: e.target.value }))
                  }
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white font-mono focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                  HTTP API Endpoint URL
                </label>
                <input
                  type="text"
                  placeholder="https://api.smsnet24.com/v1/sms/send"
                  value={smsConfig.endpointUrl}
                  onChange={e =>
                    setSmsConfig(prev => ({ ...prev, endpointUrl: e.target.value }))
                  }
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white font-mono focus:outline-none focus:border-[#FF3B14]"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between border-t border-neutral-800">
              <label className="flex items-center gap-2 cursor-pointer text-xs text-neutral-300 font-bold">
                <input
                  type="checkbox"
                  checked={smsConfig.isActive}
                  onChange={e =>
                    setSmsConfig(prev => ({ ...prev, isActive: e.target.checked }))
                  }
                  className="rounded border-neutral-700 text-[#FF3B14] focus:ring-0"
                />
                <span>Enable Real SMS Dispatch for OTPs and Order Updates</span>
              </label>

              <button
                type="button"
                onClick={handleSaveSmsConfig}
                className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md shadow-orange-600/20"
              >
                Save SMS Gateway
              </button>
            </div>
          </div>

          {/* Master API Checklist & Integration Status */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-amber-400" />
                <h3 className="text-sm font-bold text-white">Full Production APIs Integration Checklist</h3>
              </div>
              <span className="text-[10px] text-amber-400 bg-amber-400/10 border border-amber-400/20 px-2.5 py-0.5 rounded-full font-bold">
                API Readiness Guide
              </span>
            </div>

            <p className="text-xs text-neutral-400">
              Foodio is structured to plug into live third-party services in Bangladesh. Provide these credentials whenever ready, and they will connect immediately:
            </p>

            <div className="space-y-3 pt-1 text-xs">
              <div className="p-3.5 bg-neutral-950 rounded-2xl border border-neutral-800 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">1. Map API (Barikoi)</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-bold">
                      {barikoiApiKey ? 'Ready' : 'Pending Key'}
                    </span>
                  </div>
                  <p className="text-neutral-400 text-[11px]">
                    Provides Bangladesh road network, geocoding, distance calculation and customer address picker.
                  </p>
                  <p className="text-[10px] text-neutral-500 font-mono">
                    Environment: VITE_BARIKOI_API_KEY
                  </p>
                </div>
              </div>

              <div className="p-3.5 bg-neutral-950 rounded-2xl border border-neutral-800 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">2. SMS OTP Gateway (Greenweb / BulkSMS BD / SSL Wireless)</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-orange-500/15 text-orange-400 font-bold">
                      {smsConfig.apiKey ? 'Configured' : 'Pending Key'}
                    </span>
                  </div>
                  <p className="text-neutral-400 text-[11px]">
                    Sends 4-digit verification code to customer's Bangladeshi phone number (+880) upon checkout or login.
                  </p>
                  <p className="text-[10px] text-neutral-500 font-mono">
                    Endpoint: {smsConfig.endpointUrl || 'https://api.smsnet24.com/v1/sms/send'}
                  </p>
                </div>
              </div>

              <div className="p-3.5 bg-neutral-950 rounded-2xl border border-neutral-800 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">3. bKash Tokenized Checkout & Nagad Payment Gateway</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-pink-500/15 text-pink-400 font-bold">
                      bKash Ready
                    </span>
                  </div>
                  <p className="text-neutral-400 text-[11px]">
                    Accepts instant mobile financial service payments with automated transaction ID verification and instant settlement.
                  </p>
                  <p className="text-[10px] text-neutral-500 font-mono">
                    Required credentials: App Key, App Secret, Merchant Username, Merchant Password
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="submit"
              className="flex items-center gap-1.5 px-6 py-3 rounded-2xl bg-[#FF3B14] hover:bg-[#e03410] text-white text-xs font-bold transition-all shadow-lg shadow-[#FF3B14]/20 cursor-pointer"
            >
              <Save className="w-4 h-4" /> Save All Configurations
            </button>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
};
