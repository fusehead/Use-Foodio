import React, { useRef, useState } from 'react';
import { Camera, FileText, FileCheck, ShieldCheck, AlertCircle, Loader2, LogOut, CheckCircle2 } from 'lucide-react';
import { useRider } from '../../context/RiderContext';
import { FoodioLogo } from '../common/FoodioLogo';
import { RiderAvatar } from './RiderAvatar';
import { prepareAvatar, prepareDocumentPhoto } from '../../services/riderKyc';

interface PickerProps {
  label: string;
  hint: string;
  icon: React.ReactNode;
  value: string;
  onPick: (file: File) => void;
  busy?: boolean;
}

const DocPicker: React.FC<PickerProps> = ({ label, hint, icon, value, onPick, busy }) => {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="p-4 rounded-2xl border border-neutral-200 bg-white space-y-3">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-neutral-100 flex items-center justify-center text-neutral-600 shrink-0">{icon}</div>
        <div className="min-w-0">
          <div className="font-bold text-neutral-900 text-sm">{label}</div>
          <div className="text-[11px] text-neutral-500">{hint}</div>
        </div>
      </div>
      {value ? (
        <img loading="lazy" decoding="async" src={value} alt={label} className="w-full max-h-56 object-contain rounded-xl border border-neutral-200 bg-neutral-50" />
      ) : null}
      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={e => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) onPick(f);
        }}
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => ref.current?.click()}
        className={`w-full py-2.5 rounded-xl text-xs font-bold cursor-pointer transition-colors disabled:opacity-50 ${
          value ? 'bg-emerald-50 text-emerald-700 border border-emerald-300' : 'bg-[#111418] text-white hover:bg-neutral-800'
        }`}
      >
        {busy ? 'Processing...' : value ? '✓ Photo added — tap to change' : 'Take / choose photo'}
      </button>
    </div>
  );
};

/**
 * Shown on a rider's first login (and again if the admin rejected the documents).
 * The rider uploads their own profile photo, NID photo and driving-licence photo.
 */
