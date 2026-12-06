import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePartner } from '../../context/PartnerContext';
import { Button } from '../../components/common/Button';
import { FoodioLogo } from '../../components/common/FoodioLogo';
import { MIN_PORTAL_PASSWORD } from '../../services/portalAuth';
import { Store, Lock, Eye, EyeOff, AlertCircle, KeyRound, LogOut } from 'lucide-react';

/**
 * Shown right after a restaurant signs in with the ONE-TIME password (the one sent in the welcome / reset e-mail, or given by Admin).
 * The restaurant cannot open the rest of the partner portal until it chooses its own password here.
 */
export const PartnerSetPasswordPage: React.FC = () => {
  const { setFirstPassword, partnerLogout, restaurant } = usePartner();
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [oneTime, setOneTime] = useState('');
  const [needOneTime, setNeedOneTime] = useState(false);
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < MIN_PORTAL_PASSWORD) {
      setError(`Password must be at least ${MIN_PORTAL_PASSWORD} characters.`);
      return;
    }
    if (newPassword !== confirm) {
      setError('The two passwords do not match.');
      return;
    }
    if (needOneTime && !oneTime) {
      setError('Enter the one-time password you were given.');
      return;
    }
    setLoading(true);
    try {
      await setFirstPassword(newPassword, needOneTime ? oneTime : undefined);
      navigate('/partner/dashboard', { replace: true });
    } catch (err: any) {
      if (err?.code === 'need-current') {
        // Firebase wants a fresh sign-in (the page was reloaded): ask for the one-time password once more.
        setNeedOneTime(true);
        setError('For your security, please type the one-time password you were given, then save again.');
      } else {
        setError(err?.message || 'Could not save the new password. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    partnerLogout();
    navigate('/partner/login', { replace: true });
  };

  const inputCls =
    'w-full pl-10 pr-10 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-[#FF3B14] transition-colors';

  return (
    <div className="min-h-screen bg-neutral-50/60 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-10 border border-neutral-200/90 shadow-xl space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-block mb-1">
            <FoodioLogo size="md" showTagline={false} />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-black uppercase tracking-wider">
            <Store className="w-3.5 h-3.5" />
            <span>First sign-in</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#111418] tracking-tight">Set your new password</h1>
          <p className="text-xs sm:text-sm text-neutral-500">
            {restaurant.name ? `Welcome, ${restaurant.name}! ` : 'Welcome! '}
            The password you just used was a <strong className="text-neutral-900">one-time password</strong>. Choose your own password to
            continue.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {needOneTime && (
            <div>
              <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1.5">One-time password</label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={show ? 'text' : 'password'}
                  value={oneTime}
                  onChange={e => setOneTime(e.target.value)}
                  autoComplete="current-password"
                  placeholder="The password from your e-mail"
                  className={inputCls}
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1.5">New password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={show ? 'text' : 'password'}
                required
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                autoComplete="new-password"
                placeholder={`At least ${MIN_PORTAL_PASSWORD} characters`}
                className={inputCls}
              />
              <button
                type="button"
                onClick={() => setShow(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
                aria-label={show ? 'Hide passwords' : 'Show passwords'}
              >
                {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1.5">Confirm new password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={show ? 'text' : 'password'}
                required
                value={confirm}
                onChange={e => setConfirm(e.target.value)}
                autoComplete="new-password"
                placeholder="Type it again"
                className={inputCls}
              />
            </div>
          </div>

          <Button type="submit" variant="primary" fullWidth size="lg" disabled={loading} className="shadow-md">
            {loading ? 'Saving...' : 'Save password & continue'}
          </Button>
        </form>

        <p className="text-[11px] text-neutral-400 text-center">
          Do not share your password with anyone. You can change it later from Settings → Change Password.
        </p>

        <button
          type="button"
          onClick={handleLogout}
          className="mx-auto flex items-center gap-1.5 text-xs text-neutral-400 hover:text-neutral-700 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );
};
