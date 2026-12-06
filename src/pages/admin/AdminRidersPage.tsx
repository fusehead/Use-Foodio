import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AdminStatusBadge } from '../../components/admin/AdminStatusBadge';
import {
  getRiderByRiderId,
  provisionRider,
  setPortalPassword,
  portalErrorMessage,
  MIN_PORTAL_PASSWORD,
} from '../../services/portalAuth';
import {
  Bike,
  Search,
  Filter,
  Star,
  FileCheck2,
  ChevronRight,
  ShieldAlert,
  ArrowRight,
  Plus,
  KeyRound,
  CheckCircle2,
  Lock,
  Copy,
  Check,
} from 'lucide-react';
import { AdminRider } from '../../types/admin';
import { DistrictOptions } from '../../components/common/DistrictOptions';
import { LAUNCH_DISTRICTS } from '../../data/bangladeshLocations';
import { randomPassword } from '../../services/randomPassword';

export const AdminRidersPage: React.FC = () => {
  const { riders, riderApplications, addRider, refreshRidersFromCloud } = useAdmin();

  const [search, setSearch] = useState('');
  const [vehicleFilter, setVehicleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modals
  const [isAddRiderOpen, setIsAddRiderOpen] = useState(false);
  const [createdCreds, setCreatedCreds] = useState<{ id: string; name: string; phone: string; password: string } | null>(null);
  const [credsCopied, setCredsCopied] = useState(false);

  // Riders created earlier (or on another device) live in the cloud: bring them into this list
  useEffect(() => {
    refreshRidersFromCloud().catch(err => console.warn('Could not load riders from the cloud:', err));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [selectedRider, setSelectedRider] = useState<AdminRider | null>(null);

  // Form State for Add Rider
  const [newRiderId, setNewRiderId] = useState('');
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('+880 1');
  const [newVehicleType, setNewVehicleType] = useState<'' | 'motorcycle' | 'bicycle' | 'scooter'>('');
  const [newVehicleNumber, setNewVehicleNumber] = useState('');
  const [newArea, setNewArea] = useState('');
  const [newPassword, setNewPassword] = useState(() => randomPassword());

  // Password Change
  const [targetPassword, setTargetPassword] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const pendingRiderAppsCount = riderApplications.filter(a => a.status === 'Pending').length;

  const handleOpenAddRider = () => {
    const nextNum = Math.floor(100 + Math.random() * 900);
    setNewRiderId(`RIDER-${nextNum}`);
    setNewName('');
    setNewPhone('+880 1');
    setNewVehicleType('');
    setNewVehicleNumber('');
    setNewArea('');
    setNewPassword(randomPassword());
    setIsAddRiderOpen(true);
  };

  const handleCreateRider = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRiderId.trim() || !newName.trim() || !newPhone.trim()) {
      alert('Please fill out Rider ID, Name, and Phone.');
      return;
    }
    if (!newVehicleType) {
      alert('Please select the rider\'s vehicle type.');
      return;
    }
    if (!newArea) {
      alert('Please select the rider\'s service area (delivery zone).');
      return;
    }
    const pass = newPassword.trim();
    if (pass.length < MIN_PORTAL_PASSWORD) {
      alert(`Password must be at least ${MIN_PORTAL_PASSWORD} characters.`);
      return;
    }

    try {
      const riderId = newRiderId.trim().toUpperCase();
      await provisionRider({
        id: riderId,
        riderId,
        name: newName.trim(),
        phone: newPhone.trim(),
        password: pass,
        vehicleType: newVehicleType,
        vehicleNumber: newVehicleType === 'bicycle' ? '' : newVehicleNumber.trim(),
        area: newArea,
        status: 'Active',
      });
      // show the new rider in the Riders list right away
      addRider({
        id: riderId,
        name: newName.trim(),
        phone: newPhone.trim(),
        email: '',
        vehicleType: newVehicleType,
        vehicleModel: '',
        vehicleNumber: newVehicleType === 'bicycle' ? '' : newVehicleNumber.trim(),
        drivingLicenseNumber: '',
        serviceArea: [newArea],
        rating: 0,
        completedDeliveries: 0,
        status: 'Offline',
        verificationStatus: 'Pending',
        walletBalance: 0,
        totalEarned: 0,
        joinedDate: 'Today',
        emergencyContact: { name: '', relationship: '', phone: '' },
      });
      setIsAddRiderOpen(false);
      setCredsCopied(false);
      setCreatedCreds({ id: riderId, name: newName.trim(), phone: newPhone.trim(), password: pass });
    } catch (err) {
      alert(portalErrorMessage(err));
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRider || !targetPassword.trim()) return;
    const pass = targetPassword.trim();
    if (pass.length < MIN_PORTAL_PASSWORD) {
      showToast(`Password must be at least ${MIN_PORTAL_PASSWORD} characters.`);
      return;
    }

    try {
      const existing = await getRiderByRiderId(selectedRider.id);
      if (existing) {
        await setPortalPassword('rider', existing, pass);
      } else {
        // Rider is in the admin list but has no portal login yet: create it now
        await provisionRider({
          id: selectedRider.id,
          riderId: selectedRider.id,
          name: selectedRider.name,
          phone: selectedRider.phone,
          password: pass,
          vehicleType: selectedRider.vehicleType,
          vehicleNumber: selectedRider.vehicleNumber || '',
          area: selectedRider.serviceArea.join(', '),
          status: 'Active',
        });
      }
      setIsPasswordModalOpen(false);
      showToast(`Password updated for rider ${selectedRider.name}`);
      setTargetPassword('');
      setSelectedRider(null);
    } catch (err) {
      showToast(portalErrorMessage(err));
    }
  };

  const handleCopyCredentials = (id: string, phone: string) => {
    navigator.clipboard.writeText(`Rider Portal: ${window.location.origin}/rider/login\nRider ID: ${id}\nPhone: ${phone}\n(Password: the one you set for this rider)`);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const filteredRiders = riders.filter(r => {
    const matchesSearch =
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.phone.includes(search) ||
      r.serviceArea.some(a => a.toLowerCase().includes(search.toLowerCase()));
    const matchesVehicle = vehicleFilter === 'ALL' ? true : r.vehicleType === vehicleFilter;
    const matchesStatus = statusFilter === 'ALL' ? true : r.status === statusFilter;

    return matchesSearch && matchesVehicle && matchesStatus;
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Toast */}
        {toastMsg && (
          <div className="fixed top-6 right-6 z-50 bg-emerald-500 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 text-xs font-bold animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-white">Riders Delivery Fleet</h1>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-bold">
                {riders.length} Active
              </span>
            </div>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Active drivers, vehicle allocation, credentials, and password management for rider portal.
            </p>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {pendingRiderAppsCount > 0 && (
              <Link
                to="/admin/riders/applications"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-neutral-900 border border-neutral-800 text-xs font-bold text-neutral-200 hover:text-white"
              >
                <FileCheck2 className="w-4 h-4 text-emerald-400" />
                <span>{pendingRiderAppsCount} Pending Apps</span>
              </Link>
            )}
            <button
              type="button"
              onClick={handleOpenAddRider}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white text-xs font-bold shadow-md shadow-[#FF3B14]/20 transition-all cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Enroll Rider ID</span>
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search rider name, phone, area..."
              className="w-full pl-10 pr-4 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
            />
          </div>

          <div>
            <select
              value={vehicleFilter}
              onChange={e => setVehicleFilter(e.target.value)}
              className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#FF3B14]"
            >
              <option value="ALL">All Vehicle Types</option>
              <option value="motorcycle">Motorcycle</option>
              <option value="bicycle">Bicycle</option>
              <option value="scooter">Electric Scooter</option>
            </select>
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#FF3B14]"
            >
              <option value="ALL">All Statuses</option>
              <option value="Online">Online & Ready</option>
              <option value="On Delivery">On Delivery</option>
              <option value="Offline">Offline</option>
              <option value="Suspended">Suspended</option>
            </select>
          </div>
        </div>

        {/* Table or Empty State */}
        {filteredRiders.length === 0 ? (
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-12 text-center space-y-4 shadow-xl">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
              <Bike className="w-8 h-8" />
            </div>
            <div className="max-w-md mx-auto space-y-1.5">
              <h3 className="text-base font-bold text-white">No Delivery Riders Enrolled Yet</h3>
              <p className="text-xs text-neutral-400">
                Enroll your local riders with login credentials so they can sign in to the dedicated Rider Portal (/rider/login).
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenAddRider}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Enroll First Rider</span>
            </button>
          </div>
        ) : (
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-neutral-300">
                <thead className="bg-neutral-950/80 text-[10px] font-bold uppercase tracking-wider text-neutral-400 border-b border-neutral-800">
                  <tr>
                    <th className="py-3 px-4">Rider Details</th>
                    <th className="py-3 px-4">Vehicle</th>
                    <th className="py-3 px-4">Service Area</th>
                    <th className="py-3 px-4">Completed</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Portal Credentials</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/80">
                  {filteredRiders.map(rider => (
                    <tr key={rider.id} className="hover:bg-neutral-800/40 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          {rider.avatar ? (
                            <img loading="lazy" decoding="async" src={rider.avatar} alt={rider.name} className="w-9 h-9 rounded-full object-cover border border-neutral-700 shrink-0" />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-neutral-800 border border-neutral-700 text-neutral-300 flex items-center justify-center font-bold shrink-0">
                              {(rider.name || 'R').trim().charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <Link to={`/admin/riders/${rider.id}`} className="font-bold text-white block hover:text-[#FF3B14] truncate">{rider.name}</Link>
                            <span className="text-[11px] font-mono text-neutral-400">{rider.phone}</span>
                            <div className="mt-1">
                              <AdminStatusBadge status={rider.verificationStatus === 'Pending' ? 'Docs pending' : rider.verificationStatus} />
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 capitalize">
                        <div className="flex items-center gap-1.5">
                          <Bike className="w-3.5 h-3.5 text-orange-400" />
                          <span className="font-medium text-white">{rider.vehicleType}</span>
                        </div>
                        <span className="text-[10px] text-neutral-500 font-mono">{rider.vehicleNumber}</span>
                      </td>
                      <td className="py-3.5 px-4 text-neutral-400">
                        {rider.serviceArea.join(', ')}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-white">{rider.completedDeliveries}</td>
                      <td className="py-3.5 px-4">
                        <AdminStatusBadge status={rider.status} />
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopyCredentials(rider.id, rider.phone)}
                            className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white cursor-pointer"
                            title="Copy Login Details"
                          >
                            {copiedId === rider.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedRider(rider);
                              setTargetPassword(randomPassword());
                              setIsPasswordModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white text-xs font-bold cursor-pointer"
                          >
                            <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                            <span>Password</span>
                          </button>
                          <Link
                            to={`/admin/riders/${rider.id}`}
                            className="px-2.5 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white rounded-lg text-xs font-bold transition-colors"
                          >
                            View
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* RIDER LOGIN CREATED: details to hand over */}
      {createdCreds && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              <h3 className="text-base font-black text-white">Rider login created</h3>
            </div>
            <p className="text-xs text-neutral-400">
              {createdCreds.name} can sign in now. Give these details to the rider. This is a one-time password: the rider must set
              their own new password at the first sign-in. It cannot be viewed again later (you can issue a new one from the Riders list).
            </p>
            <div className="space-y-2 text-xs font-mono">
              {[
                ['Login page', `${window.location.origin}/rider/login`],
                ['Rider ID', createdCreds.id],
                ['or Phone', createdCreds.phone],
                ['One-time password', createdCreds.password],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800">
                  <span className="text-neutral-500 font-sans font-semibold">{label}</span>
                  <span className="text-white break-all text-right">{value}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard
                    .writeText(
                      `Foodio Rider Login\nLogin page: ${window.location.origin}/rider/login\nRider ID: ${createdCreds.id}\nPhone: ${createdCreds.phone}\nPassword: ${createdCreds.password}`
                    )
                    .catch(() => {});
                  setCredsCopied(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-100 text-xs font-bold flex items-center gap-1.5"
              >
                {credsCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{credsCopied ? 'Copied' : 'Copy details'}</span>
              </button>
              <button
                type="button"
                onClick={() => setCreatedCreds(null)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ENROLL RIDER MODAL */}
      {isAddRiderOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <Bike className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-black text-white">Enroll Rider Account</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddRiderOpen(false)}
                className="text-neutral-500 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateRider} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                    Rider ID
                  </label>
                  <input
                    type="text"
                    required
                    value={newRiderId}
                    onChange={e => setNewRiderId(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                    Vehicle Type
                  </label>
                  <select
                    required
                    value={newVehicleType}
                    onChange={e => setNewVehicleType(e.target.value as any)}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#FF3B14]"
                  >
                    <option value="">Select vehicle…</option>
                    <option value="motorcycle">Motorcycle</option>
                    <option value="bicycle">Bicycle</option>
                    <option value="scooter">Electric Scooter</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                  Rider Full Name
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  placeholder="e.g. Shakil Ahmed"
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    required
                    value={newPhone}
                    onChange={e => setNewPhone(e.target.value)}
                    placeholder="+880 18xxxxxxxx"
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>
                {newVehicleType !== 'bicycle' && (
                  <div>
                    <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                      Vehicle Reg No.
                    </label>
                    <input
                      type="text"
                      value={newVehicleNumber}
                      onChange={e => setNewVehicleNumber(e.target.value)}
                      placeholder="Plate number"
                      className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-[#FF3B14]"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                  Service Area
                </label>
                <select
                  required
                  value={newArea}
                  onChange={e => setNewArea(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#FF3B14]"
                >
                  <option value="">Select service area…</option>
                  <DistrictOptions />
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                  Initial Rider Password
                </label>
                <input
                  type="text"
                  required
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-[#FF3B14]"
                />
                <button
                  type="button"
                  onClick={() => setNewPassword(randomPassword())}
                  className="mt-1.5 text-[11px] font-bold text-amber-400 hover:text-amber-300 cursor-pointer"
                >
                  Generate a new random password
                </button>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddRiderOpen(false)}
                  className="px-3.5 py-2 rounded-xl bg-neutral-800 text-neutral-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md"
                >
                  Enroll Rider
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CHANGE RIDER PASSWORD MODAL */}
      {isPasswordModalOpen && selectedRider && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-black text-white">Change Rider Password</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsPasswordModalOpen(false)}
                className="text-neutral-500 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-neutral-400">
              Set new password for <strong className="text-white">{selectedRider.name}</strong> ({selectedRider.phone}).
            </p>

            <form onSubmit={handleChangePassword} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                  New Password
                </label>
                <input
                  type="text"
                  required
                  minLength={MIN_PORTAL_PASSWORD}
                  value={targetPassword}
                  onChange={e => setTargetPassword(e.target.value)}
                  placeholder={`Min ${MIN_PORTAL_PASSWORD} characters`}
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-[#FF3B14]"
                />
                <button
                  type="button"
                  onClick={() => setTargetPassword(randomPassword())}
                  className="mt-1.5 text-[11px] font-bold text-amber-400 hover:text-amber-300 cursor-pointer"
                >
                  Generate a new random password
                </button>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsPasswordModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl bg-neutral-800 text-neutral-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-neutral-950 text-xs font-black shadow-md"
                >
                  Save Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
