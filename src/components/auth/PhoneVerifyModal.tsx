import React, { useEffect, useRef, useState } from 'react';
import { X, Phone, MessageSquare, ShieldCheck } from 'lucide-react';
import { Button } from '../common/Button';
import { useAuth } from '../../context/AuthContext';
import { requestLinkOtp, confirmLinkOtp } from '../../services/otpAuth';
import { isValidBdPhone, normalizePhone } from '../../services/customerAuth';

interface Props {
  open: boolean;
  onClose: () => void;
  /** called once the number is verified and the account is ready to order */
  onVerified: () => void;
  initialPhone?: string;
}

/**
 * For an account that has no verified mobile number yet (Google sign-in): prove the number by SMS code.
 * The number is then locked to this account (one number = one account). Needed before the first order.
 */
export const PhoneVerifyModal: React.FC<Props> = ({ open, onClose, onVerified, initialPhone = '' }) => {
  const { refreshAfterPhoneVerified } = useAuth();
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phone, setPhone] = useState(initialPhone);
  const [code, setCode] = useState('');
  const [wait, setWait] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const local = normalizePhone(phone);

  useEffect(() => {
    if (open) {
      setStep('phone');
      setPhone(initialPhone);
      setCode('');
      setError(null);
    }
  }, [open, initialPhone]);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(w => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  if (!open) return null;

  const send = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!isValidBdPhone(phone)) {
      setError('Enter a valid Bangladeshi mobile number, like 01712345678.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setWait(await requestLinkOtp(local));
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

  const check = async (value: string) => {
    if (value.length !== 6 || loading) return;
    setLoading(true);
    setError(null);
    try {
      await confirmLinkOtp(local, value);
      await refreshAfterPhoneVerified();
      onVerified();
    } catch (err: any) {
      setError(err?.message || 'Could not check the code. Please try again.');
      setCode('');
    } finally {
      setLoading(false);
    }
  };

  const inputCls = 'w-full pl-10 pr-3.5 py-3 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14]';

  return (
    <div className="fixed inset-0 z-[80] bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => !loading && onClose()}>
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-6 space-y-4 shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#111418]">Verify your mobile number</h2>
            <p className="text-xs text-neutral-500 mt-0.5">We need it once, to place orders. Your restaurant and rider can reach you on it.</p>
          </div>
          <button type="button" onClick={onClose} className="text-neutral-400 hover:text-neutral-700 cursor-pointer" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-semibold">{error}</div>}

        {step === 'phone' ? (
          <form onSubmit={send} className="space-y-3">
            <div className="relative">
              <Phone className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3.5" />
              <input
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                autoFocus
                placeholder="01712345678"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                className={inputCls}
              />
            </div>
            <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
              Send code
            </Button>
          </form>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-neutral-500">
              We sent a 6-digit code to <strong className="text-neutral-800">{local}</strong>.
            </p>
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
                  if (v.length === 6) check(v);
                }}
                className={`${inputCls} tracking-[0.5em] text-center font-bold text-lg`}
              />
            </div>
            <Button type="button" variant="primary" size="lg" fullWidth loading={loading} disabled={code.length !== 6} onClick={() => check(code)}>
              Verify
            </Button>
            <div className="flex items-center justify-between text-xs">
              <button type="button" onClick={() => { setStep('phone'); setError(null); }} className="font-bold text-neutral-600 hover:underline cursor-pointer">
                Change number
              </button>
              {wait > 0 ? (
                <span className="text-neutral-400">Send again in {wait}s</span>
              ) : (
                <button type="button" onClick={() => send()} disabled={loading} className="font-bold text-[#FF3B14] hover:underline cursor-pointer">
                  Send the code again
                </button>
              )}
            </div>
          </div>
        )}

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-neutral-400">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>One mobile number, one account.</span>
        </div>
      </div>
    </div>
  );
};
