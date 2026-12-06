import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PartnerLayout } from '../../components/partner/PartnerLayout';
import { usePartner } from '../../context/PartnerContext';
import { Button } from '../../components/common/Button';
import {
  Store,
  MapPin,
  Phone,
  Mail,
  Star,
  Edit2,
  Clock,
  Bike,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

export const PartnerRestaurantPage: React.FC = () => {
  const { restaurant, updateRestaurantStatus } = usePartner();
  const navigate = useNavigate();

  const [statusMenuOpen, setStatusMenuOpen] = useState(false);

  const handleStatusChange = (status: 'open' | 'temporarily_closed' | 'closed', duration?: string) => {
    updateRestaurantStatus(status, duration);
    setStatusMenuOpen(false);
  };

  return (
    <PartnerLayout>
      <div className="space-y-6 max-w-4xl mx-auto animate-fadeIn">
        {/* Header & Edit Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-neutral-900">
              Restaurant Profile
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 mt-1">
              Your public storefront profile as viewed by customers in Bangladesh.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to={`/restaurants/narsingdi-burger-house`}
              target="_blank"
              className="px-3.5 py-2 text-xs font-bold border border-neutral-200 hover:bg-neutral-100 rounded-xl text-neutral-700 transition-colors"
            >
              Customer Preview ↗
            </Link>

            <Link
              to="/partner/restaurant/edit"
              className="px-4 py-2 bg-[#FF3B14] hover:bg-[#e02600] text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <Edit2 className="w-4 h-4" />
              <span>Edit Profile</span>
            </Link>
          </div>
        </div>

        {/* Cover Photo Banner & Identity */}
        <div className="bg-white rounded-3xl border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] overflow-hidden">
          <div className="relative h-48 sm:h-64 w-full bg-neutral-900">
            <img loading="lazy" decoding="async"
              src={restaurant.coverImage}
              alt=""
              className="w-full h-full object-cover opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

            {/* Status chip over cover */}
            <div className="absolute top-4 right-4">
              <span
                className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase border shadow-md ${
                  restaurant.status === 'open'
                    ? 'bg-emerald-500 text-white border-emerald-400'
                    : restaurant.status === 'temporarily_closed'
                    ? 'bg-amber-500 text-white border-amber-400'
                    : 'bg-rose-500 text-white border-rose-400'
                }`}
              >
                ● {restaurant.status.replace('_', ' ')}
              </span>
            </div>
          </div>

          <div className="p-6 sm:p-8 relative">
            {/* Logo overlapping banner */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-16 sm:-mt-20 mb-6">
              <div className="flex items-end gap-4">
                <img loading="lazy" decoding="async"
                  src={restaurant.logo}
                  alt=""
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl object-cover border-4 border-white shadow-xl bg-white"
                />
                <div className="space-y-1">
                  <h2 className="text-xl sm:text-2xl font-extrabold text-neutral-900 leading-tight">
                    {restaurant.name}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                    <span className="font-semibold text-neutral-700">{restaurant.category}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1 text-amber-600 font-bold">
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      {restaurant.rating} ({restaurant.reviewCount} customer reviews)
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Description */}
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed max-w-3xl">
              {restaurant.description}
            </p>

            {/* Cuisines */}
            <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-neutral-100">
              {restaurant.cuisine.map(c => (
                <span
                  key={c}
                  className="px-3 py-1 rounded-xl bg-orange-50 text-[#FF3B14] font-bold text-xs"
                >
                  {c}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Section 31: Prominent Open/Closed Status Control Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
            <div>
              <h3 className="font-extrabold text-base text-neutral-900">
                Live Kitchen Availability Control
              </h3>
              <p className="text-xs text-neutral-500 mt-0.5">
                Control whether customers in Bangladesh can place new orders right now.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleStatusChange('open')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  restaurant.status === 'open'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                }`}
              >
                🟢 Kitchen Open
              </button>

              <button
                type="button"
                onClick={() => handleStatusChange('temporarily_closed', '1 hour')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  restaurant.status === 'temporarily_closed'
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                }`}
              >
                🟠 Pause Orders
              </button>

              <button
                type="button"
                onClick={() => handleStatusChange('closed')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  restaurant.status === 'closed'
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                }`}
              >
                🔴 Closed Today
              </button>
            </div>
          </div>

          {restaurant.status === 'temporarily_closed' && (
            <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>
                  Orders are temporarily paused for <strong>{restaurant.temporaryCloseUntil || '30 mins'}</strong>.
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleStatusChange('open')}
                className="font-bold text-[#FF3B14] hover:underline cursor-pointer"
              >
                Reopen Kitchen Now →
              </button>
            </div>
          )}
        </div>

        {/* Operating Details Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Location & Contact */}
          <div className="bg-white rounded-3xl p-6 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-3 text-xs">
            <h3 className="font-extrabold text-sm text-neutral-900 border-b border-neutral-100 pb-2">
              Location & Contact
            </h3>
            <div className="space-y-2 text-neutral-700">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#FF3B14] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-neutral-900">{restaurant.address}</div>
                  <div className="text-neutral-500">{restaurant.area}, {restaurant.city}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#FF3B14] shrink-0" />
                <span>{restaurant.phone}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#FF3B14] shrink-0" />
                <span>{restaurant.email}</span>
              </div>
            </div>
          </div>

          {/* Quick Operations Summary */}
          <div className="bg-white rounded-3xl p-6 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-3 text-xs">
            <h3 className="font-extrabold text-sm text-neutral-900 border-b border-neutral-100 pb-2">
              Operations & License
            </h3>
            <div className="space-y-2 text-neutral-700">
              <div className="flex justify-between">
                <span className="text-neutral-500">Trade License:</span>
                <span className="font-mono font-bold text-neutral-800">
                  {restaurant.tradeLicenseNumber || 'TRAD/NRSD/2023/8842'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Kitchen Employees:</span>
                <span className="font-bold text-neutral-800">
                  {restaurant.employeeCount || 12} staff members
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Years in Operation:</span>
                <span className="font-bold text-neutral-800">
                  {restaurant.yearsInOperation || 4} years
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Delivery Radius:</span>
                <span className="font-bold text-[#FF3B14]">
                  {restaurant.deliverySettings.deliveryRadiusKm} km coverage
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PartnerLayout>
  );
};
