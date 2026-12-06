import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { PartnerLayout } from '../../components/partner/PartnerLayout';
import { usePartner } from '../../context/PartnerContext';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { ArrowLeft, Save, CheckCircle2 } from 'lucide-react';
import { DishImageUpload } from '../../components/common/DishImageUpload';

export const PartnerEditMenuItemPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { menuItems, categories, updateMenuItem } = usePartner();
  const navigate = useNavigate();

  const item = menuItems.find(m => m.id === id);

  const [name, setName] = useState(item?.name || '');
  const [category, setCategory] = useState(item?.category || categories[0]);
  const [description, setDescription] = useState(item?.description || '');
  const [price, setPrice] = useState(item ? String(item.price) : '');
  const [discountPrice, setDiscountPrice] = useState(
    item?.discountPrice ? String(item.discountPrice) : ''
  );
  const [image, setImage] = useState(item?.image || '');
  const [preparationTime, setPreparationTime] = useState(
    item ? String(item.preparationTime) : '15'
  );
  const [available, setAvailable] = useState(item?.available ?? true);
  const [featured, setFeatured] = useState(item?.featured ?? false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toast, setToast] = useState(false);

  useEffect(() => {
    if (item) {
      setName(item.name);
      setCategory(item.category);
      setDescription(item.description);
      setPrice(String(item.price));
      setDiscountPrice(item.discountPrice ? String(item.discountPrice) : '');
      setImage(item.image);
      setPreparationTime(String(item.preparationTime));
      setAvailable(item.available);
      setFeatured(!!item.featured);
    }
  }, [item]);

  if (!item) {
    return (
      <PartnerLayout>
        <EmptyState
          type="error"
          title="Item not found"
          description="We couldn't locate this food item in your restaurant menu."
          actionText="Back to Menu"
          onAction={() => navigate('/partner/menu')}
        />
      </PartnerLayout>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};

    if (!name.trim()) errs.name = 'Food name is required.';
    if (!description.trim()) errs.description = 'Description is required.';
    const numPrice = Number(price);
    if (!price || isNaN(numPrice) || numPrice <= 0) {
      errs.price = 'Valid price is required.';
    }

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    updateMenuItem(item.id, {
      name: name.trim(),
      category,
      description: description.trim(),
      price: numPrice,
      discountPrice: discountPrice ? Number(discountPrice) : undefined,
      image,
      preparationTime: Number(preparationTime) || 15,
      available,
      featured,
    });

    setToast(true);
    setTimeout(() => {
      setToast(false);
      navigate('/partner/menu');
    }, 1200);
  };

  return (
    <PartnerLayout>
      <div className="space-y-6 max-w-2xl mx-auto animate-fadeIn">
        {toast && (
          <div className="fixed bottom-6 right-6 z-50 bg-[#111418] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-bold animate-slideUp">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Food item updated successfully.</span>
          </div>
        )}

        <Link
          to="/partner/menu"
          className="inline-flex items-center gap-2 text-xs font-bold text-neutral-600 hover:text-neutral-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Menu List</span>
        </Link>

        <div className="bg-white rounded-3xl p-5 sm:p-8 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-6">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-neutral-900">
              Edit Food Item
            </h1>
            <p className="text-xs text-neutral-500 mt-1">
              Update pricing, ingredients, photos, or active availability.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-neutral-700 mb-1">
                Dish / Food Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
              />
              {errors.name && <p className="text-[11px] text-rose-600 mt-1">{errors.name}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-neutral-700 mb-1">
                  Menu Category *
                </label>
                <select
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl bg-white focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                >
                  {categories.map(c => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">
                  Preparation Time (Minutes)
                </label>
                <input
                  type="number"
                  min={5}
                  max={90}
                  value={preparationTime}
                  onChange={e => setPreparationTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-neutral-700 mb-1">
                  Regular Price (BDT ৳) *
                </label>
                <input
                  type="number"
                  required
                  min={10}
                  value={price}
                  onChange={e => setPrice(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">
                  Discount Price (Optional ৳)
                </label>
                <input
                  type="number"
                  min={10}
                  value={discountPrice}
                  onChange={e => setDiscountPrice(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-neutral-700 mb-1">
                Description & Ingredients *
              </label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={e => setDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-neutral-700 mb-1">
                Dish Photo (Upload from your device)
              </label>
              <DishImageUpload value={image} onChange={setImage} />
            </div>

            {/* Toggles */}
            <div className="pt-2 border-t border-neutral-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <label className="flex items-center gap-2 cursor-pointer font-bold text-neutral-800">
                <input
                  type="checkbox"
                  checked={available}
                  onChange={e => setAvailable(e.target.checked)}
                  className="rounded text-[#FF3B14] focus:ring-[#FF3B14]"
                />
                <span>Available for Customer Orders</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer font-bold text-neutral-800">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={e => setFeatured(e.target.checked)}
                  className="rounded text-[#FF3B14] focus:ring-[#FF3B14]"
                />
                <span>Featured Item ⭐</span>
              </label>
            </div>

            <div className="pt-4 flex items-center justify-end gap-3">
              <Button
                type="button"
                variant="ghost"
                size="md"
                onClick={() => navigate('/partner/menu')}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                icon={<Save className="w-4 h-4" />}
              >
                Save Changes
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PartnerLayout>
  );
};
