import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import { FoodioLogo } from '../../components/common/FoodioLogo';
import { ShieldCheck, CheckCircle2, AlertCircle, ArrowRight, RefreshCw } from 'lucide-react';

export const AdminVerifyPage: React.FC = () => {
  const [otp, setOtp] = useState(['1', '2', '3', '4', '5', '6']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { verifyOtp, currentAdmin } = useAdmin();
  const navigate = useNavigate();

  const handleOtpChange = (index: number, val: string) => {
    if (val.length > 1) {
      val = val.slice(-1);
    }
    const newOtp = [...otp];
    newOtp[index] = val;
    setOtp(newOtp);

    // Auto-focus next input
    if (val && index < 5) {
      const nextInput = document.getElementById(`otp-input-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      const prevInput = document.getElementById(`otp-input-${index - 1}`);
      prevInput?.focus();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = otp.join('');
    if (code.length < 6) {
      setError('Please enter complete 6-digit verification code.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const ok = await verifyOtp(code);
      if (ok) {
        navigate('/admin/dashboard');
      } else {
        setError('Invalid verification code.');
      }
    } catch {
      setError('Verification failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = () => {
    setOtp(['1', '2', '3', '4', '5', '6']);
    alert('Demo verification code reset to 123456');
  };

  return (
    <div className="min-h-screen bg-neutral-950 flex flex-col justify-center items-center p-4 selection:bg-[#FF3B14] selection:text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-orange-500/10 via-neutral-950 to-neutral-950 pointer-events-none" />

      <div className="relative w-full max-w-md space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex justify-center mb-1">
            <FoodioLogo size="md" variant="dark" showTagline={false} />
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight mt-2">
            Verify Administrator
          </h1>
          <p className="text-xs text-neutral-400">
            A 6-digit security token has been dispatched to{' '}
            <strong className="text-white">{currentAdmin.email}</strong>.
          </p>
        </div>

        {/* Verification Card */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 sm:p-8 space-y-5 shadow-2xl">
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-rose-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="flex items-center justify-between gap-2">
              {otp.map((digit, i) => (
                <input
                  key={i}
                  id={`otp-input-${i}`}
                  type="text"
                  maxLength={1}
                  value={digit}
                  onChange={e => handleOtpChange(i, e.target.value)}
                  onKeyDown={e => handleKeyDown(i, e)}
                  className="w-11 h-13 sm:w-12 sm:h-14 bg-neutral-950 border border-neutral-800 focus:border-[#FF3B14] rounded-2xl text-center text-lg font-mono font-black text-white focus:outline-none transition-colors"
                />
              ))}
            </div>

            <div className="p-3 bg-neutral-950 rounded-2xl border border-neutral-800 text-xs text-neutral-400 flex items-center justify-between">
              <span>Demo Security Code:</span>
              <span className="font-mono font-bold text-orange-400">123456</span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-gradient-to-r from-orange-500 to-[#FF3B14] hover:from-orange-600 hover:to-red-600 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-[#FF3B14]/20 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
            >
              <span>{loading ? 'Verifying...' : 'Verify & Launch Dashboard'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="flex items-center justify-center pt-2">
            <button
              type="button"
              onClick={handleResend}
              className="text-xs text-neutral-400 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Resend Code</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
