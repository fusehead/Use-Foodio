import React from 'react';
import { SectionHeading } from './common/SectionHeading';
import { Compass, ShoppingBag, Navigation, Smile } from 'lucide-react';

export const HowItWorks: React.FC = () => {
  const steps = [
    {
      step: '01',
      title: 'Discover',
      tagline: 'Explore Bangladesh Menus',
      description: 'Find restaurants and explore menus around you with transparent pricing and photos.',
      icon: <Compass className="w-6 h-6 text-[#FF3B14]" />,
    },
    {
      step: '02',
      title: 'Order',
      tagline: 'Customized Your Way',
      description: 'Choose your favorite food, add notes or extras, and place your order easily in taps.',
      icon: <ShoppingBag className="w-6 h-6 text-[#FF7A00]" />,
    },
    {
      step: '03',
      title: 'Track',
      tagline: 'Live Dispatch Updates',
      description: 'Follow your order from restaurant preparation to delivery with real-time rider status.',
      icon: <Navigation className="w-6 h-6 text-[#FF3B14]" />,
    },
    {
      step: '04',
      title: 'Enjoy',
      tagline: 'Hot & Fresh Arrival',
      description: 'Receive your food at your doorstep, pay conveniently, and relish every single bite.',
      icon: <Smile className="w-6 h-6 text-emerald-600" />,
    },
  ];

  return (
    <section id="how-it-works" className="py-16 sm:py-24 bg-white relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          kicker="Simple & Fast"
          title="How Foodio"
          highlightText="Works"
          description="Getting your favorite meal delivered to your doorstep in Bangladesh is as effortless as 1-2-3-4."
        />

        <div className="relative mt-8 sm:mt-12">
          {/* Connector line on desktop */}
          <div
            className="hidden lg:block absolute top-1/2 left-[12%] right-[12%] -translate-y-6 h-0.5 border-t-2 border-dashed border-orange-200/80 -z-0"
            aria-hidden="true"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 relative z-10">
            {steps.map(s => (
              <div
                key={s.step}
                className="bg-white rounded-2xl p-6 border border-neutral-100 shadow-sm hover:shadow-md transition-shadow relative flex flex-col items-center text-center group"
              >
                {/* Step indicator number */}
                <div className="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                  {s.icon}
                </div>

                <div className="text-xs font-bold text-[#FF3B14] tracking-widest uppercase mb-1">
                  Step {s.step}
                </div>

                <h3 className="text-xl font-bold text-neutral-900 tracking-tight">
                  {s.title}
                </h3>

                <p className="text-xs font-medium text-neutral-400 mt-0.5 mb-2">
                  {s.tagline}
                </p>

                <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                  {s.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
