import React, { useState, useRef } from 'react';
import { useAdmin } from '../../context/AdminContext';
import { CURATED_FOOD_GALLERY, compressImageFile } from '../../utils/imageUpload';
import { MenuItem } from '../../types';
import { X, Utensils, Check, Flame, Upload, Sparkles, Image as ImageIcon, Plus, Trash2 } from 'lucide-react';

interface AddMenuItemModalProps {
  isOpen: boolean;
  restaurantId: string;
  restaurantName: string;
  initialItem?: MenuItem | null;
  onClose: () => void;
  onSuccess?: () => void;
}

const SIZE_PRESETS: { name: string; labels: string[] }[] = [
  { name: '8" / 10" / 12"', labels: ['8"', '10"', '12"'] },
  { name: '8" / 10" / 12" / 14"', labels: ['8"', '10"', '12"', '14"'] },
  { name: 'Small / Medium / Large', labels: ['Small', 'Medium', 'Large'] },
  { name: 'Half / Full', labels: ['Half', 'Full'] },
];

interface SizeRow {
  label: string;
  price: number | '';
}

const COMMON_MENU_CATEGORIES = [
  'Burgers',
  'Biryani & Rice',
  'Fast Food',
  'Main Course',
  'Appetizers',
  'Pizza',
  'Set Menus',
  'Drinks & Shakes',
  'Desserts',
  'Snacks',
];

