import React, { useState, useRef } from 'react';
import { useAdmin } from '../../context/AdminContext';
import { isValidEmail } from '../../services/mailQueue';
import { normalizePhone } from '../../services/customerAuth';
import { usePlatformPublic } from '../../services/platformStore';
import { PRESET_RESTAURANT_IMAGES } from '../../services/restaurantStorage';
import { CURATED_FOOD_GALLERY, compressImageFile } from '../../utils/imageUpload';
import { MenuItem } from '../../types';
import { LAUNCH_DISTRICTS } from '../../data/bangladeshLocations';
import { DistrictOptions } from '../common/DistrictOptions';
import {
  X,
  Store,
  MapPin,
  Clock,
  Phone,
  Sparkles,
  Check,
  Upload,
  Utensils,
  Plus,
  Trash2,
  Flame,
  Image as ImageIcon,
  DollarSign,
} from 'lucide-react';

interface AddRestaurantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (id: string) => void;
}

const COMMON_CUISINES = [
  'Burgers',
  'Fast Food',
  'Kacchi Biryani',
  'Traditional Bengali',
  'Pizza',
  'Fried Chicken',
  'Chinese & Thai',
  'Bakery & Cafe',
  'Sweets & Desserts',
  'Kebabs & Grill',
  'Shawarma',
  'Beverages',
];

interface DraftDish {
  id: string;
  name: string;
  banglaName?: string;
  price: number;
  discountPrice?: number;
  category: string;
  description: string;
  image: string;
  dietary: 'veg' | 'non-veg';
  popular: boolean;
  spicy: boolean;
}

