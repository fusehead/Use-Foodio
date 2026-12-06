import React, { useRef, useState } from 'react';
import { useRider } from '../../context/RiderContext';
import { RiderLayout } from '../../components/rider/RiderLayout';
import { Button } from '../../components/common/Button';
import { RiderAvatar } from '../../components/rider/RiderAvatar';
import { prepareAvatar } from '../../services/riderKyc';
import {
  User,
  Phone,
  Mail,
  MapPin,
  Bike,
  ShieldCheck,
  FileCheck,
  Star,
  CheckCircle2,
  Calendar,
  AlertCircle,
  Edit2,
  X,
  Camera,
  Clock,
  Lock,
  Eye,
  EyeOff,
} from 'lucide-react';
import { MIN_PORTAL_PASSWORD } from '../../services/portalAuth';

export const RiderProfilePage: React.FC = () => {
  const { profile, updateProfile, kyc, setOwnAvatar, changePassword } = useRider();

  const fileRef = useRef<HTMLInputElement>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState('');

  const handlePhoto = async (file: File) => {
    setPhotoError('');
    setPhotoBusy(true);
    try {
      await setOwnAvatar(await prepareAvatar(file));
    } catch (e: any) {
      setPhotoError(e?.message || 'Could not update your photo.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const isVerified = kyc?.status === 'verified';
  const docBadge = (() => {
    if (kyc?.status === 'verified')
      return { label: 'Verified', cls: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30', icon: 'text-emerald-600' };
    if (kyc?.status === 'rejected')
      return { label: 'Rejected', cls: 'bg-rose-500/10 text-rose-600 border-rose-500/30', icon: 'text-rose-600' };
    if (kyc?.status === 'submitted')
      return { label: 'Under review', cls: 'bg-amber-500/10 text-amber-600 border-amber-500/30', icon: 'text-amber-600' };
    return { label: 'Not uploaded', cls: 'bg-neutral-100 text-neutral-500 border-neutral-300', icon: 'text-neutral-500' };
  })();

  // Change password
  const [pwOpen, setPwOpen] = useState(false);
  const [pwCurrent, setPwCurrent] = useState('');
  const [pwNew, setPwNew] = useState('');
  const [pwConfirm, setPwConfirm] = useState('');
  const [pwShow, setPwShow] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwDone, setPwDone] = useState(false);

  const closePw = () => {
    setPwOpen(false);
    setPwCurrent('');
    setPwNew('');
    setPwConfirm('');
    setPwShow(false);
    setPwError('');
    setPwDone(false);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    if (pwNew.length < MIN_PORTAL_PASSWORD) {
      setPwError(`New password must be at least ${MIN_PORTAL_PASSWORD} characters.`);
      return;
    }
    if (pwNew !== pwConfirm) {
      setPwError('The two new passwords do not match.');
      return;
    }
    if (pwNew === pwCurrent) {
      setPwError('The new password must be different from the current one.');
      return;
    }
    setPwBusy(true);
    try {
      await changePassword(pwCurrent, pwNew);
      setPwDone(true);
      setTimeout(closePw, 1800);
    } catch (err: any) {
      // A wrong current password comes back as "Incorrect ID or password." - say it in the right words here.
      const msg = String(err?.message || '');
      setPwError(msg.startsWith('Incorrect ID') ? 'Your current password is not correct.' : msg || 'Could not change the password.');
    } finally {
      setPwBusy(false);
    }
  };

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: profile.name,
    phone: profile.phone,
    email: profile.email,
    address: profile.address,
    vehicleModel: profile.vehicleModel,
    vehicleNumber: profile.vehicleNumber,
    emergencyName: profile.emergencyContact.name,
    emergencyPhone: profile.emergencyContact.phone,
    emergencyRelationship: profile.emergencyContact.relationship,
  });

  const [saveBusy, setSaveBusy] = useState(false);
  const [saveError, setSaveError] = useState('');
  const isMotor = profile.vehicleType !== 'bicycle';

  const openEdit = () => {
    // always start from the saved details (so what the rider sees is what is in the cloud)
    setFormData({
      name: profile.name,
      phone: profile.phone,
      email: profile.email,
      address: profile.address,
      vehicleModel: profile.vehicleModel,
      vehicleNumber: profile.vehicleNumber,
      emergencyName: profile.emergencyContact.name,
      emergencyPhone: profile.emergencyContact.phone,
      emergencyRelationship: profile.emergencyContact.relationship,
    });
    setSaveError('');
    setEditModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError('');
    setSaveBusy(true);
    try {
      // The phone number is the rider's login: only the admin can change it.
      await updateProfile({
        name: formData.name.trim(),
        email: formData.email.trim(),
        address: formData.address.trim(),
        vehicleModel: formData.vehicleModel.trim(),
        ...(isMotor ? { vehicleNumber: formData.vehicleNumber.trim() } : {}),
        emergencyContact: {
          name: formData.emergencyName.trim(),
          phone: formData.emergencyPhone.trim(),
          relationship: formData.emergencyRelationship.trim(),
        },
      });
      setEditModalOpen(false);
    } catch (err: any) {
      setSaveError(err?.message || 'Could not save your changes.');
    } finally {
      setSaveBusy(false);
    }
  };

  return (
    <RiderLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-neutral-900">Rider Fleet Profile</h1>
            <p className="text-xs sm:text-sm text-neutral-500 mt-1">
              Your registered vehicle information, verified identity documents, and service zones.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="md"
              onClick={() => setPwOpen(true)}
              className="cursor-pointer"
            >
              <Lock className="w-4 h-4 mr-1.5" />
              <span>Change Password</span>
            </Button>
            <Button
              variant="dark"
              size="md"
              onClick={openEdit}
              className="cursor-pointer"
            >
              <Edit2 className="w-4 h-4 mr-1.5" />
              <span>Edit Profile</span>
            </Button>
          </div>
        </div>

        {/* PROFILE HERO CARD */}
        <div className="bg-white border border-neutral-200/80 rounded-3xl p-6 sm:p-8 space-y-6 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div className="relative">
              <RiderAvatar
                src={profile.avatar}
                name={profile.name}
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl border-2 border-orange-500 shadow-xl"
                textClassName="text-3xl bg-[#111418] text-white"
              />
              {isVerified && (
                <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center text-white text-[10px]">
                  ✓
                </span>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={e => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) handlePhoto(f);
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={photoBusy}
                title="Change profile photo"
                className="absolute -top-2 -left-2 w-8 h-8 rounded-full bg-[#111418] hover:bg-neutral-800 border border-neutral-300 text-white flex items-center justify-center cursor-pointer disabled:opacity-50"
              >
                <Camera className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-black text-neutral-900">{profile.name}</h2>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${isVerified ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-amber-500/15 text-amber-400 border-amber-500/30'}`}>
                  {isVerified ? 'Verified Rider' : kyc?.status === 'rejected' ? 'Documents rejected' : 'Verification pending'}
                </span>
              </div>
              <p className="text-xs text-neutral-500">
                Foodio ID: <span className="font-mono text-neutral-900">{profile.id}</span> • Member since {profile.joinedDate}
              </p>
              <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-600 pt-1">
                <span className="flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 text-amber-600 fill-amber-400" />
                  <strong>{profile.rating > 0 ? profile.rating.toFixed(1) : '0'}</strong> ({profile.ratingCount || 0} {(profile.ratingCount || 0) === 1 ? 'rating' : 'ratings'})
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Bike className="w-3.5 h-3.5 text-orange-600" />
                  <strong>{profile.completedDeliveries}</strong> Completed Trips
                </span>
              </div>
            </div>
          </div>
        </div>

        {photoError && (
          <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600">{photoError}</div>
        )}

        {/* 2-COLUMN DETAILS */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Vehicle Information */}
          <div className="bg-white border border-neutral-200/80 rounded-3xl p-6 space-y-4 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-orange-600">
              <Bike className="w-4 h-4" />
              <span>Registered Vehicle Details</span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200/80 flex items-center justify-between">
                <span className="text-neutral-500">Vehicle Type:</span>
                <span className="text-neutral-900 font-bold capitalize">{profile.vehicleType}</span>
              </div>
              <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200/80 flex items-center justify-between">
                <span className="text-neutral-500">Model:</span>
                <span className="text-neutral-900 font-bold">{profile.vehicleModel}</span>
              </div>
              {(profile.vehicleType === 'motorcycle' || profile.vehicleType === 'scooter') && (
                <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200/80 flex items-center justify-between">
                  <span className="text-neutral-500">Registration Number:</span>
                  <span className="text-neutral-900 font-mono font-bold">{profile.vehicleNumber || '—'}</span>
                </div>
              )}
              {(profile.vehicleType === 'motorcycle' || profile.vehicleType === 'scooter') && (
                <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200/80 flex items-center justify-between">
                  <span className="text-neutral-500">Driving License:</span>
                  <span className="text-neutral-900 font-mono font-bold">
                    {profile.drivingLicenseNumber || '—'}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Verification & Compliance */}
          <div className="bg-white border border-neutral-200/80 rounded-3xl p-6 space-y-4 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600">
              <ShieldCheck className="w-4 h-4" />
              <span>Identity & Document Verification</span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200/80 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileCheck className={`w-4 h-4 ${docBadge.icon}`} />
                  <span className="text-neutral-900 font-medium">National ID (NID Card)</span>
                </div>
                <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] border ${docBadge.cls}`}>{docBadge.label}</span>
              </div>

              {(profile.vehicleType === 'motorcycle' || profile.vehicleType === 'scooter') && (
                <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200/80 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileCheck className={`w-4 h-4 ${docBadge.icon}`} />
                    <span className="text-neutral-900 font-medium">BRTA Driving License</span>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] border ${docBadge.cls}`}>{docBadge.label}</span>
                </div>
              )}

              {kyc?.status === 'rejected' && (
                <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-700">
                  <strong>Reason:</strong> {kyc.rejectionReason || 'Please upload clearer photos.'}
                </div>
              )}
              {kyc?.status === 'submitted' && (
                <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-700 flex items-center gap-2">
                  <Clock className="w-4 h-4 shrink-0" /> Our team is checking your documents.
                </div>
              )}
            </div>
          </div>

          {/* Service Area Zones */}
          <div className="bg-white border border-neutral-200/80 rounded-3xl p-6 space-y-4 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-orange-600">
              <MapPin className="w-4 h-4" />
              <span>Assigned Delivery Service Zones</span>
            </div>

            <p className="text-xs text-neutral-500">
              You receive incoming trip requests when online within these designated zones:
            </p>

            <div className="flex flex-wrap gap-2">
              {profile.serviceArea.map(area => (
                <span
                  key={area}
                  className="px-3 py-1 bg-neutral-50 border border-neutral-200/80 text-neutral-700 rounded-xl text-xs font-medium flex items-center gap-1.5"
                >
                  <MapPin className="w-3 h-3 text-[#FF3B14]" />
                  <span>{area}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Emergency Contact */}
          <div className="bg-white border border-neutral-200/80 rounded-3xl p-6 space-y-4 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-600">
              <Phone className="w-4 h-4" />
              <span>Emergency Contact</span>
            </div>

            <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200/80 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-neutral-500">Contact Person:</span>
                <span className="text-neutral-900 font-bold">{profile.emergencyContact.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-500">Relationship:</span>
                <span className="text-neutral-900">{profile.emergencyContact.relationship}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-500">Emergency Phone:</span>
                <span className="text-emerald-600 font-mono font-bold">
                  {profile.emergencyContact.phone}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CHANGE PASSWORD MODAL */}
      {pwOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-neutral-200/80 rounded-3xl p-6 sm:p-8 max-w-md w-full space-y-4 max-h-[90vh] overflow-y-auto shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-neutral-900">Change Password</h3>
              <button type="button" onClick={closePw} className="text-neutral-500 hover:text-neutral-900">
                <X className="w-5 h-5" />
              </button>
            </div>

            {pwDone ? (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-emerald-600 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>Password changed successfully.</span>
              </div>
            ) : (
              <form onSubmit={handlePasswordSubmit} className="space-y-3 text-xs">
                {pwError && (
                  <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{pwError}</span>
                  </div>
                )}
                <div>
                  <label className="block font-bold text-neutral-600 uppercase mb-1">Current Password</label>
                  <input
                    type={pwShow ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={pwCurrent}
                    onChange={e => setPwCurrent(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-xl text-neutral-900 focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-neutral-600 uppercase mb-1">New Password</label>
                  <input
                    type={pwShow ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    placeholder={`At least ${MIN_PORTAL_PASSWORD} characters`}
                    value={pwNew}
                    onChange={e => setPwNew(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-xl text-neutral-900 focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-neutral-600 uppercase mb-1">Confirm New Password</label>
                  <input
                    type={pwShow ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={pwConfirm}
                    onChange={e => setPwConfirm(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-xl text-neutral-900 focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setPwShow(v => !v)}
                  className="flex items-center gap-1.5 text-neutral-500 hover:text-neutral-900 cursor-pointer"
                >
                  {pwShow ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{pwShow ? 'Hide passwords' : 'Show passwords'}</span>
                </button>
                <div className="pt-3 flex items-center justify-end gap-3">
                  <Button type="button" variant="dark" size="md" onClick={closePw}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" size="md" disabled={pwBusy}>
                    {pwBusy ? 'Saving...' : 'Update Password'}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-neutral-200/80 rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-4 max-h-[90vh] overflow-y-auto shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-neutral-900">Edit Rider Profile</h3>
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                className="text-neutral-500 hover:text-neutral-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-neutral-600 uppercase mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-xl text-neutral-900 focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-neutral-600 uppercase mb-1">Phone</label>
                  <input
                    type="tel"
                    readOnly
                    value={formData.phone}
                    title="Your phone number is your login. Contact Foodio Admin to change it."
                    className="w-full px-3 py-2 bg-neutral-100 border border-neutral-300 rounded-xl text-neutral-500 cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block font-bold text-neutral-600 uppercase mb-1">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-xl text-neutral-900 focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-neutral-600 uppercase mb-1">
                  Present Address
                </label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={e => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-xl text-neutral-900 focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-neutral-600 uppercase mb-1">
                    Vehicle Model
                  </label>
                  <input
                    type="text"
                    value={formData.vehicleModel}
                    onChange={e => setFormData({ ...formData, vehicleModel: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-xl text-neutral-900 focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>
                {isMotor && (
                <div>
                  <label className="block font-bold text-neutral-600 uppercase mb-1">
                    License Plate #
                  </label>
                  <input
                    type="text"
                    value={formData.vehicleNumber}
                    onChange={e => setFormData({ ...formData, vehicleNumber: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-xl text-neutral-900 focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>
                )}
              </div>

              <div className="pt-2 border-t border-neutral-200/80 space-y-2">
                <p className="font-bold text-neutral-500 uppercase">Emergency Contact</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="Name"
                    value={formData.emergencyName}
                    onChange={e => setFormData({ ...formData, emergencyName: e.target.value })}
                    className="px-3 py-2 bg-white border border-neutral-300 rounded-xl text-neutral-900"
                  />
                  <input
                    type="text"
                    placeholder="Relation"
                    value={formData.emergencyRelationship}
                    onChange={e =>
                      setFormData({ ...formData, emergencyRelationship: e.target.value })
                    }
                    className="px-3 py-2 bg-white border border-neutral-300 rounded-xl text-neutral-900"
                  />
                  <input
                    type="tel"
                    placeholder="Phone"
                    value={formData.emergencyPhone}
                    onChange={e => setFormData({ ...formData, emergencyPhone: e.target.value })}
                    className="px-3 py-2 bg-white border border-neutral-300 rounded-xl text-neutral-900"
                  />
                </div>
              </div>

              {saveError && (
                <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{saveError}</span>
                </div>
              )}

              <div className="pt-4 flex items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="dark"
                  size="md"
                  onClick={() => setEditModalOpen(false)}
                  className=""
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="md" disabled={saveBusy}>
                  {saveBusy ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </RiderLayout>
  );
};
