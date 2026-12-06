import React, { useState } from 'react';
import { isValidNidNumber } from '../../services/riderIdentity';
import { Link } from 'react-router-dom';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { FoodioAPI } from '../../services/api';
import { CheckCircle2, Bike, User, Phone, MapPin, ShieldCheck, Mail } from 'lucide-react';
import { RiderApplication } from '../../types';
import { DistrictOptions } from '../common/DistrictOptions';

interface RiderModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RiderModal: React.FC<RiderModalProps> = ({ isOpen, onClose }) => {
  const [formData, setFormData] = useState<RiderApplication>({
    fullName: '',
    phone: '',
    email: '',
    nidOrBirthCert: '',
    area: '',
    vehicleType: 'motorcycle',
    hasDrivingLicense: true,
    availability: 'full-time',
    experience: '',
  });

  const [loading, setLoading] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName || !formData.phone) return;
    if (!formData.area) {
      setSubmitError('Please select the area where you want to deliver.');
      return;
    }
    if (!isValidNidNumber(formData.nidOrBirthCert)) {
      setSubmitError('Please enter a valid NID / smart card / birth certificate number (10, 13 or 17 digits).');
      return;
    }
    const email = (formData.email || '').trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setSubmitError('Please enter a valid email address. Your login details are sent there after approval.');
      return;
    }

    setLoading(true);
    setSubmitError('');
    try {
      // A driving licence only applies to motor vehicles.
      const isMotor = formData.vehicleType === 'motorcycle' || formData.vehicleType === 'scooter';
      const res = await FoodioAPI.submitRiderApplication({ ...formData, hasDrivingLicense: isMotor && formData.hasDrivingLicense });
      if (res.success && res.data) {
        setSubmittedRef(res.data.referenceId);
      }
    } catch (err) {
      console.warn('Could not send the rider application:', err);
      const e = err as any;
      setSubmitError(
        e?.code === 'duplicate-applicant'
          ? e.message
          : 'Could not send your application. Please check your internet and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSubmittedRef(null);
    setFormData({
      fullName: '',
      phone: '',
      email: '',
      nidOrBirthCert: '',
      area: '',
      vehicleType: 'motorcycle',
      hasDrivingLicense: true,
      availability: 'full-time',
      experience: '',
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleReset}
      title={submittedRef ? 'Welcome to Foodio Fleet!' : 'Become a Foodio Delivery Rider'}
      subtitle={
        submittedRef
          ? 'Your application has been logged into our Bangladesh fleet dispatch registry.'
          : 'Earn on your schedule with weekly payouts, rider insurance support, and bonuses in Bangladesh.'
      }
      maxWidth="lg"
    >
      {submittedRef ? (
        <div className="text-center py-6">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h4 className="text-xl font-bold text-neutral-900">Application Registered</h4>
          <p className="mt-2 text-sm text-neutral-600 max-w-md mx-auto">
            Your rider candidate ID is{' '}
            <span className="font-mono font-bold text-neutral-900 bg-neutral-100 px-2 py-0.5 rounded">
              {submittedRef}
            </span>
            . Please have your NID / Birth Certificate and smartphone ready. Our dispatch lead will SMS your verification and Foodio Delivery kit collection schedule.
          </p>

          <div className="mt-6 p-4 bg-orange-50/70 border border-orange-200/60 rounded-xl text-left text-xs text-neutral-700 space-y-1.5">
            <p className="font-semibold text-neutral-900">What Foodio provides to all riders:</p>
            <p>✓ Insulated thermal delivery backpack & Foodio rider jersey.</p>
            <p>✓ Mobile rider app with automated route optimization.</p>
            <p>✓ Weekly mobile banking payments (bKash/Nagad/Bank).</p>
          </div>

          <div className="mt-8 flex justify-center">
            <Button variant="primary" onClick={handleReset}>
              Close
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Full Name *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  placeholder="Your Full Name"
                  value={formData.fullName}
                  onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14] focus:border-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Phone Number (with WhatsApp/SMS) *
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
                <input
                  type="tel"
                  required
                  placeholder="01XXXXXXXXX"
                  value={formData.phone}
                  onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14] focus:border-transparent"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Email * (we send your rider ID and one-time password here after approval)
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={formData.email || ''}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                className="w-full pl-9 pr-3 py-2 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14] focus:border-transparent"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                NID / Smart Card / Birth Certificate Number *
              </label>
              <div className="relative">
                <ShieldCheck className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  inputMode="numeric"
                  placeholder="10, 13 or 17 digits"
                  value={formData.nidOrBirthCert}
                  onChange={e => setFormData({ ...formData, nidOrBirthCert: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14] focus:border-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Preferred Area in Bangladesh *
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-neutral-400 absolute left-3 top-3 pointer-events-none" />
                <select
                  required
                  value={formData.area}
                  onChange={e => setFormData({ ...formData, area: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-neutral-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#FF3B14] focus:border-transparent appearance-none"
                >
                  <option value="">Select your area…</option>
                  <DistrictOptions />
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Vehicle Type *
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'motorcycle', label: 'Motorcycle' },
                { id: 'bicycle', label: 'Bicycle' },
                { id: 'scooter', label: 'Electric Scooter' },
              ].map(v => (
                <button
                  type="button"
                  key={v.id}
                  onClick={() => setFormData({ ...formData, vehicleType: v.id as any })}
                  className={`py-2 px-3 text-xs font-medium rounded-lg border flex items-center justify-center gap-1.5 transition-colors ${
                    formData.vehicleType === v.id
                      ? 'border-[#FF3B14] bg-orange-50 text-[#FF3B14] font-semibold'
                      : 'border-neutral-200 text-neutral-600 hover:border-neutral-300'
                  }`}
                >
                  <Bike className="w-3.5 h-3.5" />
                  <span>{v.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Shift Availability
              </label>
              <select
                value={formData.availability}
                onChange={e => setFormData({ ...formData, availability: e.target.value as any })}
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#FF3B14] focus:border-transparent"
              >
                <option value="full-time">Full-Time (8+ hours daily)</option>
                <option value="part-time">Part-Time (Evenings / Peak Lunch)</option>
                <option value="weekends">Weekends & Holidays</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Prior Delivery Experience
              </label>
              <input
                type="text"
                placeholder="e.g. 1 year in parcel or courier"
                value={formData.experience}
                onChange={e => setFormData({ ...formData, experience: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14] focus:border-transparent"
              />
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
            <Link
              to="/rider/apply"
              onClick={handleReset}
              className="text-xs text-[#FF3B14] hover:underline font-bold"
            >
              Open Full Rider Onboarding &rarr;
            </Link>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="md" onClick={handleReset}>
                Cancel
              </Button>
              {submitError && <p className="text-xs text-rose-600 font-bold">{submitError}</p>}
              <Button type="submit" variant="primary" size="md" loading={loading}>
                Submit Quick Application
              </Button>
            </div>
          </div>
        </form>
      )}
    </Modal>
  );
};
