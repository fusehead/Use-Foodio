import { adminChangePassword, adminAuthErrorMessage } from '../../services/adminAuth';
import React, { useState, useEffect } from 'react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { getStaffEmployees, saveStaffEmployees, DEFAULT_MASTER_ADMIN } from '../../services/authStorage';
import {
  StaffProfile,
  StaffRole,
  STAFF_ROLES,
  MIN_STAFF_PASSWORD,
  subscribeStaff,
  nextStaffId,
  provisionStaff,
  setStaffStatus,
  setStaffPassword,
  removeStaff,
  staffErrorMessage,
} from '../../services/staffAuth';
import {
  ShieldCheck,
  UserPlus,
  KeyRound,
  Lock,
  Search,
  CheckCircle2,
  AlertCircle,
  MoreVertical,
  Trash2,
  Edit2,
  Eye,
  EyeOff,
  UserCheck,
  UserX,
  RefreshCw,
  Copy,
  Check,
} from 'lucide-react';

export const AdminStaffPage: React.FC = () => {
  const [staff, setStaff] = useState<StaffProfile[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Old accounts saved in this browser by the previous (non-working) system
  const [legacyCount, setLegacyCount] = useState(() => getStaffEmployees().length);

  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isChangePasswordModalOpen, setIsChangePasswordModalOpen] = useState(false);
  const [isMasterPasswordModalOpen, setIsMasterPasswordModalOpen] = useState(false);

  // Selected Employee for password change
  const [selectedStaff, setSelectedStaff] = useState<StaffProfile | null>(null);

  // Credentials shown ONCE after an account is created / its password is reset (passwords cannot be read back later)
  const [createdCreds, setCreatedCreds] = useState<{ id: string; password: string; name: string } | null>(null);

  // Form States for Add Employee
  const [newId, setNewId] = useState('');
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('+880 1');
  const [newRole, setNewRole] = useState<StaffRole>('Dispatcher');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Form State for Password Change
  const [targetNewPassword, setTargetNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Master Admin Password Form
  const [masterNewPassword, setMasterNewPassword] = useState('');
  const [masterConfirmPassword, setMasterConfirmPassword] = useState('');

  // Notification Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Live staff list from Firebase
  useEffect(() => {
    const unsub = subscribeStaff(
      rows => {
        setStaff(rows);
        setLoadError(null);
      },
      err => setLoadError(staffErrorMessage(err))
    );
    return () => unsub();
  }, []);

  const randomPassword = () => `Emp@${Math.floor(100000 + Math.random() * 900000)}`;

  const handleOpenAddModal = () => {
    setNewId(nextStaffId(staff));
    setNewName('');
    setNewEmail('');
    setNewPhone('+880 1');
    setNewRole('Dispatcher');
    setNewPassword(randomPassword());
    setShowPassword(true);
    setFormError(null);
    setIsAddModalOpen(true);
  };

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setFormError(null);
    setBusy(true);
    try {
      const created = await provisionStaff({
        id: newId,
        name: newName,
        email: newEmail,
        phone: newPhone,
        role: newRole,
        password: newPassword.trim(),
      });
      setIsAddModalOpen(false);
      setCreatedCreds({ id: created.id, password: newPassword.trim(), name: created.name });
      showToast(`Employee ID ${created.id} created successfully!`);
    } catch (err: any) {
      setFormError(staffErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleChangeEmployeePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStaff || busy) return;
    if (targetNewPassword.length < MIN_STAFF_PASSWORD) {
      setFormError(`Password must be at least ${MIN_STAFF_PASSWORD} characters.`);
      return;
    }
    if (targetNewPassword !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }
    setFormError(null);
    setBusy(true);
    try {
      await setStaffPassword(selectedStaff, targetNewPassword);
      setIsChangePasswordModalOpen(false);
      setCreatedCreds({ id: selectedStaff.id, password: targetNewPassword, name: selectedStaff.name });
      showToast(`Password updated for ${selectedStaff.name} (${selectedStaff.id})`);
      setTargetNewPassword('');
      setConfirmPassword('');
      setSelectedStaff(null);
    } catch (err: any) {
      setFormError(staffErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleChangeMasterPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (masterNewPassword.length < 8) {
      alert('Master password must be at least 8 characters.');
      return;
    }
    if (masterNewPassword !== masterConfirmPassword) {
      alert('Passwords do not match.');
      return;
    }

    try {
      await adminChangePassword(masterNewPassword);
    } catch (err: any) {
      alert(adminAuthErrorMessage(err));
      return;
    }
    setIsMasterPasswordModalOpen(false);
    showToast('Super Admin Master Password updated successfully!');
    setMasterNewPassword('');
    setMasterConfirmPassword('');
  };

  const handleToggleStatus = async (emp: StaffProfile) => {
    const nextStatus = emp.status === 'Active' ? 'Suspended' : 'Active';
    try {
      await setStaffStatus(emp, nextStatus);
      showToast(`Employee ${emp.id} marked as ${nextStatus}.`);
    } catch (err: any) {
      alert(staffErrorMessage(err));
    }
  };

  const handleDeleteStaff = async (emp: StaffProfile) => {
    if (!confirm(`Are you sure you want to remove staff account ${emp.id}?`)) return;
    try {
      await removeStaff(emp);
      showToast(`Employee ${emp.id} deleted.`);
    } catch (err: any) {
      alert(staffErrorMessage(err));
    }
  };

  const handleCopyCredentials = (id: string, pass?: string) => {
    navigator.clipboard.writeText(pass ? `Foodio Admin Portal\nEmployee ID: ${id}\nPassword: ${pass}` : id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // One-time: move accounts saved in this browser by the old system into Firebase (keeps their old password)
  const handleImportLegacy = async () => {
    if (busy) return;
    setBusy(true);
    const remaining = [];
    let ok = 0;
    for (const old of getStaffEmployees()) {
      const role: StaffRole = old.role === 'Super Admin' ? 'Operations Manager' : (old.role as StaffRole);
      try {
        await provisionStaff({ id: old.id, name: old.name, email: old.email, phone: old.phone, role, password: old.password });
        ok++;
      } catch {
        remaining.push(old); // e.g. password shorter than 6 characters or ID already exists
      }
    }
    saveStaffEmployees(remaining);
    setLegacyCount(remaining.length);
    setBusy(false);
    showToast(
      remaining.length === 0
        ? `${ok} old account(s) moved to Firebase.`
        : `${ok} moved. ${remaining.length} could not be moved (short password or duplicate ID) — create them again here.`
    );
  };

  // Filtered list
  const filteredStaff = staff.filter(s => {
    const matchesSearch =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.phone || '').includes(searchQuery) ||
      (s.email || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = roleFilter === 'ALL' || s.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Toast Alert */}
        {toastMsg && (
          <div className="fixed top-6 right-6 z-50 bg-emerald-500 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 text-xs font-bold animate-in fade-in slide-in-from-top-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                Staff & Employee Access Control
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-[#FF3B14] text-[11px] font-bold">
                {staff.length + 1} Accounts
              </span>
            </div>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Create employee IDs with dedicated roles (Dispatcher, Manager, Support) and manage passwords securely.
            </p>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setIsMasterPasswordModalOpen(true)}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-neutral-800 text-xs font-bold transition-all cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5 text-amber-400" />
              <span>Master Admin Password</span>
            </button>
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white text-xs font-bold shadow-md shadow-[#FF3B14]/20 transition-all cursor-pointer active:scale-95"
            >
              <UserPlus className="w-4 h-4" />
              <span>Create Employee ID</span>
            </button>
          </div>
        </div>

        {loadError && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-xs text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{loadError}</span>
          </div>
        )}

        <div className="p-3 bg-sky-500/10 border border-sky-500/30 rounded-2xl text-xs text-sky-200">
          Staff sign in at <code className="font-mono text-white">/admin/login</code> with their <strong>Employee ID</strong> (e.g. EMP-101)
          and password. Staff cannot open Staff &amp; Roles, API Integrations or Settings; money pages are limited to
          Finance / Operations Managers.
        </div>

        {legacyCount > 0 && (
          <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-xs text-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>{legacyCount} old staff record(s) found in this browser (they could never sign in). Move them to Firebase so they can log in.</span>
            <button
              type="button"
              disabled={busy}
              onClick={handleImportLegacy}
              className="px-3 py-1.5 rounded-lg bg-amber-500 text-neutral-950 font-black disabled:opacity-50 cursor-pointer"
            >
              {busy ? 'Moving...' : 'Move to Firebase'}
            </button>
          </div>
        )}

        {/* Super Admin Primary Card */}
        <div className="bg-gradient-to-r from-neutral-900 via-neutral-900/90 to-neutral-950 border border-neutral-800 rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-orange-500/10 border border-orange-500/30 flex items-center justify-center text-[#FF3B14] shadow-inner">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-black text-white">Super Administrator (Master Account)</h3>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-extrabold uppercase">
                    Root Authority
                  </span>
                </div>
                <div className="text-xs text-neutral-400 mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>Login: <code className="text-white font-mono">{DEFAULT_MASTER_ADMIN.email}</code></span>
                  <span>•</span>
                  <span>Role: Full Platform Access (All Privileges)</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsMasterPasswordModalOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-neutral-800/80 hover:bg-neutral-800 text-white text-xs font-bold border border-neutral-700/60 transition-colors cursor-pointer self-start sm:self-auto"
            >
              <Lock className="w-3.5 h-3.5 text-orange-400" />
              <span>Change Master Password</span>
            </button>
          </div>
        </div>

        {/* Filters & Search */}
        <div className="bg-neutral-900/60 border border-neutral-800 rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search staff by Employee ID, Name, Phone, or Email..."
              className="w-full pl-10 pr-4 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14] transition-colors"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={roleFilter}
              onChange={e => setRoleFilter(e.target.value)}
              className="w-full sm:w-48 px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#FF3B14]"
            >
              <option value="ALL">All Roles</option>
              <option value="Operations Manager">Operations Manager</option>
              <option value="Dispatcher">Dispatcher</option>
              <option value="Customer Support">Customer Support</option>
              <option value="Finance Manager">Finance Manager</option>
            </select>
          </div>
        </div>

        {/* Employee Table */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl overflow-hidden shadow-2xl">
          {filteredStaff.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-neutral-800/80 text-neutral-500 flex items-center justify-center mx-auto">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-white">No Staff Accounts Created Yet</h3>
              <p className="text-xs text-neutral-400 max-w-sm mx-auto">
                Create dedicated login IDs for dispatchers, order managers, or customer support staff with customized roles.
              </p>
              <button
                type="button"
                onClick={handleOpenAddModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF3B14] text-white text-xs font-bold cursor-pointer hover:bg-[#e03410]"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Create First Employee</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-neutral-800 text-neutral-400 text-[11px] font-bold uppercase tracking-wider bg-neutral-950/50">
                    <th className="py-3 px-4">Employee ID</th>
                    <th className="py-3 px-4">Full Name</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Contact</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Created</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/60">
                  {filteredStaff.map(emp => (
                    <tr key={emp.id} className="hover:bg-neutral-800/30 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-white">
                        <div className="flex items-center gap-1.5">
                          <span>{emp.id}</span>
                          <button
                            type="button"
                            onClick={() => handleCopyCredentials(emp.id)}
                            title="Copy Employee ID"
                            className="text-neutral-500 hover:text-neutral-300 p-1 rounded"
                          >
                            {copiedId === emp.id ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-white">
                        {emp.name}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide border ${
                            (emp.role as string) === 'Super Admin'
                              ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                              : emp.role === 'Operations Manager'
                              ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                              : emp.role === 'Dispatcher'
                              ? 'bg-sky-500/10 text-sky-400 border-sky-500/30'
                              : emp.role === 'Customer Support'
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                              : 'bg-purple-500/10 text-purple-400 border-purple-500/30'
                          }`}
                        >
                          {emp.role}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-neutral-300">
                        <div>{emp.phone}</div>
                        <div className="text-[10px] text-neutral-500">{emp.email || '—'}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            emp.status === 'Active'
                              ? 'bg-emerald-500/10 text-emerald-400'
                              : 'bg-rose-500/10 text-rose-400'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${emp.status === 'Active' ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                          <span>{emp.status}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-neutral-400">
                        {emp.createdAt}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedStaff(emp);
                              setFormError(null);
                              setIsChangePasswordModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white transition-colors cursor-pointer"
                            title="Change Password"
                          >
                            <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(emp)}
                            className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white transition-colors cursor-pointer"
                            title={emp.status === 'Active' ? 'Suspend Employee' : 'Activate Employee'}
                          >
                            {emp.status === 'Active' ? (
                              <UserX className="w-3.5 h-3.5 text-rose-400" />
                            ) : (
                              <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteStaff(emp)}
                            className="p-1.5 rounded-lg bg-neutral-800 hover:bg-rose-950/50 text-neutral-400 hover:text-rose-400 transition-colors cursor-pointer"
                            title="Delete Account"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* CREATE EMPLOYEE MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl max-w-md w-full p-6 space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-[#FF3B14]" />
                <h3 className="text-base font-black text-white">Create Employee Account</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-neutral-500 hover:text-white text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateEmployee} className="space-y-4">
              {formError && (
                <div className="p-2.5 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                  Employee ID
                </label>
                <input
                  type="text"
                  required
                  value={newId}
                  onChange={e => setNewId(e.target.value.toUpperCase())}
                  placeholder="EMP-101"
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  placeholder="e.g. Mahfuzur Rahman"
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                  Designated Role
                </label>
                <select
                  value={newRole}
                  onChange={e => setNewRole(e.target.value as StaffRole)}
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#FF3B14]"
                >
                  <option value="Dispatcher">Dispatcher (Order allocation & Fleet tracking)</option>
                  <option value="Customer Support">Customer Support (Order complaints & Tickets)</option>
                  <option value="Operations Manager">Operations Manager (Daily district throughput)</option>
                  <option value="Finance Manager">Finance Manager (Settlements & Payouts)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={newPhone}
                    onChange={e => setNewPhone(e.target.value)}
                    placeholder="+880 1700-000000"
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={e => setNewEmail(e.target.value)}
                    placeholder="emp@foodio.bd"
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-neutral-300 uppercase">
                    Initial Password (min 6)
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-[10px] text-neutral-400 hover:text-white"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="Enter initial password"
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-neutral-800 text-neutral-300 hover:text-white text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white text-xs font-bold cursor-pointer shadow-md disabled:opacity-50"
                >
                  {busy ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CHANGE EMPLOYEE PASSWORD MODAL */}
      {isChangePasswordModalOpen && selectedStaff && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-black text-white">Change Password</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsChangePasswordModalOpen(false)}
                className="text-neutral-500 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-neutral-400">
              Set new password for <strong className="text-white">{selectedStaff.name}</strong> ({selectedStaff.id}).
            </p>

            <form onSubmit={handleChangeEmployeePassword} className="space-y-3.5">
              {formError && (
                <div className="p-2.5 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  value={targetNewPassword}
                  onChange={e => setTargetNewPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                  Confirm Password
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="Re-type password"
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsChangePasswordModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl bg-neutral-800 text-neutral-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-neutral-950 text-xs font-black disabled:opacity-50"
                >
                  {busy ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREDENTIALS (shown once) */}
      {createdCreds && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-neutral-800">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              <h3 className="text-sm font-black text-white">Login ready for {createdCreds.name}</h3>
            </div>
            <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-2 font-mono text-xs">
              <div className="flex justify-between gap-3"><span className="text-neutral-500">Employee ID</span><span className="text-white font-bold">{createdCreds.id}</span></div>
              <div className="flex justify-between gap-3"><span className="text-neutral-500">Password</span><span className="text-white font-bold break-all">{createdCreds.password}</span></div>
              <div className="flex justify-between gap-3"><span className="text-neutral-500">Sign in at</span><span className="text-white">/admin/login</span></div>
            </div>
            <p className="text-[11px] text-amber-300">
              Copy and send this to the employee now. The password is stored securely and cannot be shown again
              (you can set a new one any time with the key button).
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => handleCopyCredentials(createdCreds.id, createdCreds.password)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-bold cursor-pointer"
              >
                {copiedId === createdCreds.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Copy ID & Password</span>
              </button>
              <button
                type="button"
                onClick={() => setCreatedCreds(null)}
                className="px-4 py-2 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white text-xs font-bold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CHANGE MASTER SUPER ADMIN PASSWORD MODAL */}
      {isMasterPasswordModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#FF3B14]" />
                <h3 className="text-sm font-black text-white">Change Master Admin Password</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsMasterPasswordModalOpen(false)}
                className="text-neutral-500 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-neutral-400">
              Update root password for <strong className="text-white">ahnaf.mahir@usefoodio.com</strong>.
            </p>

            <form onSubmit={handleChangeMasterPassword} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                  New Master Password
                </label>
                <input
                  type="password"
                  required
                  value={masterNewPassword}
                  onChange={e => setMasterNewPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                  Confirm Password
                </label>
                <input
                  type="password"
                  required
                  value={masterConfirmPassword}
                  onChange={e => setMasterConfirmPassword(e.target.value)}
                  placeholder="Re-type password"
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsMasterPasswordModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl bg-neutral-800 text-neutral-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white text-xs font-bold shadow-md"
                >
                  Save Master Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
