import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PartnerLayout } from '../../components/partner/PartnerLayout';
import { usePartner } from '../../context/PartnerContext';
import { Button } from '../../components/common/Button';
import { ArrowLeft, Plus, CheckCircle2 } from 'lucide-react';
import { DishImageUpload } from '../../components/common/DishImageUpload';

const sampleFoodImages = [
  'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1625813506062-0aeb1d7a094b?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=600&q=80',
];

export const PartnerAddMenuItemPage: React.FC = () => {
  const { categories, addMenuItem } = usePartner();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const categoryOptions = categories.length > 0 ? categories : ['Main Course'];
  const [category, setCategory] = useState(categoryOptions[0]);
  // the restaurant's categories arrive from the cloud a moment after the page opens
  useEffect(() => {
    if (!categoryOptions.includes(category)) setCategory(categoryOptions[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categories]);
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [discountPrice, setDiscountPrice] = useState('');
  const [image, setImage] = useState(sampleFoodImages[0]);
  const [preparationTime, setPreparationTime] = useState('15');
  const [available, setAvailable] = useState(true);
  const [featured, setFeatured] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};

    if (!name.trim()) errs.name = 'Food name is required.';
    if (!description.trim()) errs.description = 'Description is required.';
    const numPrice = Number(price);
    if (!price || isNaN(numPrice) || numPrice <= 0) {
      errs.price = 'Valid positive price in BDT is required.';
    }

    if (discountPrice) {
      const numDisc = Number(discountPrice);
      if (isNaN(numDisc) || numDisc <= 0 || numDisc >= numPrice) {
        errs.discountPrice = 'Discount price must be less than regular price.';
      }
    }

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setIsSubmitting(true);
    addMenuItem({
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

    setTimeout(() => {
      setIsSubmitting(false);
      navigate('/partner/menu');
    }, 400);
  };

  return (
    <PartnerLayout>
      <div className="space-y-6 max-w-2xl mx-auto animate-fadeIn">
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
              Add New Food Item
            </h1>
            <p className="text-xs text-neutral-500 mt-1">
              Add a new delicious item to your restaurant menu on Foodio.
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
                placeholder="e.g. Smoky Beef Tower Burger"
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
                  {categoryOptions.map(c => (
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
                  placeholder="e.g. 240"
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                />
                {errors.price && <p className="text-[11px] text-rose-600 mt-1">{errors.price}</p>}
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">
                  Discounted / Promotional Price (Optional ৳)
                </label>
                <input
                  type="number"
                  min={10}
                  value={discountPrice}
                  onChange={e => setDiscountPrice(e.target.value)}
                  placeholder="e.g. 210"
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                />
                {errors.discountPrice && (
                  <p className="text-[11px] text-rose-600 mt-1">{errors.discountPrice}</p>
                )}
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
                placeholder="Describe flavors, cooking method, toppings, and portion size..."
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
              />
              {errors.description && (
                <p className="text-[11px] text-rose-600 mt-1">{errors.description}</p>
              )}
            </div>

            {/* Food Image Upload */}
            <div>
              <label className="block font-bold text-neutral-700 mb-1">
                Dish Photo (Upload from your device)
              </label>
              <DishImageUpload value={image} onChange={setImage} presets={sampleFoodImages} />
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
                <span>Immediately Available for Customer Orders</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer font-bold text-neutral-800">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={e => setFeatured(e.target.checked)}
                  className="rounded text-[#FF3B14] focus:ring-[#FF3B14]"
                />
                <span>Mark as Featured Item ⭐</span>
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
                disabled={isSubmitting}
                icon={<Plus className="w-4 h-4" />}
              >
                {isSubmitting ? 'Saving Item...' : 'Add Food Item'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PartnerLayout>
  );
};
