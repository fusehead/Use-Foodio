import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useRider } from '../../context/RiderContext';
import { Button } from '../../components/common/Button';
import { FoodioLogo } from '../../components/common/FoodioLogo';
import { Bike, User, Lock, ArrowRight, ShieldCheck, AlertCircle, Info } from 'lucide-react';

export const RiderLoginPage: React.FC = () => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { riderLogin } = useRider();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password.trim()) {
      setError('Please enter your Rider ID or phone number and password.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await riderLogin(identifier.trim(), password.trim());
      navigate('/rider/dashboard');
    } catch (err: any) {
      setError(err?.message || 'Invalid rider credentials. Please check your Rider ID or contact Dispatch.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-900 text-white pt-24 pb-20 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background accents */}
      <div
        className="absolute top-1/4 -left-20 w-80 h-80 bg-[#FF3B14]/15 rounded-full blur-3xl pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute bottom-1/4 -right-20 w-80 h-80 bg-orange-600/10 rounded-full blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      <div className="w-full max-w-md bg-neutral-950 rounded-3xl p-6 sm:p-10 border border-neutral-800 shadow-2xl space-y-6 relative z-10">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <Link to="/" className="inline-block mb-1">
            <FoodioLogo size="md" variant="dark" showTagline={false} />
          </Link>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-black uppercase tracking-wider">
            <Bike className="w-3.5 h-3.5" />
            <span>Delivery Fleet Portal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Rider Partner Login
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400">
            Sign in to start receiving delivery dispatches in Bangladesh.
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-neutral-300 uppercase tracking-wider mb-1.5">
              Rider ID or Phone Number
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={identifier}
                onChange={e => setIdentifier(e.target.value)}
                placeholder="e.g. RIDER-101 or 01812345678"
                className="w-full pl-10 pr-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14] transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-300 uppercase tracking-wider mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter your rider password"
                className="w-full pl-10 pr-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14] transition-colors"
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-neutral-400 pt-1">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={e => setRememberMe(e.target.checked)}
                className="rounded accent-[#FF3B14]"
              />
              <span>Remember me</span>
            </label>
            <span className="text-[11px] text-neutral-500">Fleet Security Active</span>
          </div>

          <Button
            type="submit"
            variant="primary"
            fullWidth
            size="lg"
            disabled={loading}
            className="shadow-lg shadow-[#FF3B14]/25"
          >
            {loading ? 'Verifying Account...' : 'Sign In to Fleet'}
          </Button>
        </form>

        {/* Note on Rider Credentials */}
        <div className="p-3 bg-neutral-900 rounded-2xl border border-neutral-800 text-[11px] text-neutral-400 flex items-start gap-2">
          <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <span>
            Rider accounts and vehicle allocations are provisioned by the operations team upon verification of license and NID in Admin.
          </span>
        </div>

        <div className="text-center pt-2 text-xs text-neutral-400">
          Want to become a Foodio Rider?{' '}
          <Link
            to="/rider/apply"
            className="font-bold text-[#FF3B14] hover:underline"
          >
            Apply to Join Fleet
          </Link>
        </div>
      </div>
    </div>
  );
};
