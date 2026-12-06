import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AdminStatusBadge } from '../../components/admin/AdminStatusBadge';
import { ConfirmModal, RejectReasonModal } from '../../components/admin/AdminModals';
import { AddMenuItemModal } from '../../components/admin/AddMenuItemModal';
import { ImportMenuCsvModal } from '../../components/admin/ImportMenuCsvModal';
import { MenuItem } from '../../types';
import { compressLogoFile, compressImageFile } from '../../utils/imageUpload';
import {
  ArrowLeft,
  Store,
  MapPin,
  Phone,
  Mail,
  Clock,
  DollarSign,
  Star,
  ShieldCheck,
  Plus,
  Trash2,
  Edit2,
  Utensils,
  ExternalLink,
  Flame,
  CheckCircle2,
  FileSpreadsheet,
  Layers,
} from 'lucide-react';

export const AdminRestaurantDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const {
    getRestaurantById,
    updateRestaurantStatus,
    getRestaurantMenu,
    deleteMenuItem,
    deleteRestaurant,
    updateRestaurant,
    mergeMenuSizes,
  } = useAdmin();
  const [sizeMsg, setSizeMsg] = useState('');
  const [logoMsg, setLogoMsg] = useState('');

  const handleLogoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !id) return;
    try {
      const res = await compressLogoFile(file, 400, 400, 120);
      updateRestaurant(id, { logo: res.dataUrl });
      setLogoMsg('Logo updated.');
    } catch (err: any) {
      setLogoMsg(err?.message || 'Could not upload logo.');
    }
    setTimeout(() => setLogoMsg(''), 3500);
  };

  const [coverMsg, setCoverMsg] = useState('');

  const handleCoverPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !id) return;
    try {
      setCoverMsg('Optimizing photo...');
      const res = await compressImageFile(file, 900, 600, 0.8);
      updateRestaurant(id, { image: res.dataUrl });
      setCoverMsg(`Cover photo updated (${res.sizeKb} KB).`);
    } catch (err: any) {
      setCoverMsg(err?.message || 'Could not upload cover photo.');
    }
    setTimeout(() => setCoverMsg(''), 3500);
  };

  const handleLogoRemove = () => {
    if (!id) return;
    updateRestaurant(id, { logo: '' });
    setLogoMsg('Logo removed (restaurant photo will be shown).');
    setTimeout(() => setLogoMsg(''), 3500);
  };
  const navigate = useNavigate();

  const restaurant = id ? getRestaurantById(id) : undefined;
  const menuItems = id ? getRestaurantMenu(id) : [];

  const [suspendModalOpen, setSuspendModalOpen] = useState(false);
  const [reactivateModalOpen, setReactivateModalOpen] = useState(false);
  const [deleteRestModalOpen, setDeleteRestModalOpen] = useState(false);

  // Menu item modal state
  const [menuModalOpen, setMenuModalOpen] = useState(false);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [deleteItemTarget, setDeleteItemTarget] = useState<MenuItem | null>(null);

  if (!restaurant) {
    return (
      <AdminLayout>
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-10 text-center space-y-4">
          <Store className="w-10 h-10 text-neutral-500 mx-auto" />
          <h2 className="text-lg font-bold text-white">Restaurant Not Found</h2>
          <p className="text-xs text-neutral-400">ID "{id}" does not exist in partner catalog.</p>
          <Link
            to="/admin/restaurants"
            className="inline-flex px-4 py-2 bg-neutral-800 hover:bg-neutral-700 text-white rounded-xl text-xs font-bold"
          >
            &larr; Back to Restaurants
          </Link>
        </div>
      </AdminLayout>
    );
  }

  const handleDeleteRestaurant = () => {
    deleteRestaurant(restaurant.id);
    navigate('/admin/restaurants');
  };

  const handleDeleteItemConfirm = () => {
    if (deleteItemTarget && id) {
      deleteMenuItem(id, deleteItemTarget.id);
      setDeleteItemTarget(null);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Back Link & Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <Link
            to="/admin/restaurants"
            className="inline-flex items-center gap-2 text-xs font-bold text-neutral-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Restaurants</span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to={`/restaurants/${restaurant.id}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-bold text-neutral-200 hover:text-white transition-colors"
            >
              <span>View Customer Page</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <AdminStatusBadge status={restaurant.status} size="md" />
            <AdminStatusBadge status={restaurant.verificationStatus} size="md" />
          </div>
        </div>

        {/* HERO PROFILE CARD */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div className="flex flex-col items-center gap-2 shrink-0">
              <img loading="lazy" decoding="async"
                src={restaurant.logo || restaurant.image}
                alt={restaurant.name}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl object-cover border-2 border-neutral-700 shadow-xl bg-white"
              />
              <div className="flex items-center gap-1.5 text-[11px] font-bold">
                <label className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white cursor-pointer">
                  {restaurant.logo ? 'Change logo' : 'Upload logo'}
                  <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleLogoPick} />
                </label>
                {restaurant.logo && (
                  <button type="button" onClick={handleLogoRemove} className="px-2 py-1 rounded-lg bg-neutral-800 hover:bg-rose-600/80 text-neutral-300 cursor-pointer">
                    Remove
                  </button>
                )}
              </div>
              {logoMsg && <span className="text-[11px] text-emerald-400 max-w-[160px] text-center">{logoMsg}</span>}
              <label className="px-2.5 py-1 rounded-lg bg-[#FF3B14] hover:bg-[#e63510] text-white text-[11px] font-bold cursor-pointer">
                Change cover photo
                <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleCoverPick} />
              </label>
              {coverMsg && <span className="text-[11px] text-emerald-400 max-w-[160px] text-center">{coverMsg}</span>}
            </div>
            <div className="space-y-2 flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl sm:text-3xl font-black text-white">{restaurant.name}</h1>
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-neutral-800 text-neutral-400 font-bold">
                  {restaurant.id}
                </span>
              </div>

              <p className="text-xs text-neutral-400 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#FF3B14]" />
                <span>
                  {restaurant.address} • {restaurant.area}
                </span>
              </p>

              <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-300 pt-1">
                <span className="flex items-center gap-1 font-bold text-amber-400">
                  <Star className="w-3.5 h-3.5 fill-amber-400" />
                  <span>{restaurant.rating}</span>
                  <span className="text-neutral-500 font-normal">({restaurant.reviewsCount} reviews)</span>
                </span>
                <span>•</span>
                <span>
                  Total Orders: <strong className="text-white">{restaurant.totalOrders}</strong>
                </span>
                <span>•</span>
                <span>
                  Revenue:{' '}
                  <strong className="text-emerald-400">
                    ৳{restaurant.totalRevenue.toLocaleString()}
                  </strong>
                </span>
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap sm:flex-col gap-2 w-full sm:w-auto">
              {restaurant.status === 'Active' ? (
                <button
                  type="button"
                  onClick={() => setSuspendModalOpen(true)}
                  className="px-4 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Suspend Partner
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setReactivateModalOpen(true)}
                  className="px-4 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Reactivate Restaurant
                </button>
              )}

              <button
                type="button"
                onClick={() => setDeleteRestModalOpen(true)}
                className="px-3.5 py-2 bg-neutral-800 hover:bg-red-500/20 text-neutral-400 hover:text-red-400 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>

        {/* 2-COLUMN DETAILS */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Owner & Contact Information */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-4">
            <h2 className="text-xs font-bold text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
              <Store className="w-4 h-4 text-orange-400" />
              <span>Merchant Ownership & Contact</span>
            </h2>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 flex items-center justify-between">
                <span className="text-neutral-500">Owner Name:</span>
                <span className="text-white font-bold">{restaurant.ownerName}</span>
              </div>
              <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 flex items-center justify-between">
                <span className="text-neutral-500">Contact Phone:</span>
                <span className="text-white font-mono font-bold">{restaurant.phone}</span>
              </div>
              <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 flex items-center justify-between">
                <span className="text-neutral-500">Email Address:</span>
                <span className="text-white font-mono">{restaurant.email}</span>
              </div>
              <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 flex items-center justify-between">
                <span className="text-neutral-500">Opening Hours:</span>
                <span className="text-white font-bold">{restaurant.openingHours}</span>
              </div>
            </div>
          </div>

          {/* Commercial & Settlement Config */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-4">
            <h2 className="text-xs font-bold text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-emerald-400" />
              <span>Commercial & Settlement Profile</span>
            </h2>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 flex items-center justify-between">
                <span className="text-neutral-500">Platform Commission Rate:</span>
                <span className="text-emerald-400 font-black">{restaurant.commissionRate}%</span>
              </div>
              <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 flex items-center justify-between">
                <span className="text-neutral-500">Settlement Method:</span>
                <span className="text-white font-bold">{restaurant.payoutMethod}</span>
              </div>
              <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 flex items-center justify-between">
                <span className="text-neutral-500">Registered Account:</span>
                <span className="text-white font-mono">{restaurant.payoutAccount}</span>
              </div>
              <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 flex items-center justify-between">
                <span className="text-neutral-500">Onboarding Date:</span>
                <span className="text-white">{restaurant.joinedDate}</span>
              </div>
            </div>
          </div>
        </div>

        {/* MENU ITEMS & DISH MANAGEMENT (CORE REQUEST) */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-neutral-800">
            <div>
              <div className="flex items-center gap-2">
                <Utensils className="w-5 h-5 text-[#FF3B14]" />
                <h2 className="text-lg font-black text-white">Food Menu & Dishes</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FF3B14]/15 text-[#FF3B14] border border-[#FF3B14]/30">
                  {menuItems.length} Dishes
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-1">
                Add, edit prices, update descriptions, and manage categories for this restaurant.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const n = id ? mergeMenuSizes(id) : 0;
                  setSizeMsg(
                    n > 0
                      ? `${n} size rows merged into dishes with sizes.`
                      : 'No dishes named like "Pizza (8")", "Pizza (10")" found to group.'
                  );
                  setTimeout(() => setSizeMsg(''), 5000);
                }}
                title='Merge dishes like "BBQ Pizza (8")" and "BBQ Pizza (10")" into one dish with a size selector'
                className="px-4 py-2.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-100 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer border border-neutral-700"
              >
                <Layers className="w-4 h-4 text-sky-400" />
                <span>Group sizes</span>
              </button>
              <button
                type="button"
                onClick={() => setCsvModalOpen(true)}
                className="px-4 py-2.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-100 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer border border-neutral-700"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                <span>Import CSV</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingItem(null);
                  setMenuModalOpen(true);
                }}
                className="px-4 py-2.5 bg-[#FF3B14] hover:bg-[#e03410] text-white rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer shadow-md shadow-[#FF3B14]/25"
              >
                <Plus className="w-4 h-4" />
                <span>Add Dish / Menu Item</span>
              </button>
            </div>
          </div>

          {menuItems.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {menuItems.map(item => (
                <div
                  key={item.id}
                  className="bg-neutral-950 border border-neutral-800/90 rounded-2xl p-4 flex flex-col justify-between hover:border-neutral-700 transition-all group"
                >
                  <div className="flex gap-3">
                    <img loading="lazy" decoding="async"
                      src={item.image}
                      alt={item.name}
                      className="w-18 h-18 rounded-xl object-cover shrink-0 border border-neutral-800"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] uppercase font-bold text-neutral-500 tracking-wider">
                          {item.category}
                        </span>
                        <div className="flex items-center gap-1">
                          {item.popular && (
                            <span className="text-[9px] bg-amber-500/10 text-amber-400 px-1.5 py-0.5 rounded font-bold">
                              ★ Popular
                            </span>
                          )}
                          {item.spicy && (
                            <span className="text-[9px] bg-red-500/10 text-red-400 px-1.5 py-0.5 rounded font-bold">
                              🌶 Spicy
                            </span>
                          )}
                        </div>
                      </div>

                      <h4 className="text-sm font-bold text-white group-hover:text-orange-400 transition-colors line-clamp-1">
                        {item.name}
                      </h4>
                      <p className="text-[11px] text-neutral-400 line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 mt-3 border-t border-neutral-900 text-xs">
                    <div className="flex flex-col min-w-0">
                    <span className="text-base font-black text-emerald-400">
                      {item.variants && item.variants.length > 0 && (
                        <span className="text-[10px] font-bold text-neutral-500 mr-1">from</span>
                      )}
                      ৳{item.price}
                    </span>
                    {item.variants && item.variants.length > 0 && (
                      <span className="text-[10px] font-semibold text-neutral-400">
                        {item.variants.map(v => `${v.label} ৳${v.price}`).join(' · ')}
                      </span>
                    )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingItem(item);
                          setMenuModalOpen(true);
                        }}
                        className="px-2.5 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
                      >
                        <Edit2 className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteItemTarget(item)}
                        className="p-1 bg-neutral-800 hover:bg-red-500/20 text-neutral-400 hover:text-red-400 rounded-lg transition-colors cursor-pointer"
                        title="Delete Dish"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-neutral-950/60 rounded-2xl border border-dashed border-neutral-800 space-y-3">
              <Utensils className="w-8 h-8 text-neutral-600 mx-auto" />
              <div className="max-w-xs mx-auto">
                <h4 className="text-sm font-bold text-white">No dishes added yet</h4>
                <p className="text-xs text-neutral-400 mt-1">
                  Start creating the menu so customers can browse and order from {restaurant.name}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingItem(null);
                  setMenuModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#FF3B14] hover:bg-[#e03410] text-white text-xs font-bold rounded-xl shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add First Dish</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Menu Item Modal */}
      <AddMenuItemModal
        isOpen={menuModalOpen}
        restaurantId={restaurant.id}
        restaurantName={restaurant.name}
        initialItem={editingItem}
        onClose={() => {
          setMenuModalOpen(false);
          setEditingItem(null);
        }}
      />

      {/* Import menu from CSV */}
      <ImportMenuCsvModal
        isOpen={csvModalOpen}
        restaurantId={restaurant.id}
        restaurantName={restaurant.name}
        existingItems={menuItems}
        onClose={() => setCsvModalOpen(false)}
      />

      {/* Delete Menu Item Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(deleteItemTarget)}
        title="Delete Menu Item"
        message={`Are you sure you want to remove "${deleteItemTarget?.name}" from ${restaurant.name}'s menu?`}
        confirmLabel="Yes, Delete Dish"
        confirmVariant="danger"
        onConfirm={handleDeleteItemConfirm}
        onCancel={() => setDeleteItemTarget(null)}
      />

      {/* Delete Restaurant Modal */}
      <ConfirmModal
        isOpen={deleteRestModalOpen}
        title="Delete Restaurant"
        message={`Are you sure you want to permanently delete "${restaurant.name}"? This action cannot be undone.`}
        confirmLabel="Yes, Delete Restaurant"
        confirmVariant="danger"
        onConfirm={handleDeleteRestaurant}
        onCancel={() => setDeleteRestModalOpen(false)}
      />

      {/* Suspend Reason Modal */}
      <RejectReasonModal
        isOpen={suspendModalOpen}
        title="Suspend Restaurant Kitchen"
        entityName={restaurant.name}
        onReject={reason => {
          updateRestaurantStatus(restaurant.id, 'Suspended', reason);
          setSuspendModalOpen(false);
        }}
        onCancel={() => setSuspendModalOpen(false)}
      />

      {/* Reactivate Confirm Modal */}
      <ConfirmModal
        isOpen={reactivateModalOpen}
        title="Reactivate Restaurant Partner"
        message={`Are you sure you want to reactivate ${restaurant.name}? Their kitchen will become discoverable to customers in Bangladesh immediately.`}
        confirmLabel="Reactivate Partner"
        confirmVariant="primary"
        onConfirm={() => {
          updateRestaurantStatus(restaurant.id, 'Active');
          setReactivateModalOpen(false);
        }}
        onCancel={() => setReactivateModalOpen(false)}
      />
    </AdminLayout>
  );
};