export const RiderKycGate: React.FC = () => {
  const { profile, kyc, submitKyc, setOwnAvatar, riderLogout } = useRider();
  const rejected = kyc?.status === 'rejected';
  // Driving licence is only needed for riders with a motor vehicle (motorcycle / scooter). Cycle riders skip it.
  const needsLicense = profile.vehicleType === 'motorcycle' || profile.vehicleType === 'scooter';

  const [avatar, setAvatar] = useState<string>(profile.avatar || '');
  const [nid, setNid] = useState<string>('');
  const [nidBack, setNidBack] = useState<string>('');
  const [license, setLicense] = useState<string>('');
  const [licenseNo, setLicenseNo] = useState<string>(kyc?.drivingLicenseNumber || profile.drivingLicenseNumber || '');
  const [busyKey, setBusyKey] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>('');
  const avatarRef = useRef<HTMLInputElement>(null);

  const pick = async (key: 'avatar' | 'nid' | 'nidBack' | 'license', file: File) => {
    setError('');
    setBusyKey(key);
    try {
      if (key === 'avatar') setAvatar(await prepareAvatar(file));
      else if (key === 'nid') setNid(await prepareDocumentPhoto(file));
      else if (key === 'nidBack') setNidBack(await prepareDocumentPhoto(file));
      else setLicense(await prepareDocumentPhoto(file));
    } catch (e: any) {
      setError(e?.message || 'Could not use this photo.');
    } finally {
      setBusyKey('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!avatar) return setError('Please add your own profile photo.');
    if (!nid) return setError('Please upload a photo of the FRONT side of your NID card.');
    if (!nidBack) return setError('Please upload a photo of the BACK side of your NID card.');
    if (needsLicense && !license) return setError('Please upload a photo of your driving licence.');
    if (needsLicense && !licenseNo.trim()) return setError('Please type your driving licence number.');
    setSaving(true);
    try {
      if (avatar !== profile.avatar) await setOwnAvatar(avatar);
      // never spin for ever: on a dead or very slow connection say so after 45 seconds
      const sending = submitKyc({
        nidImage: nid,
        nidBackImage: nidBack,
        licenseImage: needsLicense ? license : '',
        drivingLicenseNumber: needsLicense ? licenseNo : '',
      });
      await Promise.race([
        sending,
        new Promise((_, reject) => setTimeout(() => reject(new Error('the server did not answer. Check the internet and try again.')), 45000)),
      ]);
    } catch (err: any) {
      setError(err?.message ? `Could not upload: ${err.message}` : 'Could not upload. Check your internet and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-100/70 flex justify-center p-4 sm:p-6">
      <div className="w-full max-w-lg space-y-5 py-4">
        <div className="flex items-center justify-between">
          <FoodioLogo size="sm" showTagline={false} />
          <button
            type="button"
            onClick={riderLogout}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-500 hover:text-neutral-900 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign out
          </button>
        </div>

        <div className="bg-white rounded-3xl border border-neutral-200/90 p-5 sm:p-6 space-y-2 shadow-xs">
          <div className="flex items-center gap-2 text-emerald-700 text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" /> Complete your rider profile
          </div>
          <h1 className="text-xl font-extrabold text-neutral-900">Welcome{profile.name ? `, ${profile.name.split(' ')[0]}` : ''}!</h1>
          <p className="text-xs text-neutral-500">
            Before you start, upload your own photo and clear photos of the front and back of your NID. Riders with a motorcycle or scooter also upload their driving licence. Our team will check them and mark your account as
            Verified.
          </p>
        </div>

        {rejected && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Your documents were rejected.</strong>
              <div className="mt-0.5">{kyc?.rejectionReason || 'Please upload clearer photos.'}</div>
              <div className="mt-0.5">Please upload them again below.</div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Profile photo */}
          <div className="p-4 rounded-2xl border border-neutral-200 bg-white flex items-center gap-4">
            <RiderAvatar src={avatar} name={profile.name} className="w-20 h-20 rounded-2xl" textClassName="text-2xl bg-neutral-200 text-neutral-600" />
            <div className="flex-1 min-w-0 space-y-2">
              <div>
                <div className="font-bold text-neutral-900 text-sm">Your profile photo</div>
                <div className="text-[11px] text-neutral-500">A clear photo of your face. Customers will see this when you deliver.</div>
              </div>
              <input
                ref={avatarRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={e => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) pick('avatar', f);
                }}
              />
              <button
                type="button"
                disabled={busyKey === 'avatar'}
                onClick={() => avatarRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#111418] text-white text-xs font-bold hover:bg-neutral-800 cursor-pointer disabled:opacity-50"
              >
                <Camera className="w-3.5 h-3.5" />
                {busyKey === 'avatar' ? 'Processing...' : avatar ? 'Change photo' : 'Add photo'}
              </button>
            </div>
          </div>

          <DocPicker
            label="NID Card — Front side"
            hint="Clear photo of the FRONT of your National ID card (the side with your photo)"
            icon={<FileText className="w-5 h-5" />}
            value={nid}
            busy={busyKey === 'nid'}
            onPick={f => pick('nid', f)}
          />

          <DocPicker
            label="NID Card — Back side"
            hint="Clear photo of the BACK of your National ID card"
            icon={<FileText className="w-5 h-5" />}
            value={nidBack}
            busy={busyKey === 'nidBack'}
            onPick={f => pick('nidBack', f)}
          />

          {needsLicense && (
            <>
              <DocPicker
                label="Driving License"
                hint="Clear photo of your driving licence (needed for motorcycle / scooter)"
                icon={<FileCheck className="w-5 h-5" />}
                value={license}
                busy={busyKey === 'license'}
                onPick={f => pick('license', f)}
              />

              <div className="p-4 rounded-2xl border border-neutral-200 bg-white space-y-1.5">
                <label className="block text-xs font-bold text-neutral-700">Driving licence number *</label>
                <input
                  type="text"
                  value={licenseNo}
                  onChange={e => setLicenseNo(e.target.value)}
                  placeholder="As written on your licence"
                  className="w-full px-3 py-2.5 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:border-[#FF3B14]"
                />
              </div>
            </>
          )}

          {error && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={saving || !!busyKey}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-orange-500 to-[#FF3B14] text-white font-extrabold text-sm shadow-lg shadow-[#FF3B14]/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            <span>{saving ? 'Uploading...' : 'Submit for verification'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
