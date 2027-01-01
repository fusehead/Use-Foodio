import { randomPassword } from '../../services/randomPassword';
import { FixDistricts } from '../../components/admin/FixDistricts';
import { AutoPhotos } from '../../components/admin/AutoPhotos';
import { OpenCloseControl } from '../../components/admin/OpenCloseControl';
import { FeaturedRestaurants } from '../../components/admin/FeaturedRestaurants';
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AdminStatusBadge } from '../../components/admin/AdminStatusBadge';
import { ConfirmModal } from '../../components/admin/AdminModals';
import { AddRestaurantModal } from '../../components/admin/AddRestaurantModal';
import {
  Store,
  Search,
  Filter,
  FileCheck2,
  Plus,
  Trash2,
  Sparkles,
  ExternalLink,
  RotateCcw,
  KeyRound,
  Copy,
  Check,
  CheckCircle2,
} from 'lucide-react';
import {
  getMerchantByRestaurantId,
  provisionMerchant,
  setPortalPassword,
  portalErrorMessage,
  MIN_PORTAL_PASSWORD,
  MerchantProfile,
} from '../../services/portalAuth';
import { AdminRestaurant } from '../../types/admin';
import { DistrictOptions } from '../../components/common/DistrictOptions';

export const AdminRestaurantsPage: React.FC = () => {
  const {
    restaurants,
    restaurantApplications,
    deleteRestaurant,
    clearAllRestaurants,
  } = useAdmin();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [areaFilter, setAreaFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [selectedRestForAuth, setSelectedRestForAuth] = useState<AdminRestaurant | null>(null);
  const [merchantPassword, setMerchantPassword] = useState(() => randomPassword());
  // Partner login of the restaurant currently open in the credentials modal (undefined = loading, null = none yet)
  const [merchantAcc, setMerchantAcc] = useState<MerchantProfile | null | undefined>(undefined);
  const [savingMerchant, setSavingMerchant] = useState(false);

  useEffect(() => {
    if (!selectedRestForAuth) {
      setMerchantAcc(undefined);
      return;
    }
    let cancelled = false;
    setMerchantAcc(undefined);
    getMerchantByRestaurantId(selectedRestForAuth.id)
      .then(acc => {
        if (!cancelled) setMerchantAcc(acc);
      })
      .catch(() => {
        if (!cancelled) setMerchantAcc(null);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedRestForAuth]);
  const [copiedRestId, setCopiedRestId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const pendingAppsCount = restaurantApplications.filter(a => a.status === 'Pending').length;

  const filteredRestaurants = restaurants.filter(r => {
    const matchesSearch =
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.ownerName.toLowerCase().includes(search.toLowerCase()) ||
      r.area.toLowerCase().includes(search.toLowerCase());
    const matchesArea = areaFilter === 'ALL' ? true : r.area === areaFilter;
    const matchesStatus = statusFilter === 'ALL' ? true : r.status === statusFilter;

    return matchesSearch && matchesArea && matchesStatus;
  });

  const handleDeleteConfirm = () => {
    if (deleteTargetId) {
      deleteRestaurant(deleteTargetId);
      setDeleteTargetId(null);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <FixDistricts />
        <AutoPhotos />
        <OpenCloseControl />
        <FeaturedRestaurants />

        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-black text-white">Restaurant Partners</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FF3B14]/15 text-[#FF3B14] border border-[#FF3B14]/30">
                {restaurants.length} Live
              </span>
            </div>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Add and manage merchant kitchens, menus, commission rates, and areas across Bangladesh.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setAddModalOpen(true)}
              className="px-4 py-2.5 bg-[#FF3B14] hover:bg-[#e03410] text-white rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-[#FF3B14]/25"
            >
              <Plus className="w-4 h-4" />
              <span>Add Restaurant</span>
            </button>

            <Link
              to="/admin/restaurants/applications"
              className="px-3.5 py-2.5 bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/30 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-sm"
            >
              <FileCheck2 className="w-4 h-4" />
              <span>Applications ({pendingAppsCount})</span>
            </Link>

            {restaurants.length > 0 ? (
              <button
                onClick={() => setConfirmClearOpen(true)}
                title="Wipe all restaurants for clean launch state"
                className="px-3 py-2.5 bg-neutral-800 hover:bg-red-500/10 text-neutral-400 hover:text-red-400 border border-neutral-700/80 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Clear Catalog</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* Filters */}
        <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search restaurant, owner, or area..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
            />
          </div>

          <div>
            <select
              value={areaFilter}
              onChange={e => setAreaFilter(e.target.value)}
              className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
            >
              <option value="ALL">All Service Areas</option>
              <DistrictOptions />
            </select>
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
            >
              <option value="ALL">All Operational Statuses</option>
              <option value="Active">Active</option>
              <option value="Pending">Pending Review</option>
              <option value="Suspended">Suspended</option>
              <option value="Closed">Closed</option>
            </select>
          </div>
        </div>

        {/* Table or Launch-Ready Empty State */}
        {filteredRestaurants.length > 0 ? (
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-neutral-300">
                <thead className="bg-neutral-950/80 text-[10px] font-bold uppercase tracking-wider text-neutral-400 border-b border-neutral-800">
                  <tr>
                    <th className="py-3 px-4">Restaurant</th>
                    <th className="py-3 px-4">Owner</th>
                    <th className="py-3 px-4">Area</th>
                    <th className="py-3 px-4">Rating</th>
                    <th className="py-3 px-4">Orders</th>
                    <th className="py-3 px-4">Revenue</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/80">
                  {filteredRestaurants.map(rest => (
                    <tr key={rest.id} className="hover:bg-neutral-800/40 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img loading="lazy" decoding="async"
                            src={rest.image}
                            alt={rest.name}
                            className="w-10 h-10 rounded-xl object-cover shrink-0 border border-neutral-800"
                          />
                          <div>
                            <Link
                              to={`/admin/restaurants/${rest.id}`}
                              className="font-bold text-white hover:text-orange-400"
                            >
                              {rest.name}
                            </Link>
                            <p className="text-[11px] text-neutral-500 font-mono">{rest.phone}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-white">{rest.ownerName}</td>
                      <td className="py-3.5 px-4 text-neutral-400">{rest.area}</td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-amber-400">★ {rest.rating}</span>
                        <span className="text-[10px] text-neutral-500 ml-1">({rest.reviewsCount})</span>
                      </td>
                      <td className="py-3.5 px-4 font-mono">{rest.totalOrders}</td>
                      <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">
                        ৳{rest.totalRevenue.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4">
                        <AdminStatusBadge status={rest.status} />
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedRestForAuth(rest);
                              setMerchantPassword(randomPassword());
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
                            title="Manage Partner Login Credentials"
                          >
                            <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                            <span>Login ID</span>
                          </button>
                          <Link
                            to={`/admin/restaurants/${rest.id}`}
                            className="px-2.5 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white rounded-lg text-xs font-bold transition-colors"
                          >
                            Manage Menu
                          </Link>
                          <button
                            onClick={() => setDeleteTargetId(rest.id)}
                            title="Delete Restaurant"
                            className="p-1.5 bg-neutral-800 hover:bg-red-500/20 text-neutral-400 hover:text-red-400 rounded-lg transition-colors cursor-pointer"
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
          </div>
        ) : (
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-10 sm:p-14 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-[#FF3B14]/10 border border-[#FF3B14]/20 flex items-center justify-center mx-auto text-[#FF3B14]">
              <Store className="w-8 h-8" />
            </div>

            <div className="max-w-md mx-auto space-y-1.5">
              <h3 className="text-lg sm:text-xl font-black text-white">
                {search || areaFilter !== 'ALL' || statusFilter !== 'ALL'
                  ? 'No matching restaurants found'
                  : 'Launch-Ready: No Restaurants Yet'}
              </h3>
              <p className="text-xs text-neutral-400 leading-relaxed">
                {search || areaFilter !== 'ALL' || statusFilter !== 'ALL'
                  ? 'Try clearing your search query or area filters to see all restaurants.'
                  : 'Add your real Bangladesh restaurants here and create their food menus. Onboard your real Bangladesh restaurants and create their custom food menus.'}
              </p>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={() => setAddModalOpen(true)}
                className="px-5 py-2.5 bg-[#FF3B14] hover:bg-[#e03410] text-white text-xs font-bold rounded-xl shadow-lg shadow-[#FF3B14]/25 flex items-center gap-2 cursor-pointer transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Add Your First Restaurant</span>
              </button>

            </div>
          </div>
        )}
      </div>

      {/* Add Restaurant Modal */}
      <AddRestaurantModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSuccess={id => navigate(`/admin/restaurants/${id}`)}
      />

      {/* Delete Restaurant Confirmation */}
      <ConfirmModal
        isOpen={Boolean(deleteTargetId)}
        title="Delete Restaurant"
        message="Are you sure you want to remove this restaurant? All associated menu items will also be removed from the platform."
        confirmLabel="Yes, Delete Restaurant"
        confirmVariant="danger"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTargetId(null)}
      />

      {/* Clear All Catalog Confirmation */}
      <ConfirmModal
        isOpen={confirmClearOpen}
        title="Clear All Restaurants"
        message="This will reset the entire restaurant catalog to an empty launch slate. You can re-add real restaurants anytime."
        confirmLabel="Wipe Catalog Clean"
        confirmVariant="danger"
        onConfirm={() => {
          clearAllRestaurants();
          setConfirmClearOpen(false);
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />

      {/* Merchant Credentials & Password Modal */}
      {selectedRestForAuth && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white">Merchant Portal Credentials</h3>
                  <p className="text-[11px] text-neutral-400">{selectedRestForAuth.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRestForAuth(null)}
                className="text-neutral-500 hover:text-white font-bold p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            {/* Portal Link & ID card */}
            <div className="bg-neutral-950 border border-neutral-800/80 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-neutral-400">Portal Login URL:</span>
                <Link
                  to="/partner/login"
                  target="_blank"
                  className="text-orange-400 hover:underline flex items-center gap-1 font-mono text-[11px]"
                >
                  <span>/partner/login</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-neutral-400">Restaurant Login ID:</span>
                <span className="font-mono text-white font-bold bg-neutral-900 px-2 py-0.5 rounded border border-neutral-800">
                  {merchantAcc?.loginId || `REST-${selectedRestForAuth.id}`}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-neutral-400">Owner Phone (Alt Login):</span>
                <span className="font-mono text-neutral-300">
                  {selectedRestForAuth.phone || 'N/A'}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-neutral-400">Portal login:</span>
                <span className="font-bold bg-neutral-900 px-2 py-0.5 rounded border border-neutral-800 text-neutral-300">
                  {merchantAcc === undefined ? 'Checking…' : merchantAcc ? `Active in Firebase (${merchantAcc.status})` : 'Not created yet'}
                </span>
              </div>
              <p className="text-[10px] text-neutral-500">
                Passwords are stored securely by Firebase and cannot be viewed. Set a new one below and share it with the owner.
              </p>
            </div>

            {/* Change Password Form */}
            <form
              onSubmit={async e => {
                e.preventDefault();
                if (savingMerchant) return;
                if (merchantPassword.trim().length < MIN_PORTAL_PASSWORD) {
                  showToast(`Password must be at least ${MIN_PORTAL_PASSWORD} characters.`);
                  return;
                }
                setSavingMerchant(true);
                try {
                  if (merchantAcc) {
                    await setPortalPassword('partner', merchantAcc, merchantPassword.trim());
                  } else {
                    await provisionMerchant({
                      id: `REST-${selectedRestForAuth.id}`,
                      restaurantId: selectedRestForAuth.id,
                      restaurantName: selectedRestForAuth.name,
                      ownerName: selectedRestForAuth.ownerName || 'Restaurant Owner',
                      phone: selectedRestForAuth.phone,
                      email: selectedRestForAuth.email || `${selectedRestForAuth.id}@partner.foodio.bd`,
                      loginId: `REST-${selectedRestForAuth.id}`,
                      password: merchantPassword.trim(),
                      status: 'Active',
                    });
                  }
                  showToast(`Password updated for ${selectedRestForAuth.name}`);
                  setSelectedRestForAuth(null);
                } catch (err) {
                  showToast(portalErrorMessage(err));
                } finally {
                  setSavingMerchant(false);
                }
              }}
              className="space-y-3.5"
            >
              <div>
                <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                  Set New Portal Password
                </label>
                <input
                  type="text"
                  required
                  minLength={MIN_PORTAL_PASSWORD}
                  value={merchantPassword}
                  onChange={e => setMerchantPassword(e.target.value)}
                  placeholder={`Min ${MIN_PORTAL_PASSWORD} characters (e.g. rest2026)`}
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-[#FF3B14]"
                />
                <p className="text-[10px] text-neutral-500 mt-1">
                  The restaurant owner can use either their Login ID or Phone number with this password to log in.
                </p>
              </div>

              <div className="pt-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const loginId = merchantAcc?.loginId || `REST-${selectedRestForAuth.id}`;
                    const pass = merchantPassword;
                    const text = `🍽 Foodio Merchant Portal Access\nRestaurant: ${selectedRestForAuth.name}\nURL: ${window.location.origin}/partner/login\nLogin ID: ${loginId}\nAlt Login (Phone): ${selectedRestForAuth.phone}\nPassword: ${pass}`;
                    navigator.clipboard.writeText(text);
                    setCopiedRestId(selectedRestForAuth.id);
                    showToast('Merchant credentials copied to clipboard');
                    setTimeout(() => setCopiedRestId(null), 2500);
                  }}
                  className="px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedRestId === selectedRestForAuth.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-neutral-400" />
                      <span>Copy Credentials</span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedRestForAuth(null)}
                    className="px-3 py-2 rounded-xl bg-neutral-800 text-neutral-300 text-xs font-semibold"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={savingMerchant}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-neutral-950 text-xs font-black shadow-md cursor-pointer disabled:opacity-60"
                  >
                    {savingMerchant ? 'Saving…' : 'Save Password'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Floating Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-neutral-900 border border-emerald-500/30 text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="text-xs font-bold">{toastMsg}</span>
        </div>
      )}
    </AdminLayout>
  );
};
