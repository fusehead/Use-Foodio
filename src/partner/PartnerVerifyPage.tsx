import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { FoodioLogo } from '../../components/common/FoodioLogo';
import { ShieldCheck, ArrowRight, RotateCcw } from 'lucide-react';

export const PartnerVerifyPage: React.FC = () => {
  const navigate = useNavigate();
  const [otp, setOtp] = useState(['4', '8', '2', '', '', '']);
  const [timer, setTimer] = useState(30);
  const [canResend, setCanResend] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    let interval: any = null;
    if (timer > 0) {
      interval = setInterval(() => {
        setTimer(t => t - 1);
      }, 1000);
    } else {
      setCanResend(true);
    }
    return () => clearInterval(interval);
  }, [timer]);

  const handleChange = (index: number, value: string) => {
    if (value.length > 1) {
      value = value.slice(-1);
    }
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setVerifying(true);
    setTimeout(() => {
      setVerifying(false);
      navigate('/partner/dashboard');
    }, 700);
  };

  return (
    <div className="min-h-screen bg-neutral-50/60 pt-24 pb-20 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-10 border border-neutral-200/90 shadow-xl space-y-6 text-center">
        <Link to="/" className="inline-block mb-1">
          <FoodioLogo size="md" showTagline={false} />
        </Link>

        <div className="w-16 h-16 rounded-3xl bg-orange-50 text-[#FF3B14] flex items-center justify-center mx-auto">
          <ShieldCheck className="w-8 h-8" />
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111418] tracking-tight">
            Verify Your Phone
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 mt-1">
            We've sent a 6-digit merchant verification code to your registered mobile number.
          </p>
        </div>

        <form onSubmit={handleVerify} className="space-y-6">
          <div className="flex items-center justify-center gap-2 sm:gap-3">
            {otp.map((digit, i) => (
              <input
                key={i}
                ref={el => {
                  inputRefs.current[i] = el;
                }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={e => handleChange(i, e.target.value)}
                onKeyDown={e => handleKeyDown(i, e)}
                className="w-11 h-12 sm:w-12 sm:h-14 text-center font-extrabold text-lg sm:text-xl border-2 border-neutral-200 focus:border-[#FF3B14] rounded-2xl bg-neutral-50 focus:bg-white focus:outline-none transition-all"
              />
            ))}
          </div>

          <Button
            type="submit"
            variant="primary"
            fullWidth
            size="lg"
            disabled={verifying}
            icon={<ArrowRight className="w-4 h-4" />}
          >
            {verifying ? 'Verifying Code...' : 'Verify & Open Portal'}
          </Button>
        </form>

        <div className="pt-2 text-xs text-neutral-500 flex flex-col items-center gap-2">
          {canResend ? (
            <button
              type="button"
              onClick={() => {
                setTimer(30);
                setCanResend(false);
              }}
              className="font-bold text-[#FF3B14] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Resend Code</span>
            </button>
          ) : (
            <span>Resend code in {timer}s</span>
          )}
        </div>
      </div>
    </div>
  );
};
