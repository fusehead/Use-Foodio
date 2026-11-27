import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { usePartner } from '../../context/PartnerContext';
import { Button } from '../../components/common/Button';
import { FoodioLogo } from '../../components/common/FoodioLogo';
import { Store, User, Mail, Phone, Lock, ArrowRight } from 'lucide-react';

export const PartnerRegisterPage: React.FC = () => {
  const [restaurantName, setRestaurantName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { partnerRegister } = usePartner();
  const navigate = useNavigate();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restaurantName || !ownerName || !email || !phone || !password) {
      setError('Please fill in all required fields.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await partnerRegister({
        restaurantName,
        ownerName,
        email,
        phone,
      });
      // Redirect to onboarding/application flow
      navigate('/partner/apply');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50/60 pt-20 pb-20 flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white rounded-3xl p-6 sm:p-10 border border-neutral-200/90 shadow-xl space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-block mb-1">
            <FoodioLogo size="md" showTagline={false} />
          </Link>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-100 text-[#FF3B14] text-[11px] font-extrabold uppercase tracking-wide">
            <Store className="w-3.5 h-3.5" />
            <span>Merchant Onboarding</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111418] tracking-tight">
            Create Partner Account
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500">
            Start receiving delivery orders from hungry customers across Bangladesh.
          </p>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-neutral-700 mb-1">
              Restaurant Name *
            </label>
            <div className="relative">
              <Store className="w-4 h-4 text-neutral-400 absolute left-3 top-3.5" />
              <input
                type="text"
                required
                value={restaurantName}
                onChange={e => setRestaurantName(e.target.value)}
                placeholder="e.g. Sultan's Kitchen & Cafe"
                className="w-full pl-9 pr-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-neutral-700 mb-1">
              Owner / Representative Full Name *
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-neutral-400 absolute left-3 top-3.5" />
              <input
                type="text"
                required
                value={ownerName}
                onChange={e => setOwnerName(e.target.value)}
                placeholder="e.g. Tanvir Ahmed"
                className="w-full pl-9 pr-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-neutral-700 mb-1">
                Business Email *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-neutral-400 absolute left-3 top-3.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="contact@kitchen.bd"
                  className="w-full pl-9 pr-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-neutral-700 mb-1">
                Phone Number (+880) *
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-neutral-400 absolute left-3 top-3.5" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="01712345678"
                  className="w-full pl-9 pr-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-neutral-700 mb-1">
                Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-3.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-neutral-700 mb-1">
                Confirm Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-3.5" />
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              variant="primary"
              fullWidth
              size="lg"
              disabled={loading}
              icon={<ArrowRight className="w-4 h-4" />}
            >
              {loading ? 'Creating Account...' : 'Continue to Restaurant Profile →'}
            </Button>
          </div>
        </form>

        <div className="text-center pt-2 text-xs text-neutral-500">
          Already registered as a partner?{' '}
          <Link
            to="/partner/login"
            className="font-bold text-[#FF3B14] hover:underline"
          >
            Partner Login
          </Link>
        </div>
      </div>
    </div>
  );
};
