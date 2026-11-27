import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { FoodioLogo } from '../../components/common/FoodioLogo';
import { Bike, ShieldCheck, CheckCircle2, ArrowRight, RefreshCw } from 'lucide-react';

export const RiderVerifyPage: React.FC = () => {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [resendTimer, setResendTimer] = useState(45);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  const handleChange = (index: number, value: string) => {
    if (value.length > 1) {
      value = value[value.length - 1];
    }
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleFillDemoCode = () => {
    const code = ['1', '2', '3', '4', '5', '6'];
    setOtp(code);
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    setTimeout(() => {
      setLoading(false);
      setSuccess(true);
      setTimeout(() => {
        navigate('/rider/dashboard');
      }, 1500);
    }, 800);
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
            <span>Rider Verification</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Verify Phone Number
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400">
            We sent a 6-digit confirmation code to your registered mobile number for Foodio Rider dispatch access.
          </p>
        </div>

        {/* Demo Fast Fill helper */}
        <div className="p-3 bg-neutral-900 border border-neutral-800 rounded-2xl flex items-center justify-between text-left">
          <div>
            <p className="text-[11px] font-bold text-neutral-300">Demo Verification Code</p>
            <p className="text-[10px] text-neutral-500">Click to autofill simulated OTP code</p>
          </div>
          <button
            type="button"
            onClick={handleFillDemoCode}
            className="px-2.5 py-1 text-xs font-bold bg-[#FF3B14]/20 hover:bg-[#FF3B14]/30 text-orange-400 rounded-lg transition-colors border border-[#FF3B14]/30 cursor-pointer"
          >
            Use 123456
          </button>
        </div>

        {success ? (
          <div className="py-6 space-y-3">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center animate-bounce">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-white">Verification Successful!</h3>
            <p className="text-xs text-neutral-400">
              Access granted to Foodio Rider Dashboard. Redirecting...
            </p>
          </div>
        ) : (
          <form onSubmit={handleVerify} className="space-y-6">
            {/* OTP Input Grid */}
            <div className="flex justify-center gap-2 sm:gap-3">
              {otp.map((digit, i) => (
                <input
                  key={i}
                  ref={el => {
                    inputRefs.current[i] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={1}
                  value={digit}
                  onChange={e => handleChange(i, e.target.value)}
                  onKeyDown={e => handleKeyDown(i, e)}
                  className="w-11 h-13 sm:w-12 sm:h-14 text-center text-xl font-bold bg-neutral-900 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14] focus:ring-2 focus:ring-[#FF3B14]/40 transition-all"
                />
              ))}
            </div>

            <div className="flex items-center justify-between text-xs text-neutral-400 px-1">
              <span>Didn't receive SMS?</span>
              {resendTimer > 0 ? (
                <span className="text-neutral-500">Resend in {resendTimer}s</span>
              ) : (
                <button
                  type="button"
                  onClick={() => setResendTimer(45)}
                  className="text-orange-400 hover:text-orange-300 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Resend Code</span>
                </button>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={loading}
              disabled={otp.some(d => !d)}
              className="w-full justify-center shadow-lg shadow-[#FF3B14]/20"
            >
              <span>Verify & Launch Rider Dashboard</span>
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </form>
        )}

        <div className="pt-4 border-t border-neutral-800 text-center">
          <Link
            to="/rider/login"
            className="text-xs text-neutral-400 hover:text-neutral-200 transition-colors"
          >
            Back to Rider Login
          </Link>
        </div>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-neutral-500">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          <span>Encrypted Dispatch Verification</span>
        </div>
      </div>
    </div>
  );
};
