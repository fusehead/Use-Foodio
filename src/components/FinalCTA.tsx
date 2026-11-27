import React from 'react';
import { Button } from './common/Button';
import { ArrowRight, Smartphone, Sparkles } from 'lucide-react';

interface FinalCTAProps {
  onOrderNow: () => void;
  onDownloadApp: () => void;
}

export const FinalCTA: React.FC<FinalCTAProps> = ({ onOrderNow, onDownloadApp }) => {
  return (
    <section className="py-16 sm:py-24 bg-white relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#FF5E1E] via-[#FF3B14] to-[#E02600] text-white p-8 sm:p-12 lg:p-16 shadow-2xl">
          {/* Subtle decorative circles */}
          <div
            className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/10 blur-xl pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="absolute -bottom-20 -left-20 w-80 h-80 rounded-full bg-black/10 blur-2xl pointer-events-none"
            aria-hidden="true"
          />

          <div className="relative z-10 max-w-2xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center gap-1.5 bg-white/20 backdrop-blur-xs px-3.5 py-1 rounded-full text-xs font-semibold text-white">
              <Sparkles className="w-3.5 h-3.5 text-amber-200" />
              <span>Bangladesh's Own Food Delivery Platform</span>
            </div>

            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-tight">
              Hungry? Let's Get You Something Good.
            </h2>

            <p className="text-sm sm:text-base text-orange-100 max-w-xl mx-auto leading-relaxed">
              Discover great food from restaurants around you with Foodio. Freshly made, neatly packed, and delivered to your doorstep.
            </p>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Button
                variant="dark"
                size="lg"
                icon={<ArrowRight className="w-4 h-4 text-orange-400" />}
                iconPosition="right"
                onClick={onOrderNow}
                className="w-full sm:w-auto shadow-lg"
              >
                Order Now
              </Button>

              <Button
                variant="outline"
                size="lg"
                icon={<Smartphone className="w-4 h-4" />}
                onClick={onDownloadApp}
                className="w-full sm:w-auto bg-white/10 text-white border-white/30 hover:bg-white/20 hover:text-white"
              >
                Download App
              </Button>
            </div>

            <div className="text-[11px] text-orange-200 pt-2 font-medium">
              Order from restaurants in every division and district of Bangladesh.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
