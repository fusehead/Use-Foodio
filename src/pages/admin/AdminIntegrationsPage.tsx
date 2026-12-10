import React, { useEffect, useState } from 'react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { getSecret, saveSecret, onSecretsChange, useCloudMapKeys } from '../../services/platformStore';
import {
  getBariKoiApiKey,
  saveBariKoiApiKeyCloud,
  isBariKoiConfigured,
  searchBariKoiLocations,
} from '../../services/barikoiService';
import {
  getSmsConfig,
  saveSmsConfig,
  getPaymentConfig,
  savePaymentConfig,
  SmsGatewayConfig,
  PaymentGatewayConfig,
} from '../../services/authStorage';
import {
  MapPin,
  MessageSquare,
  CreditCard,
  Image as ImageIcon,
  KeyRound,
  CheckCircle2,
  ExternalLink,
  Copy,
  Check,
  ShieldCheck,
  Zap,
  Globe,
  Radio,
  Save,
  Send,
  AlertTriangle,
} from 'lucide-react';

export const AdminIntegrationsPage: React.FC = () => {
  // BariKoi State
  const [bariKoiKey, setBariKoiKey] = useState(() => getBariKoiApiKey());
  const [bariKoiTestQuery, setBariKoiTestQuery] = useState('Gulshan, Dhaka');
  const [bariKoiTestResult, setBariKoiTestResult] = useState<string | null>(null);
  const [bariKoiTesting, setBariKoiTesting] = useState(false);

  // SMS State
  const [smsConfig, setSmsConfig] = useState<SmsGatewayConfig>(() => getSmsConfig());
  const [testPhoneNumber, setTestPhoneNumber] = useState('+880 17');
  const [smsTestSuccess, setSmsTestSuccess] = useState<string | null>(null);

  // Payment State
  const [paymentConfig, setPaymentConfig] = useState<PaymentGatewayConfig>(() => getPaymentConfig());

  // Cloudinary / Media
  const [cloudName, setCloudName] = useState(() => getSecret<any>('media')?.cloudName || '');
  const [uploadPreset, setUploadPreset] = useState(() => getSecret<any>('media')?.uploadPreset || '');

  // Everything here is stored in Firestore: when it arrives (after the admin sign-in) refresh the form.
  const cloudKeys = useCloudMapKeys();
  useEffect(() => { if (cloudKeys.barikoiApiKey) setBariKoiKey(cloudKeys.barikoiApiKey); }, [cloudKeys.barikoiApiKey]);
  useEffect(
    () =>
      onSecretsChange(() => {
        setSmsConfig(getSmsConfig());
        setPaymentConfig(getPaymentConfig());
        const m = getSecret<any>('media');
        if (m) { setCloudName(m.cloudName || ''); setUploadPreset(m.uploadPreset || ''); }
      }),
    []
  );
  const failed = (what: string, err: any) =>
    alert(`${what} could NOT be saved to the cloud (${err?.code || err?.message || err}). Make sure you are signed in as the Super Admin and the new firestore.rules are published.`);

  // UI status
  const [savedSection, setSavedSection] = useState<string | null>(null);
  const [copiedEnv, setCopiedEnv] = useState(false);

  const notifySaved = (name: string) => {
    setSavedSection(name);
    setTimeout(() => setSavedSection(null), 3000);
  };

  const handleSaveBariKoi = (e: React.FormEvent) => {
    e.preventDefault();
    saveBariKoiApiKeyCloud(bariKoiKey).then(() => notifySaved('BariKoi')).catch(err => failed('The BariKoi key', err));
  };

  const handleTestBariKoi = async () => {
    setBariKoiTesting(true);
    setBariKoiTestResult(null);
    try {
      const places = await searchBariKoiLocations(bariKoiTestQuery, 'Bangladesh');
      if (places.length > 0) {
        setBariKoiTestResult(`Found ${places.length} result(s): "${places[0].place_name}"`);
      } else {
        setBariKoiTestResult('No results returned from BariKoi query.');
      }
    } catch (err: any) {
      setBariKoiTestResult(`Test failed: ${err?.message || 'Check API key or network connection.'}`);
    } finally {
      setBariKoiTesting(false);
    }
  };

  const handleSaveSms = (e: React.FormEvent) => {
    e.preventDefault();
    saveSmsConfig(smsConfig).then(() => notifySaved('SMS OTP')).catch(err => failed('The SMS gateway settings', err));
  };

  const handleTestSms = () => {
    if (!testPhoneNumber || testPhoneNumber.length < 11) {
      alert('Please enter a valid Bangladesh phone number.');
      return;
    }
    setSmsTestSuccess('The SMS gateway settings are saved in the cloud. Real SMS sending is not connected yet: it needs an SMS worker on the VPS that reads these settings (like the push / mail workers). Until then no SMS is sent from here.');
  };

  const handleSavePayment = (e: React.FormEvent) => {
    e.preventDefault();
    savePaymentConfig(paymentConfig).then(() => notifySaved('Payment Gateway')).catch(err => failed('The payment gateway settings', err));
  };

  const handleSaveMedia = (e: React.FormEvent) => {
    e.preventDefault();
    saveSecret('media', { cloudName: cloudName.trim(), uploadPreset: uploadPreset.trim() }).then(() => notifySaved('Cloud Storage')).catch(err => failed('The cloud storage settings', err));
  };

  const envTemplate = `# ========================================================
# FOODIO NARSINGDI - PRODUCTION API KEYS ENVIRONMENT
# ========================================================

# 1. BARIKOI MAPS (https://barikoi.com)
VITE_BARIKOI_API_KEY=${bariKoiKey || 'bko_your_barikoi_key_here'}

# 2. SMS OTP GATEWAY (Greenweb / SSL Wireless / BulkSMSBD)
VITE_SMS_PROVIDER=${smsConfig.provider}
VITE_SMS_API_KEY=${smsConfig.apiKey || 'your_sms_gateway_token_here'}
VITE_SMS_SENDER_ID=${smsConfig.senderId || 'FOODIO'}

# 3. BKASH PAYMENT GATEWAY (https://developer.bka.sh)
VITE_BKASH_APP_KEY=${paymentConfig.bkash.appKey || 'your_bkash_app_key'}
VITE_BKASH_APP_SECRET=${paymentConfig.bkash.appSecret || 'your_bkash_app_secret'}
VITE_BKASH_USERNAME=${paymentConfig.bkash.username || 'your_bkash_merchant_username'}
VITE_BKASH_PASSWORD=${paymentConfig.bkash.password || 'your_bkash_merchant_password'}
VITE_BKASH_SANDBOX=${paymentConfig.bkash.isSandbox ? 'true' : 'false'}

# 4. CLOUD MEDIA STORAGE (Cloudinary / S3)
VITE_CLOUDINARY_CLOUD_NAME=${cloudName || 'your_cloud_name'}
VITE_CLOUDINARY_UPLOAD_PRESET=${uploadPreset || 'foodio_dishes'}
`;

  const copyEnvSnippet = () => {
    navigator.clipboard.writeText(envTemplate);
    setCopiedEnv(true);
    setTimeout(() => setCopiedEnv(false), 2500);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Save confirmation toast */}
        {savedSection && (
          <div className="fixed top-6 right-6 z-50 bg-emerald-500 text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 text-xs font-bold animate-in fade-in slide-in-from-top-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{savedSection} configuration saved successfully!</span>
          </div>
        )}

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                API & External Integrations Center
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-bold">
                Launch Ready
              </span>
            </div>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Connect BariKoi.com for Bangladesh maps, SMS OTP gateways for customer verification, and bKash merchant payments.
            </p>
          </div>

          <button
            type="button"
            onClick={copyEnvSnippet}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-neutral-800 text-xs font-bold transition-all cursor-pointer shadow-md"
          >
            {copiedEnv ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Copied .env Template!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-orange-400" />
                <span>Copy Keys for AI Integration</span>
              </>
            )}
          </button>
        </div>

        {/* Integration Instructions Alert */}
        <div className="p-4 bg-orange-500/10 border border-orange-500/20 rounded-2xl text-neutral-300 text-xs leading-relaxed space-y-1">
          <div className="font-bold text-[#FF3B14] flex items-center gap-1.5">
            <Zap className="w-4 h-4" />
            <span>How to Connect Your APIs:</span>
          </div>
          <p>
            You can enter your API keys directly into the forms below to activate them instantly, or click <strong>"Copy Keys for AI Integration"</strong> at the top, fill them in, and send them to me. I will connect them into your production codebase!
          </p>
        </div>

        {/* SECTION 1: BARIKOI MAPS PLATFORM */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 sm:p-7 space-y-5 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-800">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-orange-500/10 border border-orange-500/30 flex items-center justify-center text-[#FF3B14]">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-black text-white">1. BariKoi Maps & Location Platform</h2>
                  <span className="px-2 py-0.5 rounded-full bg-orange-500/20 text-[#FF3B14] text-[10px] font-black uppercase">
                    Requested Platform
                  </span>
                </div>
                <p className="text-xs text-neutral-400 mt-0.5">
                  Official Bangladesh Geocoding, Autocomplete, and Map Tile Engine (barikoi.com).
                </p>
              </div>
            </div>

            <a
              href="https://barikoi.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-[#FF3B14] hover:underline font-bold"
            >
              <span>Visit BariKoi.com</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <form onSubmit={handleSaveBariKoi} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                BariKoi API Key (Starts with <code className="text-orange-400">bko_</code>)
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={bariKoiKey}
                  onChange={e => setBariKoiKey(e.target.value)}
                  placeholder="e.g. bko_xxxxxxxxxxxxxxxxxxxxxxxx"
                  className="w-full pl-10 pr-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white font-mono placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
                />
              </div>
              <p className="text-[11px] text-neutral-500 mt-1">
                Obtain your developer key from <a href="https://barikoi.com/developer" target="_blank" rel="noreferrer" className="text-orange-400 underline">BariKoi Developer Portal</a>.
              </p>
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center gap-2">
                <span
                  className={`w-2 h-2 rounded-full ${
                    isBariKoiConfigured() ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                <span className="text-xs text-neutral-400">
                  Status: {isBariKoiConfigured() ? 'Active & Ready' : 'Using Local Bangladesh Directory Fallback'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleTestBariKoi}
                  disabled={bariKoiTesting}
                  className="px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white text-xs font-bold cursor-pointer"
                >
                  {bariKoiTesting ? 'Testing Query...' : 'Test Location Search'}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white text-xs font-bold cursor-pointer shadow-md"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save BariKoi Key</span>
                </button>
              </div>
            </div>

            {bariKoiTestResult && (
              <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 text-xs text-neutral-300">
                {bariKoiTestResult}
              </div>
            )}
          </form>
        </div>

        {/* SECTION 2: SMS OTP GATEWAY */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 sm:p-7 space-y-5 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-800">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-black text-white">2. Bangladesh SMS OTP Gateway</h2>
                <p className="text-xs text-neutral-400 mt-0.5">
                  Sends customer phone verification OTPs and instant live order status notifications.
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveSms} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                  SMS Gateway Provider
                </label>
                <select
                  value={smsConfig.provider}
                  onChange={e => setSmsConfig({ ...smsConfig, provider: e.target.value as any })}
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#FF3B14]"
                >
                  <option value="greenweb">Greenweb Bangladesh (api.smsnet24.com)</option>
                  <option value="sslwireless">SSL Wireless / SMS Plus</option>
                  <option value="bulksmsbd">BulkSMSBD (bulksmsbd.net)</option>
                  <option value="alphasms">Alpha SMS (sms.net.bd)</option>
                  <option value="custom">Custom HTTP POST Endpoint</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                  API Key / Token
                </label>
                <input
                  type="password"
                  value={smsConfig.apiKey}
                  onChange={e => setSmsConfig({ ...smsConfig, apiKey: e.target.value })}
                  placeholder="Paste SMS Gateway Token"
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                  Sender ID / Masking
                </label>
                <input
                  type="text"
                  value={smsConfig.senderId}
                  onChange={e => setSmsConfig({ ...smsConfig, senderId: e.target.value })}
                  placeholder="e.g. FOODIO or 8809612..."
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#FF3B14]"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <input
                  type="text"
                  value={testPhoneNumber}
                  onChange={e => setTestPhoneNumber(e.target.value)}
                  placeholder="+880 17xxxxxxxx"
                  className="px-3 py-1.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#FF3B14] w-48"
                />
                <button
                  type="button"
                  onClick={handleTestSms}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white text-xs font-bold cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Test SMS</span>
                </button>
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white text-xs font-bold cursor-pointer shadow-md self-end sm:self-auto"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save SMS Config</span>
              </button>
            </div>

            {smsTestSuccess && (
              <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 text-xs text-emerald-400">
                {smsTestSuccess}
              </div>
            )}
          </form>
        </div>

        {/* SECTION 3: PAYMENT GATEWAYS (BKASH, NAGAD, SSLCOMMERZ) */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 sm:p-7 space-y-5 shadow-xl">
          <div className="flex items-center gap-3 pb-4 border-b border-neutral-800">
            <div className="w-11 h-11 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-white">3. Bangladesh Payment Gateways</h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                bKash Merchant Tokenized Checkout, Nagad Direct, and SSLCommerz multi-card aggregation.
              </p>
            </div>
          </div>

          <form onSubmit={handleSavePayment} className="space-y-6">
            {/* bKash Container */}
            <div className="p-4 bg-neutral-950 rounded-2xl border border-neutral-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-rose-400 uppercase tracking-wider">
                  bKash Merchant Checkout API
                </span>
                <label className="flex items-center gap-2 cursor-pointer text-xs text-neutral-400">
                  <input
                    type="checkbox"
                    checked={paymentConfig.bkash.isSandbox}
                    onChange={e =>
                      setPaymentConfig({
                        ...paymentConfig,
                        bkash: { ...paymentConfig.bkash, isSandbox: e.target.checked },
                      })
                    }
                    className="accent-[#FF3B14]"
                  />
                  <span>Sandbox / Testing Mode</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-neutral-400 uppercase mb-1">
                    App Key
                  </label>
                  <input
                    type="text"
                    value={paymentConfig.bkash.appKey}
                    onChange={e =>
                      setPaymentConfig({
                        ...paymentConfig,
                        bkash: { ...paymentConfig.bkash, appKey: e.target.value },
                      })
                    }
                    placeholder="bKash App Key"
                    className="w-full px-3 py-2 bg-neutral-900 border border-neutral-800 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-neutral-400 uppercase mb-1">
                    App Secret
                  </label>
                  <input
                    type="password"
                    value={paymentConfig.bkash.appSecret}
                    onChange={e =>
                      setPaymentConfig({
                        ...paymentConfig,
                        bkash: { ...paymentConfig.bkash, appSecret: e.target.value },
                      })
                    }
                    placeholder="bKash App Secret"
                    className="w-full px-3 py-2 bg-neutral-900 border border-neutral-800 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-neutral-400 uppercase mb-1">
                    Merchant Username
                  </label>
                  <input
                    type="text"
                    value={paymentConfig.bkash.username}
                    onChange={e =>
                      setPaymentConfig({
                        ...paymentConfig,
                        bkash: { ...paymentConfig.bkash, username: e.target.value },
                      })
                    }
                    placeholder="bKash Username"
                    className="w-full px-3 py-2 bg-neutral-900 border border-neutral-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-neutral-400 uppercase mb-1">
                    Merchant Password
                  </label>
                  <input
                    type="password"
                    value={paymentConfig.bkash.password}
                    onChange={e =>
                      setPaymentConfig({
                        ...paymentConfig,
                        bkash: { ...paymentConfig.bkash, password: e.target.value },
                      })
                    }
                    placeholder="bKash Password"
                    className="w-full px-3 py-2 bg-neutral-900 border border-neutral-800 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white text-xs font-bold cursor-pointer shadow-md"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Payment Gateways</span>
              </button>
            </div>
          </form>
        </div>

        {/* SECTION 4: CLOUD MEDIA STORAGE */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 sm:p-7 space-y-5 shadow-xl">
          <div className="flex items-center gap-3 pb-4 border-b border-neutral-800">
            <div className="w-11 h-11 rounded-2xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-white">4. Cloud Food Media Storage</h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                Cloud storage for restaurant logos, dish pictures, and rider verification documents.
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveMedia} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                  Cloudinary Cloud Name
                </label>
                <input
                  type="text"
                  value={cloudName}
                  onChange={e => setCloudName(e.target.value)}
                  placeholder="e.g. foodio-bd"
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-[#FF3B14]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                  Upload Preset (Unsigned)
                </label>
                <input
                  type="text"
                  value={uploadPreset}
                  onChange={e => setUploadPreset(e.target.value)}
                  placeholder="e.g. foodio_menu_uploads"
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-[#FF3B14]"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white text-xs font-bold cursor-pointer shadow-md"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Media Storage</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </AdminLayout>
  );
};
