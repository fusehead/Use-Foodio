import React, { useState } from 'react';
import { PartnerLayout } from '../../components/partner/PartnerLayout';
import { usePartner } from '../../context/PartnerContext';
import { Button } from '../../components/common/Button';
import {
  User,
  Lock,
  Bell,
  Sliders,
  CheckCircle2,
  Save,
  Volume2,
} from 'lucide-react';
import { isSoundOn, setSoundOn, playAlert } from '../../services/alertSound';

export const PartnerSettingsPage: React.FC = () => {
  const { restaurant, updateRestaurant } = usePartner();

  const [ownerName, setOwnerName] = useState(restaurant.ownerName);
  const [email, setEmail] = useState(restaurant.email);
  const [phone, setPhone] = useState(restaurant.phone);

  // Notification preferences
  const [orderNotif, setOrderNotif] = useState(true);
  const [promoNotif, setPromoNotif] = useState(true);
  const [announceNotif, setAnnounceNotif] = useState(true);

  // Business preferences
  const [kitchenChime, setKitchenChimeState] = useState(() => isSoundOn('partner'));
  const setKitchenChime = (on: boolean) => {
    setKitchenChimeState(on);
    setSoundOn('partner', on);
    if (on) playAlert('order');
  };
  const [autoPrintTicket, setAutoPrintTicket] = useState(false);

  // Password Modal
  const [passModalOpen, setPassModalOpen] = useState(false);
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [passSuccess, setPassSuccess] = useState(false);

  const [toast, setToast] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateRestaurant({
      ownerName,
      email,
      phone,
    });
    setToast(true);
    setTimeout(() => setToast(false), 2500);
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPass || newPass !== confirmPass) {
      alert('Passwords do not match.');
      return;
    }
    setPassSuccess(true);
    setTimeout(() => {
      setPassSuccess(false);
      setPassModalOpen(false);
      setCurrentPass('');
      setNewPass('');
      setConfirmPass('');
    }, 1200);
  };

  return (
    <PartnerLayout>
      <div className="space-y-6 max-w-3xl mx-auto animate-fadeIn">
        {toast && (
          <div className="fixed bottom-6 right-6 z-50 bg-[#111418] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-bold animate-slideUp">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Settings saved successfully.</span>
          </div>
        )}

        <div>
          <h1 className="text-xl sm:text-2xl font-black text-neutral-900">
            Partner Portal Settings
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 mt-1">
            Manage your merchant account credentials, kitchen audio alerts, and alerts.
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          {/* Section 1: Merchant Account */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-neutral-100 font-bold text-sm text-neutral-900">
              <User className="w-4 h-4 text-[#FF3B14]" />
              <span>Owner & Contact Details</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-neutral-700 mb-1">
                  Owner / Representative Name
                </label>
                <input
                  type="text"
                  value={ownerName}
                  onChange={e => setOwnerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">
                  Primary Mobile Number
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-neutral-700 mb-1">
                  Business Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Security & Password */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100 font-bold text-sm text-neutral-900">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#FF3B14]" />
                <span>Security & Password</span>
              </div>
              <button
                type="button"
                onClick={() => setPassModalOpen(true)}
                className="text-xs font-bold text-[#FF3B14] hover:underline cursor-pointer"
              >
                Change Password
              </button>
            </div>
            <p className="text-xs text-neutral-500">
              Keep your merchant portal password secure. Never share your kitchen dashboard credentials with unauthorized staff.
            </p>
          </div>

          {/* Section 3: Kitchen & Hardware Preferences */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-neutral-100 font-bold text-sm text-neutral-900">
              <Volume2 className="w-4 h-4 text-[#FF3B14]" />
              <span>Kitchen Hardware & Operational Sound</span>
            </div>

            <div className="space-y-3 text-xs">
              <label className="flex items-center justify-between p-3 rounded-2xl hover:bg-neutral-50 cursor-pointer">
                <div>
                  <strong className="text-neutral-900 block">Loud Incoming Order Chime</strong>
                  <span className="text-neutral-500 block text-[11px] mt-0.5">
                    Rings high-pitch alert when new order arrives until kitchen staff acknowledges.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={kitchenChime}
                  onChange={e => setKitchenChime(e.target.checked)}
                  className="rounded text-[#FF3B14] focus:ring-[#FF3B14] h-4 w-4"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-2xl hover:bg-neutral-50 cursor-pointer">
                <div>
                  <strong className="text-neutral-900 block">Auto-Print Kitchen Slip</strong>
                  <span className="text-neutral-500 block text-[11px] mt-0.5">
                    Automatically send ticket to 58mm/80mm thermal receipt printer (hardware demo).
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={autoPrintTicket}
                  onChange={e => setAutoPrintTicket(e.target.checked)}
                  className="rounded text-[#FF3B14] focus:ring-[#FF3B14] h-4 w-4"
                />
              </label>
            </div>
          </div>

          {/* Section 4: Notifications */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-neutral-100 font-bold text-sm text-neutral-900">
              <Bell className="w-4 h-4 text-[#FF3B14]" />
              <span>Partner Notification Preferences</span>
            </div>

            <div className="space-y-3 text-xs">
              <label className="flex items-center justify-between p-3 rounded-2xl hover:bg-neutral-50 cursor-pointer">
                <div>
                  <strong className="text-neutral-900 block">Order Status & Cancellation Alerts</strong>
                  <span className="text-neutral-500 block text-[11px] mt-0.5">
                    Instant notifications when orders are cancelled by customer or support.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={orderNotif}
                  onChange={e => setOrderNotif(e.target.checked)}
                  className="rounded text-[#FF3B14] focus:ring-[#FF3B14] h-4 w-4"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-2xl hover:bg-neutral-50 cursor-pointer">
                <div>
                  <strong className="text-neutral-900 block">Bangladesh Campaign & Promotions</strong>
                  <span className="text-neutral-500 block text-[11px] mt-0.5">
                    Alerts about weekend banner deals, festive campaigns, and discount co-funding.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={promoNotif}
                  onChange={e => setPromoNotif(e.target.checked)}
                  className="rounded text-[#FF3B14] focus:ring-[#FF3B14] h-4 w-4"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-2xl hover:bg-neutral-50 cursor-pointer">
                <div>
                  <strong className="text-neutral-900 block">Platform System Announcements</strong>
                  <span className="text-neutral-500 block text-[11px] mt-0.5">
                    Maintenance notices and merchant app version updates.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={announceNotif}
                  onChange={e => setAnnounceNotif(e.target.checked)}
                  className="rounded text-[#FF3B14] focus:ring-[#FF3B14] h-4 w-4"
                />
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              icon={<Save className="w-4 h-4" />}
            >
              Save Preferences
            </Button>
          </div>
        </form>

        {/* Change Password Modal */}
        {passModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-neutral-200 space-y-4 animate-scaleIn">
              <h3 className="font-extrabold text-base text-neutral-900">
                Change Partner Password
              </h3>

              {passSuccess ? (
                <div className="p-4 bg-emerald-50 rounded-2xl text-emerald-800 text-xs font-bold text-center">
                  Password updated successfully!
                </div>
              ) : (
                <form onSubmit={handlePasswordSubmit} className="space-y-3 text-xs">
                  <div>
                    <label className="block font-bold text-neutral-700 mb-1">
                      Current Password
                    </label>
                    <input
                      type="password"
                      required
                      value={currentPass}
                      onChange={e => setCurrentPass(e.target.value)}
                      className="w-full px-3 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-neutral-700 mb-1">
                      New Password
                    </label>
                    <input
                      type="password"
                      required
                      value={newPass}
                      onChange={e => setNewPass(e.target.value)}
                      className="w-full px-3 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-neutral-700 mb-1">
                      Confirm New Password
                    </label>
                    <input
                      type="password"
                      required
                      value={confirmPass}
                      onChange={e => setConfirmPass(e.target.value)}
                      className="w-full px-3 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                    />
                  </div>

                  <div className="pt-2 flex items-center justify-end gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setPassModalOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                    >
                      Update Password
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </PartnerLayout>
  );
};
