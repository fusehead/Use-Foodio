import React from 'react';
import { Button } from './common/Button';
import {
  Store,
  CheckCircle2,
  TrendingUp,
  BarChart3,
  Smartphone,
  Users,
  ArrowRight,
} from 'lucide-react';

interface RestaurantPartnerProps {
  onOpenPartnerModal: () => void;
}

export const RestaurantPartner: React.FC<RestaurantPartnerProps> = ({
  onOpenPartnerModal,
}) => {
  const features = [
    'Reach local customers across Bangladesh',
    'Receive seamless online orders directly on tablet/phone',
    'Easily manage and customize your digital menu & pricing',
    'Real-time order tracking and dispatch coordination',
    'Grow your business revenue with low commission launch tiers',
  ];

  return (
    <section id="partner" className="py-16 sm:py-24 bg-white relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-br from-orange-50/70 via-rose-50/30 to-amber-50/40 rounded-3xl p-6 sm:p-10 lg:p-14 border border-orange-100/90 shadow-sm relative overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Content */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-[#FF3B14]">
                <Store className="w-4 h-4" />
                <span>Restaurant Partnerships · Bangladesh</span>
              </div>

              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#111418] tracking-tight leading-tight">
                Grow Your Restaurant{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF5E1E] to-[#FF2E00]">
                  With Foodio
                </span>
              </h2>

              <p className="text-sm sm:text-base text-neutral-600 leading-relaxed max-w-xl">
                Reach more customers, manage your orders, and grow your business with Foodio. Whether you are an established restaurant or a popular street diner anywhere in Bangladesh, Foodio puts your kitchen on the digital map.
              </p>

              {/* Bullet Features List */}
              <div className="space-y-3 pt-1">
                {features.map((feature, i) => (
                  <div key={i} className="flex items-start gap-3 text-xs sm:text-sm text-neutral-700">
                    <CheckCircle2 className="w-5 h-5 text-[#FF3B14] shrink-0 mt-0.5" />
                    <span className="font-medium">{feature}</span>
                  </div>
                ))}
              </div>

              {/* Actions */}
              <div className="pt-4 flex flex-col sm:flex-row items-center gap-3">
                <Button
                  variant="primary"
                  size="lg"
                  icon={<ArrowRight className="w-4 h-4" />}
                  iconPosition="right"
                  onClick={onOpenPartnerModal}
                  className="w-full sm:w-auto shadow-md"
                >
                  Partner With Foodio
                </Button>

                <Button
                  variant="outline"
                  size="lg"
                  onClick={onOpenPartnerModal}
                  className="w-full sm:w-auto bg-white"
                >
                  Learn More & Apply
                </Button>
              </div>

              <p className="text-[11px] text-neutral-400">
                * Zero onboarding fees for the first 50 registered Bangladesh restaurants.
              </p>
            </div>

            {/* Right Graphic / Merchant Portal Mockup */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="w-full max-w-md bg-white rounded-2xl p-6 shadow-xl border border-neutral-100 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-orange-100 text-[#FF3B14] flex items-center justify-center font-bold">
                      <BarChart3 className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-neutral-900">Foodio Merchant Hub</div>
                      <div className="text-[10px] text-neutral-400">Store Status: Online</div>
                    </div>
                  </div>
                  <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Receiving Orders
                  </span>
                </div>

                {/* Simulated Order Alert */}
                <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-100 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-neutral-900">New Order #4081</div>
                    <div className="text-[10px] text-neutral-500">2x Beef Tower Burger · Station Rd</div>
                  </div>
                  <span className="text-xs font-bold text-[#FF3B14] bg-orange-100/70 px-2 py-1 rounded-lg">
                    Accept (৳480)
                  </span>
                </div>

                {/* Metric highlights (honest merchant benefits) */}
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-100 text-center">
                    <TrendingUp className="w-4 h-4 text-[#FF3B14] mx-auto mb-1" />
                    <div className="text-xs font-bold text-neutral-900">More Customers</div>
                    <div className="text-[10px] text-neutral-500">Direct doorstep reach</div>
                  </div>
                  <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-100 text-center">
                    <Users className="w-4 h-4 text-emerald-600 mx-auto mb-1" />
                    <div className="text-xs font-bold text-neutral-900">Dedicated Fleet</div>
                    <div className="text-[10px] text-neutral-500">No rider hiring needed</div>
                  </div>
                </div>

                <div className="pt-2 text-center text-xs text-neutral-500 border-t border-neutral-100">
                  Join Bangladesh's premier restaurant collective
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
