import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { PartnerLayout } from '../../components/partner/PartnerLayout';
import { usePartner } from '../../context/PartnerContext';
import { Button } from '../../components/common/Button';
import {
  ArrowLeft,
  Plus,
  ArrowUp,
  ArrowDown,
  Edit2,
  Trash2,
  CheckCircle2,
  Layers,
} from 'lucide-react';

export const PartnerCategoriesPage: React.FC = () => {
  const {
    categories,
    menuItems,
    addCategory,
    renameCategory,
    deleteCategory,
    reorderCategories,
  } = usePartner();

  const [newCatName, setNewCatName] = useState('');
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const ok = addCategory(newCatName);
    if (ok) {
      showToast(`Category "${newCatName}" added.`);
      setNewCatName('');
    } else {
      alert('Category already exists or invalid name.');
    }
  };

  const handleStartRename = (cat: string) => {
    setEditingCategory(cat);
    setEditingName(cat);
  };

  const handleSaveRename = (oldName: string) => {
    if (!editingName.trim()) return;
    const ok = renameCategory(oldName, editingName);
    if (ok) {
      showToast(`Renamed to "${editingName}".`);
      setEditingCategory(null);
    } else {
      alert('Category name already taken.');
    }
  };

  const handleDelete = (cat: string) => {
    const itemsInCat = menuItems.filter(m => m.category === cat).length;
    if (itemsInCat > 0) {
      const confirmMove = window.confirm(
        `This category has ${itemsInCat} items. Deleting it will keep the items or you can reassign them. Proceed with deletion?`
      );
      if (!confirmMove) return;
    }

    const ok = deleteCategory(cat);
    if (ok) {
      showToast(`Category "${cat}" removed.`);
    } else {
      alert('You must have at least one category.');
    }
  };

  return (
    <PartnerLayout>
      <div className="space-y-6 max-w-3xl mx-auto animate-fadeIn">
        {toast && (
          <div className="fixed bottom-6 right-6 z-50 bg-[#111418] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-bold animate-slideUp">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        <Link
          to="/partner/menu"
          className="inline-flex items-center gap-2 text-xs font-bold text-neutral-600 hover:text-neutral-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Menu List</span>
        </Link>

        {/* Header */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-neutral-900">
                Menu Categories
              </h1>
              <p className="text-xs text-neutral-500 mt-1">
                Organize how dishes appear to customers browsing your restaurant on Foodio.
              </p>
            </div>
          </div>

          {/* Add Category Form */}
          <form onSubmit={handleAdd} className="pt-2 flex items-center gap-2">
            <input
              type="text"
              value={newCatName}
              onChange={e => setNewCatName(e.target.value)}
              placeholder="New category name (e.g. Appetizers, Mocktails)..."
              className="flex-1 px-3.5 py-2 text-xs border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
            />
            <Button
              type="submit"
              variant="primary"
              size="sm"
              icon={<Plus className="w-4 h-4" />}
            >
              Add Category
            </Button>
          </form>
        </div>

        {/* Categories List */}
        <div className="bg-white rounded-3xl p-6 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-3">
          <h3 className="font-extrabold text-sm text-neutral-900 mb-2">
            Configured Categories ({categories.length})
          </h3>

          <div className="space-y-2 text-xs">
            {categories.map((cat, idx) => {
              const itemCount = menuItems.filter(m => m.category === cat).length;
              const isEditing = editingCategory === cat;

              return (
                <div
                  key={cat}
                  className="p-3.5 rounded-2xl border border-neutral-200/80 bg-neutral-50/50 flex items-center justify-between gap-3 hover:bg-neutral-50 transition-colors"
                >
                  {/* Left: Reorder arrows & Title */}
                  <div className="flex items-center gap-2.5 flex-1 min-w-0">
                    <div className="flex flex-col gap-0.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => reorderCategories(idx, idx - 1)}
                        className="p-1 text-neutral-400 hover:text-neutral-900 disabled:opacity-30 cursor-pointer"
                        title="Move Up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === categories.length - 1}
                        onClick={() => reorderCategories(idx, idx + 1)}
                        className="p-1 text-neutral-400 hover:text-neutral-900 disabled:opacity-30 cursor-pointer"
                        title="Move Down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <span className="font-mono text-neutral-400 font-bold text-[11px] w-5">
                      #{idx + 1}
                    </span>

                    {isEditing ? (
                      <div className="flex items-center gap-2 flex-1">
                        <input
                          type="text"
                          value={editingName}
                          onChange={e => setEditingName(e.target.value)}
                          className="px-2.5 py-1 text-xs border border-neutral-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#FF3B14]"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveRename(cat)}
                          className="px-2.5 py-1 bg-[#111418] text-white rounded-lg text-[11px] font-bold"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCategory(null)}
                          className="text-neutral-400 text-[11px] hover:underline"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 truncate">
                        <strong className="text-neutral-900 font-bold text-sm">
                          {cat}
                        </strong>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-neutral-200/80 text-neutral-600 font-semibold">
                          {itemCount} {itemCount === 1 ? 'item' : 'items'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  {!isEditing && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStartRename(cat)}
                        className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-200/70"
                        title="Rename Category"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(cat)}
                        className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-600 hover:bg-rose-50"
                        title="Delete Category"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </PartnerLayout>
  );
};
