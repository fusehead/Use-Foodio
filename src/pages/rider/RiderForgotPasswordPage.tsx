import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { FoodioLogo } from '../../components/common/FoodioLogo';
import { Bike, Phone, ArrowRight, ShieldCheck, CheckCircle2 } from 'lucide-react';

export const RiderForgotPasswordPage: React.FC = () => {
  const [identifier, setIdentifier] = useState('01812345678');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier) return;

    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
    }, 600);
  };

  return (
    <div className="min-h-screen bg-neutral-900 text-white pt-24 pb-20 flex items-center justify-center p-4 relative overflow-hidden">
      <div
        className="absolute top-1/4 -left-20 w-80 h-80 bg-[#FF3B14]/15 rounded-full blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      <div className="w-full max-w-md bg-neutral-950 rounded-3xl p-6 sm:p-10 border border-neutral-800 shadow-2xl space-y-6 relative z-10 text-center">
        {/* Brand Header */}
        <div className="space-y-2">
          <Link to="/" className="inline-block mb-1">
            <FoodioLogo size="md" showTagline={false} />
          </Link>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/10 text-orange-400 text-[11px] font-extrabold uppercase tracking-wide border border-orange-500/20">
            <Bike className="w-3.5 h-3.5" />
            <span>Account Recovery</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Reset Password
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400">
            Enter your registered rider mobile phone number to receive a temporary recovery code.
          </p>
        </div>

        {submitted ? (
          <div className="py-6 space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-white">Reset Code Sent!</h3>
            <p className="text-xs text-neutral-400 leading-relaxed">
              We dispatched an SMS code to <span className="text-white font-mono">{identifier}</span>. Use the test code <span className="font-bold text-orange-400">123456</span> to complete verification.
            </p>

            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={() => navigate('/rider/verify')}
              className="w-full justify-center shadow-lg shadow-[#FF3B14]/20"
            >
              <span>Proceed to Verify Code</span>
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-left">
            <div>
              <label className="block text-xs font-bold text-neutral-300 uppercase tracking-wider mb-1.5">
                Rider Phone Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-neutral-500 absolute left-3.5 top-3.5" />
                <input
                  type="tel"
                  required
                  value={identifier}
                  onChange={e => setIdentifier(e.target.value)}
                  placeholder="01812345678"
                  className="w-full pl-10 pr-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
                />
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={loading}
              className="w-full justify-center shadow-lg shadow-[#FF3B14]/20"
            >
              <span>Send SMS Recovery Code</span>
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </form>
        )}

        <div className="pt-4 border-t border-neutral-800 text-center">
          <Link
            to="/rider/login"
            className="text-xs text-neutral-400 hover:text-neutral-200 transition-colors"
          >
            Remembered your password? Back to Login
          </Link>
        </div>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-neutral-500">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          <span>Foodio Dispatch Support Hotline: +880 09617-00-88-77</span>
        </div>
      </div>
    </div>
  );
};
