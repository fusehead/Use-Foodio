import React, { useEffect, useRef, useState } from 'react';
import { IS_APP } from '../../appMode';
import { AuthHero } from '../../components/app/AuthHero';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/common/Button';
import { FoodioLogo } from '../../components/common/FoodioLogo';
import { Phone, ArrowRight, ShieldCheck, User as UserIcon, MessageSquare } from 'lucide-react';
import { requestOtp, verifyOtp, completeSignup } from '../../services/otpAuth';
import { normalizePhone, isValidBdPhone } from '../../services/customerAuth';

type Step = 'phone' | 'code' | 'name';

/**
 * Log in or sign up with a mobile number (SMS code). Same screen for both:
 * a number that already has an account logs into it, a new number creates one (after asking his name).
 * One mobile number = one account.
 */
export const LoginPage: React.FC = () => {
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [ticket, setTicket] = useState('');
  const [wait, setWait] = useState(0); // seconds until a new code can be asked
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const codeRef = useRef<HTMLInputElement>(null);

  const { loginWithOtpToken, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo: string = (location.state as any)?.from || '/account';
  const fromCheckout = (location.state as any)?.reason === 'checkout';
  const local = normalizePhone(phone);

  // resend countdown
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(w => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const sendCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!isValidBdPhone(phone)) {
      setError('Enter a valid Bangladeshi mobile number, like 01712345678.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setWait(await requestOtp(local));
      setCode('');
      setStep('code');
      setTimeout(() => codeRef.current?.focus(), 50);
    } catch (err: any) {
      if (err?.retryAfter) setWait(err.retryAfter);
      setError(err?.message || 'Could not send the code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const checkCode = async (value: string) => {
    if (value.length !== 6 || loading) return;
    setLoading(true);
    setError(null);
    try {
      const r = await verifyOtp(local, value);
      if (r.kind === 'token') {
        await loginWithOtpToken(r.token);
        navigate(redirectTo, { replace: true });
      } else {
        setTicket(r.ticket);
        setStep('name');
      }
    } catch (err: any) {
      setError(err?.message || 'Could not check the code. Please try again.');
      setCode('');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      const ok = await loginWithGoogle();
      if (ok) navigate(redirectTo, { replace: true });
    } catch (err: any) {
      setError(err?.message || 'Google sign-in failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const finishSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const token = await completeSignup(ticket, name.trim());
      await loginWithOtpToken(token);
      navigate(redirectTo, { replace: true });
    } catch (err: any) {
      setError(err?.message || 'Could not create your account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const inputCls = 'w-full pl-10 pr-3.5 py-3 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14]';

  return (
    <div className={IS_APP ? 'min-h-screen bg-gradient-to-b from-[#FF7A00] to-[#FF3B14] flex flex-col' : 'min-h-screen bg-neutral-50/60 pt-24 pb-20 flex items-center justify-center p-4'}>
      {IS_APP && <AuthHero />}
      <div className={IS_APP ? 'w-full flex-1 bg-white rounded-t-[2rem] p-6 pb-32 space-y-6 shadow-[0_-8px_30px_rgba(0,0,0,0.12)]' : 'w-full max-w-md bg-white rounded-3xl p-6 sm:p-10 border border-neutral-200/90 shadow-xl space-y-6'}>
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <Link to="/" className={`inline-block mb-1 ${IS_APP ? 'hidden' : ''}`}>
            <FoodioLogo size="md" showTagline={false} />
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111418] tracking-tight">
            {step === 'phone' ? 'Welcome to Foodio 👋' : step === 'code' ? 'Enter the code' : 'Almost done'}
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500">
            {step === 'phone' && 'Log in or sign up with your mobile number. We will send you a code by SMS.'}
            {step === 'code' && (
              <>
                We sent a 6-digit code to <strong className="text-neutral-800">{local}</strong>.
              </>
            )}
            {step === 'name' && 'Your number is verified. What should we call you?'}
          </p>
        </div>

        {fromCheckout && step === 'phone' && (
          <div className="p-3.5 bg-orange-50 border border-orange-200 rounded-xl text-xs text-orange-800 font-semibold leading-relaxed">
            Please log in or sign up to place your order. Your cart is saved and will be waiting for you.
          </div>
        )}

        {error && <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-semibold">{error}</div>}

        {/* Step 1: number */}
        {step === 'phone' && (
          <form onSubmit={sendCode} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">Mobile number</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3.5" />
                <input
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  required
                  autoFocus
                  placeholder="01712345678"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
            <Button type="submit" variant="primary" size="lg" fullWidth loading={loading} icon={<ArrowRight className="w-4 h-4" />} iconPosition="right">
              Send code
            </Button>
          </form>
        )}

        {/* Step 2: code */}
        {step === 'code' && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">6-digit code</label>
              <div className="relative">
                <MessageSquare className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3.5" />
                <input
                  ref={codeRef}
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="••••••"
                  value={code}
                  onChange={e => {
                    const v = e.target.value.replace(/\D/g, '').slice(0, 6);
                    setCode(v);
                    if (v.length === 6) checkCode(v);
                  }}
                  className={`${inputCls} tracking-[0.5em] text-center font-bold text-lg`}
                />
              </div>
            </div>
            <Button type="button" variant="primary" size="lg" fullWidth loading={loading} disabled={code.length !== 6} onClick={() => checkCode(code)}>
              Verify and continue
            </Button>
            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => {
                  setStep('phone');
                  setError(null);
                  setCode('');
                }}
                className="font-bold text-neutral-600 hover:underline cursor-pointer"
              >
                Change number
              </button>
              {wait > 0 ? (
                <span className="text-neutral-400">Send again in {wait}s</span>
              ) : (
                <button type="button" onClick={() => sendCode()} disabled={loading} className="font-bold text-[#FF3B14] hover:underline cursor-pointer">
                  Send the code again
                </button>
              )}
            </div>
          </div>
        )}

        {/* Step 3: name (new number only) */}
        {step === 'name' && (
          <form onSubmit={finishSignup} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">Your name</label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  autoComplete="name"
                  required
                  autoFocus
                  maxLength={60}
                  placeholder="e.g. Rahim Uddin"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
            <Button type="submit" variant="primary" size="lg" fullWidth loading={loading} icon={<ArrowRight className="w-4 h-4" />} iconPosition="right">
              Create my account
            </Button>
          </form>
        )}

        {step === 'phone' && (
          <>
            <div className="relative my-1">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-neutral-200" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-3 text-neutral-400 font-semibold">Or</span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full py-2.5 px-4 border border-neutral-300 hover:border-neutral-400 bg-white hover:bg-neutral-50 rounded-xl text-xs font-bold text-neutral-700 flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>Continue with Google</span>
            </button>
            <p className="text-[11px] text-center text-neutral-400">With Google, you verify your mobile number once, before your first order.</p>
          </>
        )}

        <div className="flex items-center justify-center gap-1.5 pt-1 text-[11px] text-neutral-400">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>One mobile number, one account. No password to remember.</span>
        </div>
      </div>
    </div>
  );
};
