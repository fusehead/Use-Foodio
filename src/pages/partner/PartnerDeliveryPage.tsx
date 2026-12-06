import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { PartnerLayout } from '../../components/partner/PartnerLayout';
import { usePartner } from '../../context/PartnerContext';
import { Button } from '../../components/common/Button';
import { RestaurantPinEditor } from '../../components/maps/RestaurantPinEditor';
import { getStoredRestaurants, updateRestaurant } from '../../services/restaurantStorage';
import { ArrowLeft, Save, CheckCircle2, Bike, Clock, ShieldCheck } from 'lucide-react';

export const PartnerDeliveryPage: React.FC = () => {
  const { restaurant, updateDeliverySettings } = usePartner();

  const [isDeliveryAvailable, setIsDeliveryAvailable] = useState(
    restaurant.deliverySettings.isDeliveryAvailable
  );
  const [prepTime, setPrepTime] = useState(
    String(restaurant.deliverySettings.preparationTimeMinutes)
  );
  const [minOrder, setMinOrder] = useState(
    String(restaurant.deliverySettings.minimumOrderAmount)
  );
  const [radius, setRadius] = useState(
    String(restaurant.deliverySettings.deliveryRadiusKm)
  );
  const [instructions, setInstructions] = useState(
    restaurant.deliverySettings.specialInstructions
  );

  const [toast, setToast] = useState(false);
  const storedRestaurant = getStoredRestaurants().find(x => x.id === restaurant.id || x.slug === restaurant.id);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateDeliverySettings({
      isDeliveryAvailable,
      preparationTimeMinutes: Number(prepTime) || 20,
      minimumOrderAmount: Number(minOrder) || 150,
      deliveryRadiusKm: Number(radius) || 6.5,
      specialInstructions: instructions,
    });
    // Copy the radius onto the restaurant record so the customer's checkout uses it.
    if (storedRestaurant && Number(radius) > 0) updateRestaurant(storedRestaurant.id, { deliveryRadiusKm: Number(radius) });

    setToast(true);
    setTimeout(() => setToast(false), 2500);
  };

  return (
    <PartnerLayout>
      <div className="space-y-6 max-w-2xl mx-auto animate-fadeIn">
        {toast && (
          <div className="fixed bottom-6 right-6 z-50 bg-[#111418] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-bold animate-slideUp">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Delivery settings updated successfully.</span>
          </div>
        )}

        <Link
          to="/partner/restaurant"
          className="inline-flex items-center gap-2 text-xs font-bold text-neutral-600 hover:text-neutral-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Restaurant Profile</span>
        </Link>

        {storedRestaurant && (
          <div className="bg-white rounded-3xl p-5 sm:p-8 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-3">
            <h2 className="text-lg font-extrabold text-[#111418]">Your restaurant's exact location</h2>
            <p className="text-xs text-neutral-500">Move the pin onto your shop. Customers' delivery range and nearby riders are worked out from it.</p>
            <RestaurantPinEditor restaurant={storedRestaurant} />
          </div>
        )}

        <div className="bg-white rounded-3xl p-5 sm:p-8 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-6">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-neutral-900">
              Delivery & Order Fulfillment
            </h1>
            <p className="text-xs text-neutral-500 mt-1">
              Configure minimum ticket size, kitchen prep buffer, and delivery notes.
            </p>
          </div>

          <form onSubmit={handleSave} className="space-y-5 text-xs">
            {/* Delivery Active Toggle */}
            <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 flex items-center justify-between">
              <div>
                <strong className="text-neutral-900 font-bold block text-sm">
                  Doorstep Delivery Availability
                </strong>
                <span className="text-neutral-500 text-xs">
                  Allow customers to request rider dispatch to their address.
                </span>
              </div>

              <button
                type="button"
                onClick={() => setIsDeliveryAvailable(!isDeliveryAvailable)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                  isDeliveryAvailable ? 'bg-emerald-500' : 'bg-neutral-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ease-in-out ${
                    isDeliveryAvailable ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Preparation Time Selection */}
            <div>
              <label className="block font-bold text-neutral-700 mb-2">
                Default Kitchen Prep Time
              </label>
              <div className="grid grid-cols-5 gap-2">
                {['15', '20', '30', '45', '60'].map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setPrepTime(t)}
                    className={`py-2 px-1 text-center font-bold rounded-xl border text-xs cursor-pointer transition-all ${
                      prepTime === t
                        ? 'bg-[#111418] text-white border-[#111418]'
                        : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50'
                    }`}
                  >
                    {t} min
                  </button>
                ))}
              </div>
            </div>

            {/* Minimum Order Amount */}
            <div>
              <label className="block font-bold text-neutral-700 mb-2">
                Minimum Order Amount (BDT ৳)
              </label>
              <div className="grid grid-cols-4 gap-2 mb-2">
                {['100', '150', '200', '300'].map(amt => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setMinOrder(amt)}
                    className={`py-2 px-1 text-center font-bold rounded-xl border text-xs cursor-pointer transition-all ${
                      minOrder === amt
                        ? 'bg-[#FF3B14] text-white border-[#FF3B14]'
                        : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50'
                    }`}
                  >
                    ৳{amt}
                  </button>
                ))}
              </div>
              <input
                type="number"
                value={minOrder}
                onChange={e => setMinOrder(e.target.value)}
                placeholder="Or enter custom amount in ৳"
                className="w-full px-3.5 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
              />
            </div>

            {/* Delivery Radius */}
            <div>
              <label className="block font-bold text-neutral-700 mb-1">
                Estimated Delivery Coverage Radius (km)
              </label>
              <input
                type="number"
                step="0.5"
                min="1"
                max="25"
                value={radius}
                onChange={e => setRadius(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
              />
              <p className="text-[11px] text-neutral-400 mt-1">
                Standard delivery coverage is 6.5 km from your restaurant.
              </p>
            </div>

            {/* Special Instructions for Foodio Dispatchers */}
            <div>
              <label className="block font-bold text-neutral-700 mb-1">
                Special Packaging & Rider Instructions
              </label>
              <textarea
                rows={3}
                value={instructions}
                onChange={e => setInstructions(e.target.value)}
                placeholder="e.g. Hot food is packed in thermal foil boxes. Riders please carry insulated bags..."
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
              />
            </div>

            <div className="pt-4 flex items-center justify-end gap-3">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                icon={<Save className="w-4 h-4" />}
              >
                Save Delivery Settings
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PartnerLayout>
  );
};
