import React, { useState } from 'react';
import { useAdmin } from '../../context/AdminContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ConfirmModal } from '../../components/admin/AdminModals';
import {
  Grid,
  Plus,
  Search,
  Edit2,
  Trash2,
  Check,
  X,
  Store,
  UtensilsCrossed,
  Layers,
  ArrowUpDown,
} from 'lucide-react';
import { AdminCategory } from '../../types/admin';

export const AdminCategoriesPage: React.FC = () => {
  const { categories, addCategory, updateCategory, deleteCategory } = useAdmin();

  const [search, setSearch] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<AdminCategory | null>(null);
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; id: string; name: string }>({
    isOpen: false,
    id: '',
    name: '',
  });

  const [newCat, setNewCat] = useState({
    name: '',
    banglaName: '',
    icon: '🍔',
    isActive: true,
  });

  const filtered = categories.filter(
    c =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.banglaName.includes(search)
  );

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCat.name.trim()) return;

    addCategory({
      name: newCat.name.trim(),
      banglaName: newCat.banglaName.trim() || newCat.name.trim(),
      icon: newCat.icon || '🍽️',
      restaurantsCount: 12,
      itemsCount: 45,
      isActive: newCat.isActive,
      displayOrder: categories.length + 1,
    });

    setNewCat({ name: '', banglaName: '', icon: '🍔', isActive: true });
    setIsAddOpen(false);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;

    updateCategory(editingCategory.id, {
      name: editingCategory.name,
      banglaName: editingCategory.banglaName,
      icon: editingCategory.icon,
      isActive: editingCategory.isActive,
    });
    setEditingCategory(null);
  };

  const handleToggleActive = (cat: AdminCategory) => {
    updateCategory(cat.id, { isActive: !cat.isActive });
  };

  const handleDeleteConfirm = () => {
    deleteCategory(deleteModal.id);
    setDeleteModal(prev => ({ ...prev, isOpen: false }));
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-black text-white">Food & Cuisine Categories</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/20 text-sky-400 border border-sky-500/30">
                Taxonomy & Discovery
              </span>
            </div>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Manage food classifications, cuisine types, homepage filter badges, and item collections.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsAddOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white text-xs font-bold transition-all shadow-md shadow-[#FF3B14]/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Category
          </button>
        </div>

        {/* Search */}
        <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl flex items-center justify-between gap-4">
          <div className="relative w-full max-w-md text-xs">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search category name or Bengali title..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
            />
          </div>

          <div className="text-xs font-bold text-neutral-400 shrink-0">
            Total Active: <strong className="text-white">{categories.filter(c => c.isActive).length}</strong> / {categories.length}
          </div>
        </div>

        {/* Categories Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filtered.map(cat => (
            <div
              key={cat.id}
              className={`bg-neutral-900 border rounded-3xl p-5 flex flex-col justify-between transition-all space-y-3 ${
                cat.isActive ? 'border-neutral-800 hover:border-neutral-700' : 'border-neutral-800/40 opacity-50'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="w-12 h-12 rounded-2xl bg-neutral-950 border border-neutral-800 flex items-center justify-center text-2xl shadow-inner">
                  {cat.icon}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(cat)}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition-colors cursor-pointer ${
                      cat.isActive
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : 'bg-neutral-800 text-neutral-400 border-neutral-700'
                    }`}
                  >
                    {cat.isActive ? 'Active' : 'Disabled'}
                  </button>
                </div>
              </div>

              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-1.5">
                  <span>{cat.name}</span>
                </h3>
                <p className="text-xs text-neutral-400 font-bengali">{cat.banglaName}</p>
              </div>

              <div className="pt-2 border-t border-neutral-800 flex items-center justify-between text-[11px] text-neutral-400">
                <span>{cat.restaurantsCount} Restaurants</span>
                <span>{cat.itemsCount} Menu Items</span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingCategory(cat)}
                  className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteModal({ isOpen: true, id: cat.id, name: cat.name })}
                  className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Add Category Modal */}
        {isAddOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-800">
                <h3 className="text-sm font-bold text-white">Add New Category</h3>
                <button type="button" onClick={() => setIsAddOpen(false)} className="text-neutral-500 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAddSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                    English Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Biriyani, Burgers, Bakery..."
                    value={newCat.name}
                    onChange={e => setNewCat(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                    Bengali Script
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. বিরিয়ানি, বার্গার..."
                    value={newCat.banglaName}
                    onChange={e => setNewCat(prev => ({ ...prev, banglaName: e.target.value }))}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                    Emoji / Icon
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 🍔, 🍕, 🍲"
                    value={newCat.icon}
                    onChange={e => setNewCat(prev => ({ ...prev, icon: e.target.value }))}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white text-lg focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    id="isActiveCheck"
                    checked={newCat.isActive}
                    onChange={e => setNewCat(prev => ({ ...prev, isActive: e.target.checked }))}
                    className="accent-[#FF3B14]"
                  />
                  <label htmlFor="isActiveCheck" className="text-neutral-300 text-xs font-semibold cursor-pointer">
                    Enable on Customer App Immediately
                  </label>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-neutral-800">
                  <button
                    type="button"
                    onClick={() => setIsAddOpen(false)}
                    className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white font-bold"
                  >
                    Save Category
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Edit Category Modal */}
        {editingCategory && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-800">
                <h3 className="text-sm font-bold text-white">Edit Category</h3>
                <button type="button" onClick={() => setEditingCategory(null)} className="text-neutral-500 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                    English Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editingCategory.name}
                    onChange={e => setEditingCategory(prev => prev ? ({ ...prev, name: e.target.value }) : null)}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                    Bengali Script
                  </label>
                  <input
                    type="text"
                    value={editingCategory.banglaName}
                    onChange={e => setEditingCategory(prev => prev ? ({ ...prev, banglaName: e.target.value }) : null)}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                    Emoji / Icon
                  </label>
                  <input
                    type="text"
                    value={editingCategory.icon}
                    onChange={e => setEditingCategory(prev => prev ? ({ ...prev, icon: e.target.value }) : null)}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white text-lg focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-neutral-800">
                  <button
                    type="button"
                    onClick={() => setEditingCategory(null)}
                    className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white font-bold"
                  >
                    Update Category
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={deleteModal.isOpen}
        title="Delete Category"
        message={`Are you sure you want to delete the category "${deleteModal.name}"?`}
        confirmLabel="Delete Category"
        confirmVariant="danger"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteModal(prev => ({ ...prev, isOpen: false }))}
      />
    </AdminLayout>
  );
};
