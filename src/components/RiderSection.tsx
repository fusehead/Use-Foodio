import React from 'react';
import { Button } from './common/Button';
import {
  Bike,
  Clock,
  Wallet,
  Smartphone,
  Shield,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

interface RiderSectionProps {
  onOpenRiderModal: () => void;
}

export const RiderSection: React.FC<RiderSectionProps> = ({ onOpenRiderModal }) => {
  const benefits = [
    {
      icon: <Clock className="w-5 h-5 text-[#FF3B14]" />,
      title: 'Flexible Working Hours',
      description: 'Choose when you want to ride — full-time shifts, student evening hours, or weekend surges.',
    },
    {
      icon: <Wallet className="w-5 h-5 text-[#FF7A00]" />,
      title: 'Reliable Weekly Payouts',
      description: 'Transparent delivery fee payouts plus customer tips delivered straight to your bKash or Nagad wallet.',
    },
    {
      icon: <Smartphone className="w-5 h-5 text-blue-600" />,
      title: 'Smart Rider App',
      description: 'Automated turn-by-turn routing across Bangladesh alleys and main roads with quick pickup alerts.',
    },
    {
      icon: <Shield className="w-5 h-5 text-emerald-600" />,
      title: 'Safety & Gear Support',
      description: 'Thermal insulated Foodio backpack, branded rider jersey, and responsive dispatch safety assistance.',
    },
  ];

  return (
    <section id="riders" className="py-16 sm:py-24 bg-neutral-900 text-white relative overflow-hidden">
      {/* Background accents */}
      <div
        className="absolute top-1/2 left-0 -translate-y-1/2 w-80 h-80 bg-[#FF3B14]/15 rounded-full blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Rider Visual & Fleet Card */}
          <div className="lg:col-span-5 order-2 lg:order-1">
            <div className="relative mx-auto max-w-md">
              <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-neutral-800">
                <div className="w-full h-[400px] bg-gradient-to-br from-[#FF3B14]/30 via-neutral-800 to-neutral-900 flex items-center justify-center">
                  <Bike className="w-24 h-24 text-white/15" />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-neutral-950/40 to-transparent" />

                <div className="absolute bottom-6 left-6 right-6 text-white">
                  <div className="inline-flex items-center gap-2 bg-[#FF3B14] px-3 py-1 rounded-full text-xs font-bold mb-2">
                    <Bike className="w-3.5 h-3.5" /> Foodio Fleet Bangladesh
                  </div>
                  <h3 className="text-xl font-bold">Ride & Earn With Respect</h3>
                  <p className="text-xs text-neutral-300 mt-1">
                    Join an honest, supportive team powering deliveries for your local community.
                  </p>
                </div>
              </div>

              {/* Floating Stat card */}
              <div className="absolute -bottom-5 -right-4 bg-neutral-800/95 backdrop-blur-md border border-neutral-700 p-3.5 rounded-2xl shadow-xl hidden sm:flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">Instant Kit Handover</div>
                  <div className="text-[10px] text-neutral-400">Fast local orientation in Sadar</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Content */}
          <div className="lg:col-span-7 order-1 lg:order-2 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-[#FF5E1E]">
              <Bike className="w-4 h-4" />
              <span>Become a Foodio Rider</span>
            </div>

            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-tight">
              Ride With{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF7A00] to-[#FF3B14]">
                Foodio
              </span>
            </h2>

            <p className="text-sm sm:text-base text-neutral-300 leading-relaxed max-w-xl mx-auto lg:mx-0">
              Join Foodio as a delivery rider and become part of Bangladesh’s growing food delivery network. Enjoy the freedom of open roads, flexible hours, and steady weekly earnings.
            </p>

            {/* Benefits Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-left">
              {benefits.map((b, i) => (
                <div key={i} className="p-4 rounded-2xl bg-neutral-800/60 border border-neutral-700/60">
                  <div className="w-9 h-9 rounded-xl bg-neutral-700/60 flex items-center justify-center mb-3">
                    {b.icon}
                  </div>
                  <h4 className="text-sm font-bold text-white">{b.title}</h4>
                  <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
                    {b.description}
                  </p>
                </div>
              ))}
            </div>

            {/* CTA */}
            <div className="pt-3 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
              <Button
                variant="primary"
                size="lg"
                icon={<ArrowRight className="w-4 h-4" />}
                iconPosition="right"
                onClick={onOpenRiderModal}
                className="w-full sm:w-auto shadow-lg shadow-[#FF3B14]/30"
              >
                Become a Rider
              </Button>
              <span className="text-xs text-neutral-400">
                Motorcycle or Bicycle riders welcome in Bangladesh
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