export const AddRestaurantModal: React.FC<AddRestaurantModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const { addRestaurant, settings, restaurants } = useAdmin();
  const platform = usePlatformPublic();

  // Restaurant details state
  const [name, setName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('+880 1');
  const [email, setEmail] = useState('');
  const [area, setArea] = useState(LAUNCH_DISTRICTS[0]);
  const [address, setAddress] = useState('');
  const [selectedCuisines, setSelectedCuisines] = useState<string[]>(['Burgers', 'Fast Food']);
  const [customCuisine, setCustomCuisine] = useState('');
  const [image, setImage] = useState(PRESET_RESTAURANT_IMAGES[0].url);
  const [openingHours, setOpeningHours] = useState('11:00 AM - 10:30 PM');
  const [deliveryFee, setDeliveryFee] = useState<number>(platform.baseDeliveryFee);
  const [minimumOrder, setMinimumOrder] = useState<number>(platform.minimumOrderAmount);
  const [commissionRate, setCommissionRate] = useState<number>(settings.commission.defaultRestaurantCommission);

  // Menu items list created for this restaurant
  const [menuDishes, setMenuDishes] = useState<DraftDish[]>([]);

  // Current dish being drafted in the form
  const [dishName, setDishName] = useState('');
  const [dishBanglaName, setDishBanglaName] = useState('');
  const [dishPrice, setDishPrice] = useState<number | ''>('');
  const [dishDiscountPrice, setDishDiscountPrice] = useState<number | ''>('');
  const [dishCategory, setDishCategory] = useState('Burgers');
  const [dishDescription, setDishDescription] = useState('');
  const [dishImage, setDishImage] = useState(CURATED_FOOD_GALLERY[0].items[0].url);
  const [dishDietary, setDishDietary] = useState<'veg' | 'non-veg'>('non-veg');
  const [dishPopular, setDishPopular] = useState(true);
  const [dishSpicy, setDishSpicy] = useState(false);
  const [imageCompressionNotice, setImageCompressionNotice] = useState('');

  const [activeGalleryTab, setActiveGalleryTab] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const toggleCuisine = (c: string) => {
    setSelectedCuisines(prev =>
      prev.includes(c) ? prev.filter(item => item !== c) : [...prev, c]
    );
  };

  const handleAddCustomCuisine = (e: React.KeyboardEvent | React.MouseEvent) => {
    if ('key' in e && e.key !== 'Enter') return;
    e.preventDefault();
    if (customCuisine.trim() && !selectedCuisines.includes(customCuisine.trim())) {
      setSelectedCuisines(prev => [...prev, customCuisine.trim()]);
      setCustomCuisine('');
    }
  };

  // Handle local food photo upload & compression
  const handleFoodPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setImageCompressionNotice('Optimizing photo for fast delivery...');
      const result = await compressImageFile(file, 800, 600, 0.82);
      setDishImage(result.dataUrl);
      setImageCompressionNotice(`Photo ready (${result.sizeKb} KB, web-optimized)`);
    } catch (err: any) {
      setError(err?.message || 'Failed to process image');
      setImageCompressionNotice('');
    }
  };

  // Add draft dish to restaurant menu
  const handleAddDishToList = () => {
    if (!dishName.trim()) {
      setError('Please enter a dish name.');
      return;
    }
    if (!dishPrice || Number(dishPrice) <= 0) {
      setError('Please enter a valid price for the dish in ৳.');
      return;
    }

    const newDish: DraftDish = {
      id: `dish-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 5)}`,
      name: dishName.trim(),
      banglaName: dishBanglaName.trim() || undefined,
      price: Number(dishPrice),
      discountPrice: dishDiscountPrice ? Number(dishDiscountPrice) : undefined,
      category: dishCategory.trim() || 'Main Course',
      description: dishDescription.trim() || 'Freshly prepared specialty dish.',
      image: dishImage.trim() || CURATED_FOOD_GALLERY[0].items[0].url,
      dietary: dishDietary,
      popular: dishPopular,
      spicy: dishSpicy,
    };

    setMenuDishes(prev => [newDish, ...prev]);

    // Reset dish form for next dish
    setDishName('');
    setDishBanglaName('');
    setDishPrice('');
    setDishDiscountPrice('');
    setDishDescription('');
    setImageCompressionNotice('');
    setError('');
  };

  const handleRemoveDish = (id: string) => {
    setMenuDishes(prev => prev.filter(d => d.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please provide a restaurant name.');
      return;
    }
    const mobile = normalizePhone(phone);
    if (!/^01[3-9]\d{8}$/.test(mobile)) {
      setError('Please enter a valid Bangladeshi mobile number (01XXXXXXXXX). The login is sent to it by SMS.');
      return;
    }
    if (restaurants.some(r => normalizePhone(r.phone || '') === mobile)) {
      setError('Another restaurant already uses this phone number. The phone is the login, so it must be unique.');
      return;
    }
    if (email.trim() && !isValidEmail(email)) {
      setError('This e-mail address is not valid. Correct it, or leave it empty to send the login by SMS only.');
      return;
    }
    if (!address.trim()) {
      setError('Please provide an address or landmark in Bangladesh.');
      return;
    }
    if (selectedCuisines.length === 0) {
      setError('Please select at least one cuisine type.');
      return;
    }

    // Convert draft dishes to full MenuItem objects
    const finalMenu: MenuItem[] = menuDishes.map(d => ({
      id: d.id,
      restaurantId: '',
      restaurantName: name.trim(),
      name: d.name,
      price: d.price,
      description: d.description,
      image: d.image,
      category: d.category,
      popular: d.popular,
      rating: 5.0,
      dietary: d.dietary,
      spicy: d.spicy,
    }));

    // If there is an unsaved dish currently typed in the input fields, also include it!
    if (dishName.trim() && dishPrice) {
      finalMenu.push({
        id: `dish-last-${Date.now()}`,
        restaurantId: '',
        restaurantName: name.trim(),
        name: dishName.trim(),
        price: Number(dishPrice),
        description: dishDescription.trim() || 'Freshly prepared specialty dish.',
        image: dishImage.trim() || CURATED_FOOD_GALLERY[0].items[0].url,
        category: dishCategory.trim() || 'Main Course',
        popular: dishPopular,
        rating: 5.0,
        dietary: dishDietary,
        spicy: dishSpicy,
      });
    }

    const created = addRestaurant({
      name: name.trim(),
      ownerName: ownerName.trim() || 'Store Manager',
      phone: phone.trim(),
      email: email.trim(),
      area,
      address: address.trim(),
      cuisine: selectedCuisines,
      image,
      openingHours,
      deliveryFee,
      minimumOrder,
      commissionRate,
      menu: finalMenu,
    });

    onClose();
    if (onSuccess) onSuccess(created.id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-neutral-900 border border-neutral-800 rounded-3xl shadow-2xl p-6 sm:p-8 max-h-[92vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-[#FF3B14]/15 text-[#FF3B14] flex items-center justify-center border border-[#FF3B14]/30">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-white">Add New Restaurant</h2>
            <p className="text-xs text-neutral-400 mt-0.5">
              Connect to live Firestore cloud database and onboard partner kitchen with detailed menu dishes.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs font-bold text-red-400">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Kitchen Identity & Location */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 pb-1 border-b border-neutral-800 flex items-center gap-2">
              <span className="w-4 h-4 rounded-full bg-[#FF3B14] text-white flex items-center justify-center text-[10px]">1</span>
              <span>Kitchen Identity & Location</span>
            </h3>

            <div>
              <label className="block text-xs font-bold text-neutral-300 mb-1.5">
                Restaurant Name <span className="text-[#FF3B14]">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Royal Burger House, Dhaka Biryani..."
                value={name}
                onChange={e => setName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-white text-xs placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-neutral-300 mb-1.5">
                  Operating District <span className="text-[#FF3B14]">*</span>
                </label>
                <select
                  value={area}
                  onChange={e => setArea(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-white text-xs focus:outline-none focus:border-[#FF3B14]"
                >
                  <DistrictOptions />
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-300 mb-1.5">
                  Merchant Contact Phone <span className="text-[#FF3B14]">*</span>
                </label>
                <input
                  type="text"
                  placeholder="+880 1711-XXXXXX"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-white text-xs placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-neutral-300 mb-1.5">
                  Full Street Address & Landmark <span className="text-[#FF3B14]">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. House 12, Road 5, Near Central Market"
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-white text-xs placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-300 mb-1.5">
                  Owner / Manager Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Rafiqul Islam"
                  value={ownerName}
                  onChange={e => setOwnerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-white text-xs placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-300 mb-1.5">
                  E-mail (optional)
                </label>
                <input
                  type="email"
                  placeholder="e.g. owner@gmail.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  
                  className="w-full px-3.5 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-white text-xs placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Cuisines & Tags */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 pb-1 border-b border-neutral-800 flex items-center gap-2">
              <span className="w-4 h-4 rounded-full bg-[#FF3B14] text-white flex items-center justify-center text-[10px]">2</span>
              <span>Cuisines & Tags</span>
            </h3>

            <div className="flex flex-wrap gap-2">
              {COMMON_CUISINES.map(c => {
                const isSelected = selectedCuisines.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggleCuisine(c)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#FF3B14] text-white shadow-sm'
                        : 'bg-neutral-950 text-neutral-400 hover:text-white border border-neutral-800'
                    }`}
                  >
                    {isSelected && '✓ '}
                    {c}
                  </button>
                );
              })}
            </div>

            <div className="flex gap-2 pt-1">
              <input
                type="text"
                placeholder="Add other cuisine..."
                value={customCuisine}
                onChange={e => setCustomCuisine(e.target.value)}
                onKeyDown={handleAddCustomCuisine}
                className="flex-1 px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white text-xs placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
              />
              <button
                type="button"
                onClick={handleAddCustomCuisine}
                className="px-3.5 py-2 bg-neutral-800 hover:bg-neutral-700 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Add
              </button>
            </div>
          </div>

          {/* Section 3: Restaurant Banner Image */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 pb-1 border-b border-neutral-800 flex items-center gap-2">
              <span className="w-4 h-4 rounded-full bg-[#FF3B14] text-white flex items-center justify-center text-[10px]">3</span>
              <span>Restaurant Cover Photo</span>
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {PRESET_RESTAURANT_IMAGES.map((p, i) => (
                <div
                  key={i}
                  onClick={() => setImage(p.url)}
                  className={`relative cursor-pointer rounded-xl overflow-hidden border-2 transition-all group ${
                    image === p.url ? 'border-[#FF3B14] ring-2 ring-[#FF3B14]/30' : 'border-neutral-800 opacity-60 hover:opacity-100'
                  }`}
                >
                  <img loading="lazy" decoding="async" src={p.url} alt={p.label} className="w-full h-16 object-cover" />
                  <div className="p-1.5 bg-neutral-950/90 text-[10px] font-bold text-white truncate text-center">
                    {p.label}
                  </div>
                  {image === p.url && (
                    <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#FF3B14] text-white flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="pt-1">
              <input
                type="url"
                placeholder="Or paste custom image URL (https://...)"
                value={image}
                onChange={e => setImage(e.target.value)}
                className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white text-xs placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
              />
            </div>
          </div>

          {/* Section 4: Operational Settings */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 pb-1 border-b border-neutral-800 flex items-center gap-2">
              <span className="w-4 h-4 rounded-full bg-[#FF3B14] text-white flex items-center justify-center text-[10px]">4</span>
              <span>Hours, Delivery & Commission</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-bold text-neutral-300 mb-1">Opening Hours</label>
                <input
                  type="text"
                  value={openingHours}
                  onChange={e => setOpeningHours(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              <div>
                <label className="block font-bold text-neutral-300 mb-1">Delivery Fee (৳)</label>
                <input
                  type="number"
                  min={0}
                  value={deliveryFee}
                  onChange={e => setDeliveryFee(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              <div>
                <label className="block font-bold text-neutral-300 mb-1">Min Order (৳)</label>
                <input
                  type="number"
                  min={0}
                  value={minimumOrder}
                  onChange={e => setMinimumOrder(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              <div>
                <label className="block font-bold text-neutral-300 mb-1">Commission %</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={commissionRate}
                  onChange={e => setCommissionRate(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                />
              </div>
            </div>
          </div>

          {/* Section 5: DETAILED MENU & FOOD PHOTO UPLOAD SECTION (Requested by User) */}
          <div className="p-5 bg-neutral-950/80 border border-neutral-800 rounded-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <Utensils className="w-4 h-4 text-[#FF3B14]" />
                <h3 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wider">
                  5. Restaurant Menu & Food Photos
                </h3>
              </div>
              <span className="text-xs bg-[#FF3B14]/20 text-[#FF3B14] px-2.5 py-0.5 rounded-full font-bold">
                {menuDishes.length} Dish{menuDishes.length !== 1 ? 'es' : ''} Ready
              </span>
            </div>

            <p className="text-xs text-neutral-400">
              Upload real food photos from your device, choose from high-definition presets, and configure prices and descriptions for your menu dishes:
            </p>

            {/* List of already added dishes */}
            {menuDishes.length > 0 && (
              <div className="space-y-2 mb-4">
                <div className="text-[11px] font-bold text-neutral-400">Current Menu Dishes:</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {menuDishes.map(dish => (
                    <div
                      key={dish.id}
                      className="p-3 bg-neutral-900 border border-neutral-800 rounded-xl flex items-center justify-between gap-3 text-xs"
                    >
                      <img loading="lazy" decoding="async"
                        src={dish.image}
                        alt={dish.name}
                        className="w-12 h-12 rounded-lg object-cover shrink-0 border border-neutral-800"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-white truncate">{dish.name}</div>
                        {dish.banglaName && (
                          <div className="text-[10px] text-neutral-400 truncate">{dish.banglaName}</div>
                        )}
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[#FF3B14] font-extrabold">৳{dish.price}</span>
                          {dish.discountPrice && (
                            <span className="text-[10px] line-through text-neutral-500">৳{dish.discountPrice}</span>
                          )}
                          <span className="text-[10px] bg-neutral-800 text-neutral-300 px-1.5 py-0.2 rounded">
                            {dish.category}
                          </span>
                          {dish.spicy && <span className="text-[10px]">🌶️</span>}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveDish(dish.id)}
                        className="p-1.5 text-neutral-400 hover:text-red-400 hover:bg-neutral-800 rounded-lg transition-colors cursor-pointer"
                        title="Remove dish"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Dish Creation Box */}
            <div className="p-4 bg-neutral-900/90 border border-neutral-800 rounded-2xl space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-[#FF3B14]" /> Add A Food Item / Dish
                </span>
                <span className="text-[11px] text-neutral-400">Required: Name & Price</span>
              </div>

              {/* Photo Upload & Gallery Selection */}
              <div className="space-y-2">
                <label className="block font-bold text-neutral-300">
                  Food Picture (Upload File or Select Preset)
                </label>

                {/* Upload & Preview Strip */}
                <div className="flex flex-col sm:flex-row items-center gap-3 p-3 bg-neutral-950 border border-neutral-800 rounded-xl">
                  {/* Current image preview */}
                  <div className="relative w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-neutral-700 bg-neutral-900">
                    <img loading="lazy" decoding="async" src={dishImage} alt="Dish preview" className="w-full h-full object-cover" />
                    <span className="absolute bottom-0 inset-x-0 bg-black/80 text-[8px] text-center text-white py-0.5 font-bold">
                      Preview
                    </span>
                  </div>

                  {/* Upload button & file input */}
                  <div className="flex-1 space-y-1.5 w-full">
                    <div className="flex items-center gap-2">
                      <input
                        type="file"
                        ref={fileInputRef}
                        accept="image/*"
                        onChange={handleFoodPhotoUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3.5 py-2 bg-[#FF3B14] hover:bg-[#e03410] text-white font-bold rounded-xl flex items-center gap-2 cursor-pointer shadow-sm"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Photo From Device</span>
                      </button>

                      {imageCompressionNotice && (
                        <span className="text-[11px] text-emerald-400 font-semibold truncate">
                          {imageCompressionNotice}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-neutral-400">
                      Supports JPG, PNG, WebP from phone camera or computer. Automatically compressed for instant loading.
                    </p>
                  </div>
                </div>

                {/* Curated Food Gallery Presets */}
                <div className="pt-2">
                  <div className="flex items-center justify-between text-[11px] text-neutral-400 mb-1.5">
                    <span>Or Pick From High-Res Food Gallery:</span>
                    <div className="flex gap-1 overflow-x-auto scrollbar-none">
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
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    {CURATED_FOOD_GALLERY[activeGalleryTab]?.items.map((item, idx) => (
                      <div
                        key={idx}
                        onClick={() => {
                          setDishImage(item.url);
                          setImageCompressionNotice('');
                        }}
                        className={`cursor-pointer rounded-lg overflow-hidden border transition-all ${
                          dishImage === item.url
                            ? 'border-[#FF3B14] ring-2 ring-[#FF3B14]/40 opacity-100'
                            : 'border-neutral-800 opacity-60 hover:opacity-100'
                        }`}
                      >
                        <img loading="lazy" decoding="async" src={item.url} alt={item.name} className="w-full h-12 object-cover" />
                        <div className="p-1 bg-neutral-950 text-[9px] text-white truncate text-center font-bold">
                          {item.name}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Custom URL Input */}
                <div className="pt-1">
                  <input
                    type="url"
                    placeholder="Or paste food photo URL directly (https://...)"
                    value={dishImage}
                    onChange={e => {
                      setDishImage(e.target.value);
                      setImageCompressionNotice('');
                    }}
                    className="w-full px-3 py-1.5 bg-neutral-950 border border-neutral-800 rounded-xl text-white text-[11px] placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>
              </div>

              {/* Dish Names */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-neutral-300 mb-1">
                    Dish Name (English) <span className="text-[#FF3B14]">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Smoky Beef Burger"
                    value={dishName}
                    onChange={e => setDishName(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-neutral-300 mb-1">
                    Bangla Name (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. স্পেশাল বিফ বার্গার"
                    value={dishBanglaName}
                    onChange={e => setDishBanglaName(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>
              </div>

              {/* Dish Price & Category */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-neutral-300 mb-1">
                    Price in ৳ <span className="text-[#FF3B14]">*</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    placeholder="240"
                    value={dishPrice}
                    onChange={e => setDishPrice(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-neutral-300 mb-1">
                    Discount Price (৳ Optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    placeholder="e.g. 210"
                    value={dishDiscountPrice}
                    onChange={e => setDishDiscountPrice(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-neutral-300 mb-1">
                    Menu Category
                  </label>
                  <input
                    type="text"
                    list="restaurant-categories-list"
                    placeholder="Burgers, Biryani..."
                    value={dishCategory}
                    onChange={e => setDishCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
                  />
                  <datalist id="restaurant-categories-list">
                    <option value="Burgers" />
                    <option value="Biryani & Rice" />
                    <option value="Fast Food" />
                    <option value="Pizza" />
                    <option value="Appetizers" />
                    <option value="Main Course" />
                    <option value="Drinks & Shakes" />
                    <option value="Desserts" />
                  </datalist>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block font-bold text-neutral-300 mb-1">Description / Ingredients</label>
                <input
                  type="text"
                  placeholder="Ingredients, preparation style, portion size..."
                  value={dishDescription}
                  onChange={e => setDishDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
                />
              </div>

              {/* Tags: Dietary, Spicy, Popular */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <div>
                  <select
                    value={dishDietary}
                    onChange={e => setDishDietary(e.target.value as any)}
                    className="px-3 py-1.5 bg-neutral-950 border border-neutral-800 rounded-xl text-white text-xs focus:outline-none"
                  >
                    <option value="non-veg">🍖 Non-Veg / Meat</option>
                    <option value="veg">🥬 Vegetarian</option>
                  </select>
                </div>

                <label className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-950 border border-neutral-800 rounded-xl cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dishSpicy}
                    onChange={e => setDishSpicy(e.target.checked)}
                    className="rounded text-[#FF3B14] focus:ring-0"
                  />
                  <span className="font-bold text-neutral-200">🌶️ Spicy</span>
                </label>

                <label className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-950 border border-neutral-800 rounded-xl cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dishPopular}
                    onChange={e => setDishPopular(e.target.checked)}
                    className="rounded text-[#FF3B14] focus:ring-0"
                  />
                  <span className="font-bold text-neutral-200">★ Popular Item</span>
                </label>

                <div className="ml-auto">
                  <button
                    type="button"
                    onClick={handleAddDishToList}
                    className="px-4 py-2 bg-neutral-800 hover:bg-neutral-700 text-white font-extrabold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#FF3B14]" />
                    <span>Add Dish to Menu</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-bold transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white text-xs font-extrabold shadow-lg shadow-[#FF3B14]/25 transition-all cursor-pointer flex items-center gap-2"
            >
              <Store className="w-4 h-4" />
              <span>Save & Publish Restaurant Live</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
