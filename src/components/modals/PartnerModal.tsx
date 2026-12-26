import { LAUNCH_DISTRICTS } from '../../data/bangladeshLocations';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { FoodioAPI } from '../../services/api';
import { CheckCircle2, Store, Phone, Mail, MapPin, UtensilsCrossed } from 'lucide-react';
import { DistrictOptions } from '../common/DistrictOptions';

interface PartnerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PartnerModal: React.FC<PartnerModalProps> = ({ isOpen, onClose }) => {
  const [formData, setFormData] = useState({
    restaurantName: '',
    ownerName: '',
    phone: '',
    email: '',
    area: LAUNCH_DISTRICTS[0],
    cuisineType: '',
    estimatedDailyOrders: '20-50 orders',
    notes: '',
  });

  const [loading, setLoading] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.restaurantName || !formData.ownerName || !formData.phone) return;

    setLoading(true);
    setError('');
    try {
      const res = await FoodioAPI.submitPartnerApplication(formData);
      if (res.success && res.data) {
        setSubmittedRef(res.data.referenceId);
      }
    } catch (err: any) {
      setError(err?.message || 'Could not send your application. Please check your internet and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSubmittedRef(null);
    setFormData({
      restaurantName: '',
      ownerName: '',
      phone: '',
      email: '',
      area: LAUNCH_DISTRICTS[0],
      cuisineType: '',
      estimatedDailyOrders: '20-50 orders',
      notes: '',
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleReset}
      title={submittedRef ? 'Application Received!' : 'Partner With Foodio'}
      subtitle={
        submittedRef
          ? 'Thank you for choosing to grow with Foodio in Bangladesh.'
          : 'Join Bangladesh’s dedicated food delivery network. Fill out the merchant form below.'
      }
      maxWidth="lg"
    >
      {submittedRef ? (
        <div className="text-center py-6">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h4 className="text-xl font-bold text-neutral-900">Merchant Request Submitted</h4>
          <p className="mt-2 text-sm text-neutral-600 max-w-md mx-auto">
            Your reference ID is{' '}
            <span className="font-mono font-bold text-neutral-900 bg-neutral-100 px-2 py-0.5 rounded">
              {submittedRef}
            </span>
            . Our Bangladesh merchant onboarding manager will contact you within 24 hours to verify menu details and provide your Foodio Merchant tablet/app access.
          </p>

          <div className="mt-6 p-4 bg-orange-50/70 border border-orange-200/60 rounded-xl text-left text-xs text-neutral-700 space-y-1.5">
            <p className="font-semibold text-neutral-900">What happens next?</p>
            <p>1. Menu digitizing & professional photo consultation.</p>
            <p>2. Merchant portal setup and packaging supplies.</p>
            <p>3. Official launch on the Foodio customer app.</p>
          </div>

          <div className="mt-8 flex justify-center">
            <Button variant="primary" onClick={handleReset}>
              Done
            </Button>
          </div>
        </div>
      ) : (
        <div>
          <div className="p-3 bg-orange-50/80 border border-orange-200/70 rounded-2xl flex items-center justify-between text-xs mb-4">
            <div>
              <span className="font-bold text-[#FF3B14]">Dedicated Partner Portal Available</span>
              <div className="text-[11px] text-neutral-500">Apply via multi-step onboarding or manage live orders.</div>
            </div>
            <Link
              to="/partner"
              onClick={onClose}
              className="px-2.5 py-1 bg-white hover:bg-orange-100 border border-orange-200 rounded-lg text-xs font-bold text-[#FF3B14] transition-colors shrink-0"
            >
              Open Portal →
            </Link>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Restaurant Name *
              </label>
              <div className="relative">
                <Store className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Bangladesh Feast & Cafe"
                  value={formData.restaurantName}
                  onChange={e => setFormData({ ...formData, restaurantName: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14] focus:border-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Owner / Manager Name *
              </label>
              <input
                type="text"
                required
                placeholder="Full Name"
                value={formData.ownerName}
                onChange={e => setFormData({ ...formData, ownerName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14] focus:border-transparent"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Phone Number (Bangladesh) *
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
                <input
                  type="tel"
                  required
                  placeholder="017XXXXXXXX"
                  value={formData.phone}
                  onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14] focus:border-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  placeholder="contact@restaurant.com"
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14] focus:border-transparent"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Location in Bangladesh *
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-neutral-400 absolute left-3 top-3 pointer-events-none" />
                <select
                  value={formData.area}
                  onChange={e => setFormData({ ...formData, area: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-neutral-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#FF3B14] focus:border-transparent appearance-none"
                >
                  <DistrictOptions />
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Cuisine / Food Specialty *
              </label>
              <div className="relative">
                <UtensilsCrossed className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Biriyani, Burgers, Chinese, Bakery"
                  value={formData.cuisineType}
                  onChange={e => setFormData({ ...formData, cuisineType: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14] focus:border-transparent"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Estimated Daily Orders
            </label>
            <div className="grid grid-cols-3 gap-2">
              {['10-30 orders', '30-70 orders', '70+ orders'].map(opt => (
                <button
                  type="button"
                  key={opt}
                  onClick={() => setFormData({ ...formData, estimatedDailyOrders: opt })}
                  className={`py-2 px-3 text-xs font-medium rounded-lg border transition-colors ${
                    formData.estimatedDailyOrders === opt
                      ? 'border-[#FF3B14] bg-orange-50 text-[#FF3B14] font-semibold'
                      : 'border-neutral-200 text-neutral-600 hover:border-neutral-300'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Additional Notes (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="Tell us about your signature items or questions..."
              value={formData.notes}
              onChange={e => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14] focus:border-transparent"
            />
          </div>

          {error && (
            <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{error}</p>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <Button type="button" variant="outline" size="md" onClick={handleReset}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="md" loading={loading}>
              Submit Partner Application
            </Button>
          </div>
        </form>
        </div>
      )}
    </Modal>
  );
};
