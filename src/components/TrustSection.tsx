import React from 'react';
import { Store, Zap, Smartphone, ShieldCheck } from 'lucide-react';

export const TrustSection: React.FC = () => {
  const trustItems = [
    {
      icon: <Store className="w-6 h-6 text-[#FF3B14]" />,
      title: 'Local Restaurants',
      subtitle: 'Bangladesh Flavors',
      description:
        'Partnering directly with local kitchens in your own district for authentic tastes.',
    },
    {
      icon: <Zap className="w-6 h-6 text-[#FF7A00]" />,
      title: 'Fast Delivery',
      subtitle: 'Optimized Routing',
      description:
        'Local Bangladesh dispatch ensuring your food arrives piping hot without long delays or cold meals.',
    },
    {
      icon: <Smartphone className="w-6 h-6 text-[#FF3B14]" />,
      title: 'Easy Ordering',
      subtitle: 'Seamless Experience',
      description:
        'Clean digital menus, clear transparent pricing, and simple order tracking right from your mobile device.',
    },
    {
      icon: <ShieldCheck className="w-6 h-6 text-emerald-600" />,
      title: 'Trusted Service',
      subtitle: 'Backed by MABC Technologies',
      description:
        'Professional rider training, tamper-evident packaging, and friendly customer care for every order.',
    },
  ];

  return (
    <section className="py-12 sm:py-16 bg-white border-y border-neutral-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section kicker without pill */}
        <div className="text-center mb-8 sm:mb-12">
          <div className="flex items-center justify-center gap-2 text-xs font-bold tracking-widest uppercase text-[#FF3B14] mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FF3B14]" />
            <span>Made for Bangladesh</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#111418] tracking-tight">
            Why Food Delivery with Foodio?
          </h2>
          <p className="mt-2 text-sm text-neutral-500 max-w-xl mx-auto">
            Built from the ground up to solve food ordering challenges for the people and eateries of Bangladesh.
          </p>
        </div>

        {/* 4 Trust Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {trustItems.map((item, idx) => (
            <div
              key={idx}
              className="p-6 rounded-2xl bg-neutral-50/70 border border-neutral-100/90 hover:border-orange-200/80 hover:bg-orange-50/20 transition-all duration-200 group"
            >
              <div className="w-12 h-12 rounded-xl bg-white border border-neutral-100 shadow-xs flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                {item.icon}
              </div>
              <div className="text-[11px] font-semibold tracking-wide uppercase text-neutral-400 mb-0.5">
                {item.subtitle}
              </div>
              <h3 className="text-lg font-bold text-neutral-900 tracking-tight group-hover:text-[#FF3B14] transition-colors">
                {item.title}
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-neutral-600 leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
