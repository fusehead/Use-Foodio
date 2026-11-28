import React, { useState } from 'react';
import { IS_APP } from '../../appMode';
import { AuthHero } from '../../components/app/AuthHero';
import { Link, useNavigate } from 'react-router-dom';
import { usePartner } from '../../context/PartnerContext';
import { Button } from '../../components/common/Button';
import { FoodioLogo } from '../../components/common/FoodioLogo';
import { Store, User, Lock, ArrowRight, ShieldCheck, AlertCircle, Info } from 'lucide-react';

export const PartnerLoginPage: React.FC = () => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { partnerLogin } = usePartner();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password.trim()) {
      setError('Please provide your Restaurant ID / Phone and password.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await partnerLogin(identifier.trim(), password.trim());
      navigate('/partner/dashboard');
    } catch (err: any) {
      setError(err?.message || 'Invalid restaurant credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={IS_APP ? 'min-h-screen bg-gradient-to-b from-[#FF7A00] to-[#FF3B14] flex flex-col' : 'min-h-screen bg-neutral-50/60 pt-24 pb-20 flex items-center justify-center p-4'}>
      {IS_APP && <AuthHero label="Restaurant Partner" />}
      <div className={IS_APP ? 'w-full flex-1 bg-white rounded-t-[2rem] p-6 pb-32 space-y-6 shadow-[0_-8px_30px_rgba(0,0,0,0.12)]' : 'w-full max-w-md bg-white rounded-3xl p-6 sm:p-10 border border-neutral-200/90 shadow-xl space-y-6'}>
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <Link to="/" className={`inline-block mb-1 ${IS_APP ? 'hidden' : ''}`}>
            <FoodioLogo size="md" showTagline={false} />
          </Link>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-100 text-[#FF3B14] text-[11px] font-extrabold uppercase tracking-wide">
            <Store className="w-3.5 h-3.5" />
            <span>Merchant Partner Portal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111418] tracking-tight">
            Restaurant Partner Login
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500">
            Access your specific restaurant dashboard, live kitchen workflow, and menu.
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1.5">
              Restaurant Login ID, Email, or Phone
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={identifier}
                onChange={e => setIdentifier(e.target.value)}
                placeholder="e.g. REST-101 or 01711223344"
                className="w-full pl-10 pr-4 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-[#FF3B14] transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter restaurant password"
                className="w-full pl-10 pr-4 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-[#FF3B14] transition-colors"
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-neutral-600">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={e => setRememberMe(e.target.checked)}
                className="rounded text-[#FF3B14] focus:ring-[#FF3B14]"
              />
              <span>Remember me</span>
            </label>
            <span className="text-[11px] text-neutral-400">Bangladesh Branch</span>
          </div>

          <Button
            type="submit"
            variant="primary"
            fullWidth
            size="lg"
            disabled={loading}
            className="shadow-md"
          >
            {loading ? 'Authenticating...' : 'Login to Kitchen Portal'}
          </Button>
        </form>

        {/* Note on Restaurant Credentials */}
        <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200 text-[11px] text-neutral-500 flex items-start gap-2">
          <Info className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
          <span>
            Restaurant accounts and login credentials are provided and managed by Foodio Admin in the Admin Panel.
          </span>
        </div>

        <div className="text-center pt-2 text-xs text-neutral-500">
          Not yet registered as a restaurant partner?{' '}
          <Link
            to="/partner/apply"
            className="font-bold text-[#FF3B14] hover:underline"
          >
            Apply for Merchant Account
          </Link>
        </div>
      </div>
    </div>
  );
};
