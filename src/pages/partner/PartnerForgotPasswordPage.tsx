import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { FoodioLogo } from '../../components/common/FoodioLogo';
import { Mail, CheckCircle2, ArrowRight, KeyRound } from 'lucide-react';

export const PartnerForgotPasswordPage: React.FC = () => {
  const [identifier, setIdentifier] = useState('partner@burgerhouse.foodio.local');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier) return;
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setSent(true);
    }, 600);
  };

  return (
    <div className="min-h-screen bg-neutral-50/60 pt-24 pb-20 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-10 border border-neutral-200/90 shadow-xl space-y-6 text-center">
        <Link to="/" className="inline-block mb-1">
          <FoodioLogo size="md" showTagline={false} />
        </Link>

        <div className="w-16 h-16 rounded-3xl bg-orange-50 text-[#FF3B14] flex items-center justify-center mx-auto">
          <KeyRound className="w-8 h-8" />
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111418] tracking-tight">
            Reset Partner Password
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 mt-1">
            Enter your registered partner email or phone to receive password reset instructions.
          </p>
        </div>

        {sent ? (
          <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-left space-y-3 animate-fadeIn">
            <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>Reset Instructions Sent!</span>
            </div>
            <p className="text-xs text-emerald-700 leading-relaxed">
              Check your email or phone for the reset instructions for <strong>{identifier}</strong>.
            </p>
            <div className="pt-2">
              <Link
                to="/partner/login"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-colors"
              >
                <span>Return to Partner Login</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-left">
            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1">
                Merchant Email or Phone
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-neutral-400 absolute left-3 top-3.5" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={e => setIdentifier(e.target.value)}
                  placeholder="partner@restaurant.com"
                  className="w-full pl-9 pr-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                />
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              fullWidth
              size="lg"
              disabled={loading}
              icon={<ArrowRight className="w-4 h-4" />}
            >
              {loading ? 'Sending Instructions...' : 'Send Reset Code'}
            </Button>
          </form>
        )}

        <div className="text-center pt-2 text-xs text-neutral-500">
          Remember your credentials?{' '}
          <Link
            to="/partner/login"
            className="font-bold text-[#FF3B14] hover:underline"
          >
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
};
