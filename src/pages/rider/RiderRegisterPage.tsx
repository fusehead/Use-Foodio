import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useRider } from '../../context/RiderContext';
import { Button } from '../../components/common/Button';
import { FoodioLogo } from '../../components/common/FoodioLogo';
import { Bike, User, Phone, Mail, MapPin, Lock, ArrowRight, ShieldCheck } from 'lucide-react';
import { DistrictOptions } from '../../components/common/DistrictOptions';
import { LAUNCH_DISTRICTS } from '../../data/bangladeshLocations';

export const RiderRegisterPage: React.FC = () => {
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    area: LAUNCH_DISTRICTS[0] || '',
    password: '',
    confirmPassword: '',
    agreeTerms: true,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { riderRegister } = useRider();
  const navigate = useNavigate();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName || !formData.phone) {
      setError('Please fill out all required fields.');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await riderRegister({
        fullName: formData.fullName,
        phone: formData.phone,
        email: formData.email,
        area: formData.area,
      });
      navigate('/rider/verify');
    } catch {
      setError('Could not complete registration. Please check inputs.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-900 text-white pt-20 pb-20 flex items-center justify-center p-4 relative overflow-hidden">
      <div
        className="absolute top-1/4 -left-20 w-80 h-80 bg-[#FF3B14]/15 rounded-full blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      <div className="w-full max-w-lg bg-neutral-950 rounded-3xl p-6 sm:p-10 border border-neutral-800 shadow-2xl space-y-6 relative z-10">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <Link to="/" className="inline-block mb-1">
            <FoodioLogo size="md" showTagline={false} />
          </Link>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/10 text-orange-400 text-[11px] font-extrabold uppercase tracking-wide border border-orange-500/20">
            <Bike className="w-3.5 h-3.5" />
            <span>Join Foodio Fleet</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Create Rider Account
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400">
            Fast sign up for delivery partners in Bangladesh. Or complete our full application for faster approval.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-neutral-300 uppercase tracking-wider mb-1.5">
              Full Name *
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-neutral-500 absolute left-3.5 top-3.5" />
              <input
                type="text"
                required
                value={formData.fullName}
                onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                placeholder="e.g. Rafiqul Islam"
                className="w-full pl-10 pr-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-neutral-300 uppercase tracking-wider mb-1.5">
                Phone Number *
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-neutral-500 absolute left-3.5 top-3.5" />
                <input
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="01812-XXXXXX"
                  className="w-full pl-10 pr-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-300 uppercase tracking-wider mb-1.5">
                Primary Delivery Area *
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-neutral-500 absolute left-3.5 top-3.5" />
                <select
                  value={formData.area}
                  onChange={e => setFormData({ ...formData, area: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-sm text-white focus:outline-none focus:border-[#FF3B14]"
                >
                  <DistrictOptions />
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-300 uppercase tracking-wider mb-1.5">
              Email Address (Optional)
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-neutral-500 absolute left-3.5 top-3.5" />
              <input
                type="email"
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                placeholder="rider@example.com"
                className="w-full pl-10 pr-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-neutral-300 uppercase tracking-wider mb-1.5">
                Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-neutral-500 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  value={formData.password}
                  onChange={e => setFormData({ ...formData, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-300 uppercase tracking-wider mb-1.5">
                Confirm Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-neutral-500 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  value={formData.confirmPassword}
                  onChange={e => setFormData({ ...formData, confirmPassword: e.target.value })}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
                />
              </div>
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-neutral-400 cursor-pointer pt-2">
            <input
              type="checkbox"
              required
              checked={formData.agreeTerms}
              onChange={e => setFormData({ ...formData, agreeTerms: e.target.checked })}
              className="mt-0.5 rounded border-neutral-700 bg-neutral-900 text-[#FF3B14] focus:ring-[#FF3B14]"
            />
            <span>
              I agree to the Foodio Delivery Partner terms of service, safe road rules, and dispatch guidelines.
            </span>
          </label>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={loading}
            className="w-full justify-center shadow-lg shadow-[#FF3B14]/20"
          >
            <span>Register & Proceed to Verification</span>
            <ArrowRight className="w-4 h-4 ml-1.5" />
          </Button>
        </form>

        <div className="pt-4 border-t border-neutral-800 text-center space-y-2">
          <p className="text-xs text-neutral-400">
            Already have a Rider Account?{' '}
            <Link to="/rider/login" className="text-orange-400 font-bold hover:underline">
              Login here
            </Link>
          </p>
          <p className="text-xs text-neutral-500">
            Want to complete full vehicle & document application?{' '}
            <Link to="/rider/apply" className="text-neutral-300 underline">
              Multi-Step Application
            </Link>
          </p>
        </div>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-neutral-500">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          <span>Demo Account Creation • Bangladesh Fleet</span>
        </div>
      </div>
    </div>
  );
};
