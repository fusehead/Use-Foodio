import React, { useState } from 'react';
import { useAdmin } from '../../context/AdminContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ConfirmModal } from '../../components/admin/AdminModals';
import {
  Tag,
  Plus,
  Search,
  Percent,
  DollarSign,
  Truck,
  Calendar,
  Clock,
  Play,
  Pause,
  Trash2,
  X,
  CheckCircle,
} from 'lucide-react';
import { AdminOffer } from '../../types/admin';
import { DashGameAdminCard } from '../../components/admin/DashGameAdminCard';

const todayISO = (plusDays: number) => {
  const d = new Date();
  d.setDate(d.getDate() + plusDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const AdminOffersPage: React.FC = () => {
  const { offers, createOffer, addLaunchOffers, updateOfferStatus, deleteOffer, restaurants } = useAdmin();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modals
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; id: string; title: string }>({
    isOpen: false,
    id: '',
    title: '',
  });

  // Form state for creating offer
  const [formData, setFormData] = useState({
    title: '',
    code: '',
    discountType: 'Percentage' as AdminOffer['discountType'],
    discountAmount: 20,
    minOrder: 300,
    maxDiscount: 150,
    restaurantName: 'Platform-wide',
    startDate: todayISO(0),
    endDate: todayISO(30),
    usageLimit: 500,
    status: 'Active' as AdminOffer['status'],
  });

  const filtered = offers.filter(o => {
    const matchesSearch =
      o.title.toLowerCase().includes(search.toLowerCase()) ||
      o.code.toLowerCase().includes(search.toLowerCase()) ||
      (o.restaurantName || '').toLowerCase().includes(search.toLowerCase());

    const matchesType = typeFilter === 'ALL' || o.discountType === typeFilter;
    const matchesStatus = statusFilter === 'ALL' || o.status === statusFilter;

    return matchesSearch && matchesType && matchesStatus;
  });

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createOffer({
      title: formData.title,
      code: formData.code.toUpperCase().trim(),
      discountType: formData.discountType,
      discountAmount: Number(formData.discountAmount),
      minOrder: Number(formData.minOrder),
      maxDiscount: formData.discountType === 'Percentage' ? Number(formData.maxDiscount) : undefined,
      restaurantName: formData.restaurantName === 'Platform-wide' ? undefined : formData.restaurantName,
      startDate: formData.startDate,
      endDate: formData.endDate,
      usageLimit: Number(formData.usageLimit),
      status: formData.status,
    });
    setIsCreateOpen(false);
    setFormData({
      title: '',
      code: '',
      discountType: 'Percentage',
      discountAmount: 20,
      minOrder: 300,
      maxDiscount: 150,
      restaurantName: 'Platform-wide',
      startDate: todayISO(0),
      endDate: todayISO(30),
      usageLimit: 500,
      status: 'Active',
    });
  };

  const handleToggleStatus = (offer: AdminOffer) => {
    const nextStatus = offer.status === 'Active' ? 'Paused' : 'Active';
    updateOfferStatus(offer.id, nextStatus);
  };

  const handleDeleteConfirm = () => {
    deleteOffer(deleteModal.id);
    setDeleteModal(prev => ({ ...prev, isOpen: false }));
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-black text-white">Campaign Offers & Promo Codes</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FF3B14]/20 text-[#FF3B14] border border-[#FF3B14]/30">
                Growth & Incentives
              </span>
            </div>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Create coupons, discount percentages, free delivery incentives, and restaurant-specific promotions.
            </p>
          </div>

          <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const n = addLaunchOffers();
              alert(n > 0 ? `${n} launch code(s) added and published for customers.` : 'All launch codes are already in the list.');
            }}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-bold transition-all cursor-pointer"
          >
            Add launch codes
          </button>

          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white text-xs font-bold transition-all shadow-md shadow-[#FF3B14]/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Create Promo Offer
          </button>
          </div>
        </div>

        {/* Weekly Dash game (settings stored in Firestore) */}
        <DashGameAdminCard />

        {/* Filters */}
        <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search code, title, restaurant..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
            />
          </div>

          <div>
            <select
              value={typeFilter}
              onChange={e => setTypeFilter(e.target.value)}
              className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
            >
              <option value="ALL">All Discount Types</option>
              <option value="Percentage">Percentage Discount (%)</option>
              <option value="Fixed Amount">Fixed Amount (৳)</option>
              <option value="Free Delivery">Free Delivery</option>
            </select>
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
            >
              <option value="ALL">All Campaign Statuses</option>
              <option value="Active">Active</option>
              <option value="Paused">Paused</option>
              <option value="Expired">Expired</option>
            </select>
          </div>
        </div>

        {/* Offers Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.length === 0 ? (
            <div className="col-span-full bg-neutral-900 border border-neutral-800 rounded-3xl p-12 text-center text-xs text-neutral-500">
              No promotions found matching the active filters.
            </div>
          ) : (
            filtered.map(offer => {
              const isPaused = offer.status === 'Paused';
              const isExpired = offer.status === 'Expired';

              return (
                <div
                  key={offer.id}
                  className={`bg-neutral-900 border rounded-3xl p-5 flex flex-col justify-between transition-all space-y-4 ${
                    isPaused
                      ? 'border-neutral-800 opacity-60'
                      : isExpired
                      ? 'border-neutral-800/40 opacity-40'
                      : 'border-neutral-800 hover:border-neutral-700 shadow-lg'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="p-2 rounded-xl bg-neutral-800 text-orange-400">
                          {offer.discountType === 'Percentage' ? (
                            <Percent className="w-4 h-4" />
                          ) : offer.discountType === 'Free Delivery' ? (
                            <Truck className="w-4 h-4" />
                          ) : (
                            <DollarSign className="w-4 h-4" />
                          )}
                        </span>
                        <div>
                          <span className="font-mono text-sm font-black text-white px-2 py-0.5 rounded bg-black/60 border border-neutral-700">
                            {offer.code}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                          offer.status === 'Active'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            : offer.status === 'Paused'
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                            : 'bg-neutral-800 text-neutral-400 border-neutral-700'
                        }`}
                      >
                        {offer.status}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-white">{offer.title}</h3>
                      <p className="text-xs text-neutral-400 mt-1">
                        {offer.discountType === 'Percentage'
                          ? `${offer.discountAmount}% OFF (Max ৳${offer.maxDiscount || '100'})`
                          : offer.discountType === 'Free Delivery'
                          ? 'Free Courier Delivery (100% discount on rider fee)'
                          : `৳${offer.discountAmount} Flat Discount`}
                      </p>
                    </div>

                    <div className="p-3 bg-neutral-950 rounded-2xl border border-neutral-800/80 text-[11px] space-y-1 text-neutral-400">
                      <div className="flex justify-between">
                        <span>Minimum Order:</span>
                        <strong className="text-white">৳{offer.minOrder}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Scope:</span>
                        <strong className="text-neutral-200">{offer.restaurantName || 'Foodio Platform-Wide'}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Redemptions:</span>
                        <strong className="text-white">
                          {offer.usageCount} / {offer.usageLimit > 0 ? offer.usageLimit : 'unlimited'}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Validity:</span>
                        <span className="text-neutral-500">
                          {offer.startDate} – {offer.endDate}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between pt-2 border-t border-neutral-800/80">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(offer)}
                      className="flex items-center gap-1.5 text-xs font-bold text-neutral-300 hover:text-white transition-colors cursor-pointer"
                    >
                      {offer.status === 'Active' ? (
                        <>
                          <Pause className="w-3.5 h-3.5 text-amber-400" /> Pause
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 text-emerald-400" /> Activate
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteModal({ isOpen: true, id: offer.id, title: offer.title })}
                      className="p-1.5 rounded-lg text-neutral-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Create Offer Modal */}
        {isCreateOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-800">
                <div className="flex items-center gap-2">
                  <Tag className="w-4 h-4 text-[#FF3B14]" />
                  <h3 className="text-sm font-bold text-white">Create Platform Promotion</h3>
                </div>
                <button type="button" onClick={() => setIsCreateOpen(false)} className="text-neutral-500 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                    Campaign Title
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Bangladesh Food Fest 20% OFF"
                    value={formData.title}
                    onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                      Promo Code
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. FEST20"
                      value={formData.code}
                      onChange={e => setFormData(prev => ({ ...prev, code: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '') }))}
                      className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white font-mono uppercase focus:outline-none focus:border-[#FF3B14]"
                    />
                    <p className="text-[10px] text-neutral-500 mt-1">Each customer can use a code only once. Letters, numbers, - and _ only.</p>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                      Discount Type
                    </label>
                    <select
                      value={formData.discountType}
                      onChange={e => setFormData(prev => ({ ...prev, discountType: e.target.value as any }))}
                      className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                    >
                      <option value="Percentage">Percentage (%)</option>
                      <option value="Fixed Amount">Fixed Amount (৳)</option>
                      <option value="Free Delivery">Free Delivery</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                      Discount Value
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={formData.discountAmount}
                      onChange={e => setFormData(prev => ({ ...prev, discountAmount: Number(e.target.value) }))}
                      className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                      Min Order (৳)
                    </label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={formData.minOrder}
                      onChange={e => setFormData(prev => ({ ...prev, minOrder: Number(e.target.value) }))}
                      className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                      Max Discount (৳)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={formData.maxDiscount}
                      onChange={e => setFormData(prev => ({ ...prev, maxDiscount: Number(e.target.value) }))}
                      className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                      Applicable Restaurant
                    </label>
                    <select
                      value={formData.restaurantName}
                      onChange={e => setFormData(prev => ({ ...prev, restaurantName: e.target.value }))}
                      className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                    >
                      <option value="Platform-wide">Foodio Platform-Wide</option>
                      {restaurants.slice(0, 10).map(r => (
                        <option key={r.id} value={r.name}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                      Usage Limit
                    </label>
                    <input
                      type="number"
                      required
                      min={10}
                      value={formData.usageLimit}
                      onChange={e => setFormData(prev => ({ ...prev, usageLimit: Number(e.target.value) }))}
                      className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                      Start Date
                    </label>
                    <input
                      type="date"
                      required
                      value={formData.startDate}
                      onChange={e => setFormData(prev => ({ ...prev, startDate: e.target.value }))}
                      className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                      End Date
                    </label>
                    <input
                      type="date"
                      required
                      value={formData.endDate}
                      onChange={e => setFormData(prev => ({ ...prev, endDate: e.target.value }))}
                      className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-neutral-800">
                  <button
                    type="button"
                    onClick={() => setIsCreateOpen(false)}
                    className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-bold transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white font-bold transition-colors shadow-md"
                  >
                    Create Promotion
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={deleteModal.isOpen}
        title="Delete Promotion"
        message={`Are you sure you want to permanently delete the promo offer "${deleteModal.title}"?`}
        confirmLabel="Delete Offer"
        confirmVariant="danger"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteModal(prev => ({ ...prev, isOpen: false }))}
      />
    </AdminLayout>
  );
};
