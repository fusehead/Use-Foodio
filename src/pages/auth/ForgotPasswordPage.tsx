import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/common/Button';
import { FoodioLogo } from '../../components/common/FoodioLogo';
import { Mail, CheckCircle2, ArrowRight, KeyRound } from 'lucide-react';

export const ForgotPasswordPage: React.FC = () => {
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { sendPasswordReset } = useAuth();
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const email = await sendPasswordReset(identifier);
      setIdentifier(email);
      setSent(true);
    } catch (err: any) {
      setError(err?.message || 'Could not send reset email. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50/60 pt-24 pb-20 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-10 border border-neutral-200/90 shadow-xl space-y-6 text-center">
        {/* Brand Header */}
        <Link to="/" className="inline-block mb-1">
          <FoodioLogo size="md" showTagline={false} />
        </Link>

        <div className="w-16 h-16 rounded-3xl bg-orange-50 text-[#FF3B14] flex items-center justify-center mx-auto">
          <KeyRound className="w-8 h-8" />
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111418] tracking-tight">
            Forgot Your Password?
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 mt-1">
            Enter your registered email address or phone number and we'll email you a link to set a new password.
          </p>
        </div>

        {sent ? (
          <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-left space-y-3 animate-fadeIn">
            <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>Instructions Dispatched!</span>
            </div>
            <p className="text-xs text-emerald-700 leading-relaxed">
              We've sent a password reset link to <strong>{identifier}</strong>. Open it from your inbox (check Spam too), set a new password, then log in.
            </p>
            <div className="pt-2">
              <Link
                to="/login"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-colors"
              >
                <span>Back to Login</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-left">
            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-semibold">
                {error}
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Email Address or Phone Number
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  required
                  placeholder="you@domain.com or 01712345678"
                  value={identifier}
                  onChange={e => setIdentifier(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14]"
                />
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={loading}
              icon={<ArrowRight className="w-4 h-4" />}
              iconPosition="right"
            >
              Send Reset Link
            </Button>
          </form>
        )}

        <div className="text-center pt-2 text-xs text-neutral-500">
          Remember your password?{' '}
          <Link to="/login" className="font-bold text-[#FF3B14] hover:underline">
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
};
