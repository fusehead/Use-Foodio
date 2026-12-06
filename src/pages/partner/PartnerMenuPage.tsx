import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PartnerLayout } from '../../components/partner/PartnerLayout';
import { usePartner } from '../../context/PartnerContext';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import {
  Plus,
  Search,
  Filter,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Tag,
  Clock,
  Sparkles,
  Layers,
} from 'lucide-react';
import { PartnerMenuItem } from '../../types';

export const PartnerMenuPage: React.FC = () => {
  const {
    menuItems,
    categories,
    deleteMenuItem,
    toggleItemAvailability,
  } = usePartner();

  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [itemToDelete, setItemToDelete] = useState<PartnerMenuItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    return menuItems.filter(item => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [menuItems, selectedCategory, searchQuery]);

  const handleToggle = (item: PartnerMenuItem) => {
    toggleItemAvailability(item.id);
    const newState = !item.available;
    setToastMessage(`"${item.name}" marked as ${newState ? 'Available' : 'Unavailable'}.`);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const handleConfirmDelete = () => {
    if (itemToDelete) {
      deleteMenuItem(itemToDelete.id);
      setToastMessage(`"${itemToDelete.name}" deleted from your menu.`);
      setItemToDelete(null);
      setTimeout(() => setToastMessage(null), 2500);
    }
  };

  return (
    <PartnerLayout>
      <div className="space-y-6 animate-fadeIn">
        {/* Toast Alert */}
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 bg-[#111418] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-bold animate-slideUp">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-neutral-900">
              Your Menu
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 mt-1">
              Control dishes, prices, daily discounts, and customer availability across Bangladesh.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <Link
              to="/partner/menu/categories"
              className="px-3.5 py-2 text-xs font-bold border border-neutral-200 hover:bg-neutral-100 rounded-xl text-neutral-700 transition-colors flex items-center gap-1.5 shadow-xs"
            >
              <Layers className="w-4 h-4 text-neutral-500" />
              <span>Manage Categories</span>
            </Link>

            <Link
              to="/partner/menu/add"
              className="px-4 py-2 bg-[#FF3B14] hover:bg-[#e02600] text-white text-xs font-extrabold rounded-xl transition-colors flex items-center gap-1.5 shadow-md"
            >
              <Plus className="w-4 h-4" />
              <span>Add Food Item</span>
            </Link>
          </div>
        </div>

        {/* Filters & Search */}
        <div className="bg-white rounded-3xl p-4 sm:p-5 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-4">
          {/* Categories Tab Pill Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-bold scrollbar-none">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                selectedCategory === 'all'
                  ? 'bg-[#111418] text-white shadow-xs'
                  : 'bg-neutral-50 hover:bg-neutral-100 text-neutral-600'
              }`}
            >
              All Items ({menuItems.length})
            </button>

            {categories.map(cat => {
              const count = menuItems.filter(i => i.category === cat).length;
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-[#111418] text-white shadow-xs'
                      : 'bg-neutral-50 hover:bg-neutral-100 text-neutral-600'
                  }`}
                >
                  <span>{cat}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      isSelected
                        ? 'bg-neutral-800 text-neutral-200'
                        : 'bg-neutral-200/80 text-neutral-600'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search Box */}
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search food by name, description, or ingredients..."
              className="w-full pl-10 pr-4 py-2 text-xs border border-neutral-200 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
            />
          </div>
        </div>

        {/* Menu Items Table / Cards */}
        {filteredItems.length > 0 ? (
          <div className="bg-white rounded-3xl border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] overflow-hidden">
            {/* Desktop Table View */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-50 border-b border-neutral-100 text-neutral-500 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3.5 px-6">Dish / Food Name</th>
                    <th className="py-3.5 px-6">Category</th>
                    <th className="py-3.5 px-6">Price</th>
                    <th className="py-3.5 px-6">Prep Time</th>
                    <th className="py-3.5 px-6">Availability</th>
                    <th className="py-3.5 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {filteredItems.map(item => (
                    <tr
                      key={item.id}
                      className={`hover:bg-neutral-50/60 transition-colors ${
                        !item.available ? 'opacity-60 bg-neutral-50/30' : ''
                      }`}
                    >
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <img loading="lazy" decoding="async"
                            src={item.image}
                            alt=""
                            className="w-12 h-12 rounded-xl object-cover border border-neutral-200 shrink-0"
                          />
                          <div>
                            <div className="font-bold text-neutral-900 text-sm flex items-center gap-1.5">
                              <span>{item.name}</span>
                              {item.featured && (
                                <span className="px-1.5 py-0.2 rounded bg-orange-100 text-[#FF3B14] font-extrabold text-[9px] uppercase">
                                  Featured
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-neutral-400 max-w-sm truncate mt-0.5">
                              {item.description}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-6">
                        <span className="px-2.5 py-1 rounded-full bg-neutral-100 font-semibold text-neutral-700">
                          {item.category}
                        </span>
                      </td>

                      <td className="py-4 px-6">
                        <div className="font-extrabold text-neutral-900 text-sm">
                          ৳{item.discountPrice || item.price}
                        </div>
                        {item.discountPrice && (
                          <div className="text-[11px] text-neutral-400 line-through">
                            ৳{item.price}
                          </div>
                        )}
                      </td>

                      <td className="py-4 px-6 text-neutral-500">
                        {item.preparationTime} mins
                      </td>

                      {/* Availability Switch */}
                      <td className="py-4 px-6">
                        <button
                          type="button"
                          onClick={() => handleToggle(item)}
                          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                            item.available ? 'bg-emerald-500' : 'bg-neutral-300'
                          }`}
                          aria-label="Toggle availability"
                        >
                          <span
                            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                              item.available ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                        <span className="ml-2 text-[11px] font-semibold text-neutral-600">
                          {item.available ? 'Available' : 'Sold Out'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            to={`/partner/menu/${item.id}/edit`}
                            className="p-2 rounded-xl text-neutral-600 hover:text-[#FF3B14] hover:bg-neutral-100 transition-colors"
                            title="Edit Food Item"
                          >
                            <Edit2 className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setItemToDelete(item)}
                            className="p-2 rounded-xl text-neutral-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Delete Item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile / Tablet Cards View */}
            <div className="lg:hidden divide-y divide-neutral-100 p-4 space-y-4">
              {filteredItems.map(item => (
                <div
                  key={item.id}
                  className={`pt-4 first:pt-0 space-y-3 ${
                    !item.available ? 'opacity-60' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <img loading="lazy" decoding="async"
                      src={item.image}
                      alt=""
                      className="w-16 h-16 rounded-2xl object-cover border border-neutral-200 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-sm text-neutral-900 truncate">
                          {item.name}
                        </h4>
                        <span className="font-extrabold text-sm text-[#FF3B14]">
                          ৳{item.discountPrice || item.price}
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-500 line-clamp-2 mt-0.5">
                        {item.description}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] font-semibold bg-neutral-100 px-2 py-0.5 rounded-full text-neutral-600">
                          {item.category}
                        </span>
                        <span className="text-[10px] text-neutral-400">
                          {item.preparationTime} mins
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggle(item)}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                          item.available ? 'bg-emerald-500' : 'bg-neutral-300'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition duration-200 ease-in-out ${
                            item.available ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </button>
                      <span className="text-xs font-semibold text-neutral-700">
                        {item.available ? 'Available' : 'Sold Out'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        to={`/partner/menu/${item.id}/edit`}
                        className="px-3 py-1 bg-neutral-100 text-neutral-700 text-xs font-bold rounded-lg"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => setItemToDelete(item)}
                        className="px-3 py-1 bg-rose-50 text-rose-600 text-xs font-bold rounded-lg"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <EmptyState
            type="filter"
            title="Your menu is empty"
            description="No dishes match this category or search term."
            actionText="Add Your First Food Item"
            onAction={() => navigate('/partner/menu/add')}
          />
        )}
      </div>

      {/* Delete Confirmation Modal (Section 27) */}
      {itemToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-neutral-200 space-y-4 animate-scaleIn text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div>
              <h3 className="font-extrabold text-base text-neutral-900">
                Delete this food item?
              </h3>
              <p className="text-xs text-neutral-500 mt-1">
                Are you sure you want to delete <strong>"{itemToDelete.name}"</strong>? This action cannot be undone in the production system.
              </p>
            </div>

            <div className="pt-2 flex items-center justify-center gap-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setItemToDelete(null)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleConfirmDelete}
                className="bg-rose-600 hover:bg-rose-700 text-white"
              >
                Confirm Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </PartnerLayout>
  );
};
