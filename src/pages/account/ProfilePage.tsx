import React, { useEffect, useRef, useState } from 'react';
import { PhoneVerifyModal } from '../../components/auth/PhoneVerifyModal';
import { Avatar, hasRealAvatar } from '../../components/common/Avatar';
import { fileToAvatarDataUrl } from '../../utils/avatarImage';
import { AccountLayout } from '../../components/account/AccountLayout';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { User, Mail, Phone, Calendar, Camera, CheckCircle2, Lock } from 'lucide-react';

export const ProfilePage: React.FC = () => {
  const { user, updateProfile } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [verifyOpen, setVerifyOpen] = useState(false);
  useEffect(() => setPhone(user?.phone || ''), [user?.phone]);
  const [email, setEmail] = useState(user?.email || '');
  const [dateOfBirth, setDateOfBirth] = useState(user?.dateOfBirth || '');
  const [gender, setGender] = useState(user?.gender || 'male');

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passData, setPassData] = useState({ current: '', newPass: '', confirm: '' });
  const [passSuccess, setPassSuccess] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoMsg, setPhotoMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const handlePhotoPicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow picking the same photo again
    if (!file) return;
    setPhotoBusy(true);
    setPhotoMsg(null);
    try {
      const dataUrl = await fileToAvatarDataUrl(file);
      updateProfile({ avatar: dataUrl });
      setPhotoMsg({ ok: true, text: 'Profile photo updated.' });
    } catch (err: any) {
      setPhotoMsg({ ok: false, text: err?.message || 'Could not update the photo.' });
    } finally {
      setPhotoBusy(false);
      setTimeout(() => setPhotoMsg(null), 4000);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name,
      phone,
      email,
      dateOfBirth,
      gender: gender as any,
    });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passData.newPass || passData.newPass !== passData.confirm) {
      alert('Passwords do not match.');
      return;
    }
    setPassSuccess(true);
    setTimeout(() => {
      setPassSuccess(false);
      setPasswordModalOpen(false);
      setPassData({ current: '', newPass: '', confirm: '' });
    }, 1500);
  };

  return (
    <AccountLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111418] tracking-tight">
            My Profile
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-neutral-500">
            Manage your personal information and account credentials.
          </p>
        </div>

        <form onSubmit={handleSave} className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/90 shadow-xs space-y-6">
          {/* Avatar Header */}
          <div className="flex items-center gap-5 pb-6 border-b border-neutral-100">
            <div className="relative group cursor-pointer" onClick={() => fileRef.current?.click()}>
              <Avatar user={user} className="w-20 h-20 rounded-3xl border-2 border-neutral-200 shadow-sm text-3xl" />
              <div className="absolute inset-0 bg-black/40 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                <Camera className="w-5 h-5" />
              </div>
              <span className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#FF3B14] text-white border-2 border-white shadow flex items-center justify-center">
                <Camera className="w-3.5 h-3.5" />
              </span>
            </div>

            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoPicked} />

            <div>
              <h3 className="font-bold text-base text-neutral-900">{user?.name}</h3>
              <p className="text-xs text-neutral-400">Bangladesh</p>
              <div className="mt-2 flex items-center gap-4">
                <button
                  type="button"
                  disabled={photoBusy}
                  onClick={() => fileRef.current?.click()}
                  className="text-xs font-semibold text-[#FF3B14] hover:underline disabled:opacity-60"
                >
                  {photoBusy ? 'Uploading…' : hasRealAvatar(user?.avatar) ? 'Change photo' : 'Add profile photo'}
                </button>
                {hasRealAvatar(user?.avatar) && (
                  <button
                    type="button"
                    onClick={() => updateProfile({ avatar: '' })}
                    className="text-xs font-semibold text-neutral-400 hover:text-rose-600"
                  >
                    Remove
                  </button>
                )}
              </div>
              {photoMsg && (
                <p className={`mt-1.5 text-xs font-semibold ${photoMsg.ok ? 'text-emerald-600' : 'text-rose-600'}`}>{photoMsg.text}</p>
              )}
            </div>
          </div>

          {/* Form Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Phone Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
                <input
                  type="tel"
                  readOnly
                  value={phone}
                  placeholder="Not added yet"
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-neutral-200 rounded-xl bg-neutral-50 text-neutral-600 cursor-not-allowed"
                />
              </div>
              {user?.phoneVerified ? (
                <p className="text-[11px] text-emerald-600 font-semibold mt-1">✓ Verified by SMS. This is your login number, so it can not be changed here.</p>
              ) : (
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] text-orange-700 font-semibold">Not verified yet: you need it to place orders.</span>
                  <button type="button" onClick={() => setVerifyOpen(true)} className="text-[11px] font-bold text-[#FF3B14] hover:underline cursor-pointer">
                    Verify now
                  </button>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Email Address (optional)
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
                <input
                  type="email"
                  placeholder="Optional"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Date of Birth
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={e => setDateOfBirth(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14]"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Gender
            </label>
            <div className="flex flex-wrap gap-4 text-xs font-medium text-neutral-700">
              {['male', 'female', 'other', 'prefer_not_to_say'].map(g => (
                <label key={g} className="flex items-center gap-2 cursor-pointer capitalize">
                  <input
                    type="radio"
                    name="gender"
                    checked={gender === g}
                    onChange={() => setGender(g as any)}
                    className="w-3.5 h-3.5 accent-[#FF3B14]"
                  />
                  <span>{g.replace(/_/g, ' ')}</span>
                </label>
              ))}
            </div>
          </div>

          {savedSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Profile details updated successfully!</span>
            </div>
          )}

          <div className="pt-4 border-t border-neutral-100 flex flex-col sm:flex-row items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setPasswordModalOpen(true)}
              className="text-xs font-semibold text-neutral-600 hover:text-neutral-900 flex items-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5 text-neutral-400" />
              <span>Change Password</span>
            </button>

            <Button type="submit" variant="primary" size="md">
              Save Changes
            </Button>
          </div>
        </form>
      </div>

      {/* Change Password Modal */}
      <Modal
        isOpen={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
        title="Change Password"
        subtitle="Ensure your account is protected with a secure password"
        maxWidth="sm"
      >
        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Current Password
            </label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={passData.current}
              onChange={e => setPassData({ ...passData, current: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              New Password
            </label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={passData.newPass}
              onChange={e => setPassData({ ...passData, newPass: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={passData.confirm}
              onChange={e => setPassData({ ...passData, confirm: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14]"
            />
          </div>

          {passSuccess && (
            <div className="text-xs text-emerald-600 font-semibold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> Password updated successfully!
            </div>
          )}

          <div className="pt-2 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPasswordModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Update Password
            </Button>
          </div>
        </form>
      </Modal>
      <PhoneVerifyModal open={verifyOpen} onClose={() => setVerifyOpen(false)} onVerified={() => setVerifyOpen(false)} initialPhone={phone} />
    </AccountLayout>
  );
};