export const AddMenuItemModal: React.FC<AddMenuItemModalProps> = ({
  isOpen,
  restaurantId,
  restaurantName,
  initialItem,
  onClose,
  onSuccess,
}) => {
  const { addMenuItemToRestaurant, updateMenuItem } = useAdmin();

  const [name, setName] = useState(initialItem?.name || '');
  const [price, setPrice] = useState<number | ''>(initialItem?.price ?? '');
  const [category, setCategory] = useState(initialItem?.category || 'Main Course');
  const [description, setDescription] = useState(
    initialItem?.description || 'Freshly prepared specialty dish crafted with authentic spices.'
  );
  const [image, setImage] = useState(initialItem?.image || CURATED_FOOD_GALLERY[0].items[0].url);
  const [dietary, setDietary] = useState<'veg' | 'non-veg'>(initialItem?.dietary || 'non-veg');
  const [popular, setPopular] = useState(initialItem?.popular ?? true);
  const [spicy, setSpicy] = useState(initialItem?.spicy ?? false);
  const [hasSizes, setHasSizes] = useState(!!initialItem?.variants?.length);
  const [sizes, setSizes] = useState<SizeRow[]>(
    initialItem?.variants?.length
      ? initialItem.variants.map(v => ({ label: v.label, price: v.price }))
      : [
          { label: '', price: '' },
          { label: '', price: '' },
        ]
  );
  const [imageNotice, setImageNotice] = useState('');
  const [activeGalleryTab, setActiveGalleryTab] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setImageNotice('Optimizing image...');
      const res = await compressImageFile(file, 800, 600, 0.82);
      setImage(res.dataUrl);
      setImageNotice(`Ready (${res.sizeKb} KB)`);
    } catch (err: any) {
      setError(err?.message || 'Failed to process file');
      setImageNotice('');
    }
  };

  const updateSize = (idx: number, patch: Partial<SizeRow>) =>
    setSizes(prev => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));

  const applyPreset = (labels: string[]) =>
    setSizes(prev => labels.map((label, i) => ({ label, price: prev[i]?.price ?? '' })));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please provide a dish or food item name.');
      return;
    }

    let variants: { id: string; label: string; price: number }[] = [];
    if (hasSizes) {
      const filled = sizes.filter(r => r.label.trim() || r.price !== '');
      const invalid = filled.some(r => !r.label.trim() || !r.price || Number(r.price) <= 0);
      const labels = filled.map(r => r.label.trim().toLowerCase());
      if (invalid) {
        setError('Every size needs a name (e.g. 10") and a price above 0.');
        return;
      }
      if (new Set(labels).size !== labels.length) {
        setError('Two sizes have the same name. Please make each size name different.');
        return;
      }
      if (filled.length < 2) {
        setError('Add at least 2 sizes, or turn off "This dish has multiple sizes".');
        return;
      }
      variants = filled.map((r, i) => ({ id: `v${i}`, label: r.label.trim(), price: Number(r.price) }));
    } else if (!price || Number(price) <= 0) {
      setError('Please provide a valid price in ৳.');
      return;
    }
    const basePrice = hasSizes ? Math.min(...variants.map(v => v.price)) : Number(price);

    if (initialItem) {
      // Edit mode
      updateMenuItem(restaurantId, initialItem.id, {
        name: name.trim(),
        price: basePrice,
        variants,
        category: category.trim(),
        description: description.trim(),
        image: image.trim(),
        dietary,
        popular,
        spicy,
      });
    } else {
      // Add mode
      addMenuItemToRestaurant(restaurantId, {
        name: name.trim(),
        price: basePrice,
        variants,
        category: category.trim() || 'Main Course',
        description: description.trim(),
        image: image.trim(),
        dietary,
        popular,
        spicy,
      });
    }

    onClose();
    if (onSuccess) onSuccess();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-lg bg-neutral-900 border border-neutral-800 rounded-3xl shadow-2xl p-6 sm:p-7 max-h-[92vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-[#FF3B14]/15 text-[#FF3B14] flex items-center justify-center border border-[#FF3B14]/30">
            <Utensils className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-white">
              {initialItem ? 'Edit Dish' : 'Add Menu Item'}
            </h2>
            <p className="text-xs text-neutral-400 mt-0.5 truncate max-w-xs">
              For: <span className="text-white font-bold">{restaurantName}</span>
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs font-bold text-red-400">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-neutral-300 mb-1">
              Dish / Food Name <span className="text-[#FF3B14]">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Smoky Beef Burger, Kacchi Biryani..."
              value={name}
              onChange={e => setName(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-neutral-300 mb-1">
                Price in ৳ {!hasSizes && <span className="text-[#FF3B14]">*</span>}
              </label>
              {hasSizes ? (
                <div className="w-full px-3.5 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-neutral-400">
                  Set per size below
                </div>
              ) : (
                <input
                  type="number"
                  min={1}
                  placeholder="240"
                  value={price}
                  onChange={e => setPrice(e.target.value === '' ? '' : Number(e.target.value))}
                  required
                  className="w-full px-3.5 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
                />
              )}
            </div>

            <div>
              <label className="block font-bold text-neutral-300 mb-1">
                Menu Category <span className="text-[#FF3B14]">*</span>
              </label>
              <input
                type="text"
                list="category-presets"
                placeholder="e.g. Burgers, Biryani"
                value={category}
                onChange={e => setCategory(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
              />
              <datalist id="category-presets">
                {COMMON_MENU_CATEGORIES.map(c => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
          </div>

          {/* Sizes / portions */}
          <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-2xl space-y-2.5">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={hasSizes}
                onChange={e => setHasSizes(e.target.checked)}
                className="rounded text-[#FF3B14] focus:ring-0"
              />
              <span className="font-bold text-neutral-200">This dish has multiple sizes / portions</span>
            </label>

            {hasSizes && (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {SIZE_PRESETS.map(p => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => applyPreset(p.labels)}
                      className="px-2 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-[10px] font-bold text-neutral-300 cursor-pointer"
                    >
                      {p.name}
                    </button>
                  ))}
                </div>

                {sizes.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-[1fr_6.5rem_auto] gap-2 items-center">
                    <input
                      type="text"
                      placeholder={'Size, e.g. 10"'}
                      value={row.label}
                      onChange={e => updateSize(idx, { label: e.target.value })}
                      className="w-full px-3 py-2 bg-neutral-900 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
                    />
                    <input
                      type="number"
                      min={1}
                      placeholder="৳ Price"
                      value={row.price}
                      onChange={e => updateSize(idx, { price: e.target.value === '' ? '' : Number(e.target.value) })}
                      className="w-full px-3 py-2 bg-neutral-900 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
                    />
                    <button
                      type="button"
                      onClick={() => setSizes(prev => (prev.length > 2 ? prev.filter((_, i) => i !== idx) : prev))}
                      disabled={sizes.length <= 2}
                      className="p-2 rounded-lg text-neutral-500 hover:text-rose-400 disabled:opacity-30 cursor-pointer"
                      aria-label="Remove size"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => setSizes(prev => [...prev, { label: '', price: '' }])}
                  className="px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add another size</span>
                </button>
                <p className="text-[10px] text-neutral-500">
                  Customers pick one size before adding to cart. The menu shows the cheapest size as "From ৳…".
                </p>
              </div>
            )}
          </div>

          <div>
            <label className="block font-bold text-neutral-300 mb-1">Description</label>
            <textarea
              rows={2}
              placeholder="Ingredients, preparation style, portion size..."
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
            />
          </div>

          {/* Food Photo Upload & Selection */}
          <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-2xl space-y-2.5">
            <label className="block font-bold text-neutral-300">
              Food Picture (Upload File or Select Preset)
            </label>

            <div className="flex items-center gap-3">
              <div className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-neutral-700 bg-neutral-900">
                <img loading="lazy" decoding="async" src={image} alt="Dish preview" className="w-full h-full object-cover" />
              </div>

              <div className="flex-1 space-y-1">
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 bg-[#FF3B14] hover:bg-[#e03410] text-white font-bold rounded-xl flex items-center gap-1.5 cursor-pointer text-xs"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Image File</span>
                </button>
                {imageNotice && (
                  <div className="text-[10px] text-emerald-400 font-semibold">{imageNotice}</div>
                )}
              </div>
            </div>

            {/* Gallery tabs */}
            <div>
              <div className="flex gap-1 overflow-x-auto pb-1 mb-1.5 scrollbar-none">
                {CURATED_FOOD_GALLERY.map((g, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveGalleryTab(idx)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                      activeGalleryTab === idx
                        ? 'bg-neutral-800 text-white'
                        : 'text-neutral-500 hover:text-neutral-300'
                    }`}
                  >
                    {g.category.split(' ')[0]}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-4 gap-2">
                {CURATED_FOOD_GALLERY[activeGalleryTab]?.items.map((p, idx) => (
                  <div
                    key={idx}
                    onClick={() => {
                      setImage(p.url);
                      setImageNotice('');
                    }}
                    className={`cursor-pointer rounded-lg overflow-hidden border transition-all ${
                      image === p.url
                        ? 'border-[#FF3B14] ring-2 ring-[#FF3B14]/30'
                        : 'border-neutral-800 opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img loading="lazy" decoding="async" src={p.url} alt={p.name} className="w-full h-10 object-cover" />
                    <div className="text-[8px] p-0.5 bg-black/90 text-white truncate text-center font-bold">
                      {p.name}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <input
              type="url"
              placeholder="Or paste food image URL (https://...)"
              value={image}
              onChange={e => {
                setImage(e.target.value);
                setImageNotice('');
              }}
              className="w-full px-3 py-1.5 bg-neutral-900 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14] text-[11px]"
            />
          </div>

          {/* Dietary & Badges */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            <div>
              <label className="block font-bold text-neutral-300 mb-1">Dietary</label>
              <select
                value={dietary}
                onChange={e => setDietary(e.target.value as any)}
                className="w-full px-2.5 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
              >
                <option value="non-veg">Non-Veg / Meat</option>
                <option value="veg">Vegetarian</option>
              </select>
            </div>

            <div className="flex flex-col justify-end">
              <label className="flex items-center gap-2 p-2 bg-neutral-950 border border-neutral-800 rounded-xl cursor-pointer">
                <input
                  type="checkbox"
                  checked={popular}
                  onChange={e => setPopular(e.target.checked)}
                  className="rounded text-[#FF3B14] focus:ring-0"
                />
                <span className="font-bold text-neutral-200">★ Popular</span>
              </label>
            </div>

            <div className="flex flex-col justify-end">
              <label className="flex items-center gap-2 p-2 bg-neutral-950 border border-neutral-800 rounded-xl cursor-pointer">
                <input
                  type="checkbox"
                  checked={spicy}
                  onChange={e => setSpicy(e.target.checked)}
                  className="rounded text-[#FF3B14] focus:ring-0"
                />
                <span className="font-bold text-neutral-200">🌶 Spicy</span>
              </label>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-bold transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white font-extrabold shadow-md shadow-[#FF3B14]/25 transition-all cursor-pointer flex items-center gap-1.5"
            >
              <Utensils className="w-3.5 h-3.5" />
              <span>{initialItem ? 'Save Changes' : 'Add to Menu'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
