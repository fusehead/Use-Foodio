import { LAUNCH_DISTRICTS } from '../../data/bangladeshLocations';
import React, { useState } from 'react';
import { AccountLayout } from '../../components/account/AccountLayout';
import { useAuth } from '../../context/AuthContext';
import { useLocation } from '../../context/LocationContext';
import { Address } from '../../types';
import { AddressPinPicker } from '../../components/maps/AddressPinPicker';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { EmptyState } from '../../components/common/EmptyState';
import { DistrictOptions } from '../../components/common/DistrictOptions';
import {
  MapPin,
  Home,
  Briefcase,
  Plus,
  Trash2,
  Edit2,
  CheckCircle2,
  Phone,
} from 'lucide-react';

export const AddressesPage: React.FC = () => {
  const { addresses, addAddress, updateAddress, deleteAddress, setDefaultAddress, user } = useAuth();
  const { availableLocations } = useLocation();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);

  const [formData, setFormData] = useState<{
    label: 'Home' | 'Work' | 'Other';
    name: string;
    phone: string;
    area: string;
    address: string;
    instructions: string;
    isDefault: boolean;
    lat?: number;
    lng?: number;
  }>({
    label: 'Home',
    name: user?.name || '',
    phone: user?.phone || '',
    area: LAUNCH_DISTRICTS[0],
    address: '',
    instructions: '',
    isDefault: false,
  });

  const handleOpenAdd = () => {
    setEditingAddress(null);
    setFormData({
      label: 'Home',
      name: user?.name || '',
      phone: user?.phone || '',
      area: LAUNCH_DISTRICTS[0],
      address: '',
      instructions: '',
      isDefault: addresses.length === 0,
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (addr: Address) => {
    setEditingAddress(addr);
    setFormData({
      label: addr.label,
      name: addr.name,
      phone: addr.phone,
      area: addr.area,
      address: addr.address,
      instructions: addr.instructions || '',
      isDefault: !!addr.isDefault,
      lat: addr.lat,
      lng: addr.lng,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.phone || !formData.address) return;

    if (editingAddress) {
      updateAddress(editingAddress.id, formData);
    } else {
      addAddress(formData);
    }
    setModalOpen(false);
  };

  return (
    <AccountLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111418] tracking-tight">
              Saved Addresses
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-neutral-500">
              Manage delivery addresses for effortless ordering across Bangladesh.
            </p>
          </div>

          <Button
            variant="primary"
            size="sm"
            icon={<Plus className="w-4 h-4" />}
            onClick={handleOpenAdd}
          >
            Add New Address
          </Button>
        </div>

        {/* Addresses Grid */}
        {addresses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {addresses.map(addr => (
              <div
                key={addr.id}
                className={`bg-white rounded-3xl p-6 border transition-all relative flex flex-col justify-between ${
                  addr.isDefault
                    ? 'border-[#FF3B14] ring-2 ring-orange-100 shadow-sm'
                    : 'border-neutral-200/90 hover:border-neutral-300 shadow-xs'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-orange-50 text-[#FF3B14] flex items-center justify-center">
                        {addr.label === 'Home' ? (
                          <Home className="w-4 h-4" />
                        ) : addr.label === 'Work' ? (
                          <Briefcase className="w-4 h-4" />
                        ) : (
                          <MapPin className="w-4 h-4" />
                        )}
                      </div>
                      <span className="font-bold text-sm text-neutral-900">{addr.label}</span>
                    </div>

                    {addr.isDefault && (
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/60">
                        Default
                      </span>
                    )}
                  </div>

                  <h3 className="font-bold text-sm text-neutral-900">{addr.name}</h3>
                  <p className="text-xs text-neutral-600 mt-1 leading-relaxed">
                    {addr.address}, {addr.area}, Bangladesh{typeof addr.lat === 'number' ? ' · 📍 Pinned' : ''}
                  </p>

                  <div className="flex items-center gap-1.5 text-xs text-neutral-400 mt-2">
                    <Phone className="w-3.5 h-3.5" />
                    <span>{addr.phone}</span>
                  </div>

                  {addr.instructions && (
                    <div className="mt-3 p-2.5 rounded-xl bg-neutral-50 text-[11px] text-neutral-500 italic">
                      Note: "{addr.instructions}"
                    </div>
                  )}
                </div>

                {/* Card Actions */}
                <div className="mt-6 pt-3 border-t border-neutral-100 flex items-center justify-between text-xs">
                  <div>
                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => setDefaultAddress(addr.id)}
                        className="text-[#FF3B14] font-semibold hover:underline cursor-pointer"
                      >
                        Set as Default
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(addr)}
                      className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 transition-colors cursor-pointer"
                      title="Edit address"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteAddress(addr.id)}
                      className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Delete address"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            type="filter"
            title="No saved addresses"
            description="Add your home, office or dorm address for quick 1-tap checkout."
            actionText="Add New Address"
            onAction={handleOpenAdd}
          />
        )}
      </div>

      {/* Add / Edit Address Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingAddress ? 'Edit Address' : 'Add New Address'}
        subtitle="Saved to your Foodio account for instant delivery"
        maxWidth="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {/* Label selector */}
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Address Label *
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['Home', 'Work', 'Other'] as const).map(l => (
                <button
                  type="button"
                  key={l}
                  onClick={() => setFormData({ ...formData, label: l })}
                  className={`py-2 px-3 text-xs font-bold rounded-xl border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    formData.label === l
                      ? 'border-[#FF3B14] bg-orange-50 text-[#FF3B14]'
                      : 'border-neutral-200 text-neutral-600 hover:border-neutral-300'
                  }`}
                >
                  {l === 'Home' && <Home className="w-3.5 h-3.5" />}
                  {l === 'Work' && <Briefcase className="w-3.5 h-3.5" />}
                  {l === 'Other' && <MapPin className="w-3.5 h-3.5" />}
                  <span>{l}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Contact Name *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Phone Number *
              </label>
              <input
                type="tel"
                required
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Area in Bangladesh *
              </label>
              <select
                value={formData.area}
                onChange={e => setFormData({ ...formData, area: e.target.value, lat: undefined, lng: undefined })}
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#FF3B14]"
              >
                <DistrictOptions />
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Street / House / Floor *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. House 12, Road 4"
                value={formData.address}
                onChange={e => setFormData({ ...formData, address: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Pin this address on the map (recommended)
            </label>
            <AddressPinPicker
              district={formData.area}
              value={typeof formData.lat === 'number' && typeof formData.lng === 'number' ? { lat: formData.lat, lng: formData.lng } : null}
              onChange={p => setFormData(f => ({ ...f, lat: p.lat, lng: p.lng }))}
            />
            <p className="mt-1.5 text-[11px] text-neutral-500">
              {typeof formData.lat === 'number'
                ? 'Pinned. We will use this spot to check delivery range and guide the rider.'
                : 'With a pin, checkout can check delivery range for you and the rider finds you faster.'}
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Rider Instructions (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Near the central mosque, beside the pharmacy..."
              value={formData.instructions}
              onChange={e => setFormData({ ...formData, instructions: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14]"
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={formData.isDefault}
              onChange={e => setFormData({ ...formData, isDefault: e.target.checked })}
              className="w-4 h-4 text-[#FF3B14] rounded border-neutral-300 accent-[#FF3B14]"
            />
            <span className="text-xs text-neutral-700 font-medium">
              Set as my default delivery address
            </span>
          </label>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="md">
              Save Address
            </Button>
          </div>
        </form>
      </Modal>
    </AccountLayout>
  );
};
