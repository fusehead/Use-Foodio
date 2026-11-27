import React from 'react';
import { SectionHeading } from './common/SectionHeading';
import { Testimonial } from '../types';
import { Star, MessageSquareQuote, Check } from 'lucide-react';

interface TestimonialsProps {
  testimonials: Testimonial[];
}

export const Testimonials: React.FC<TestimonialsProps> = ({ testimonials }) => {
  return (
    <section className="py-16 sm:py-24 bg-neutral-50/60 border-t border-neutral-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          kicker="Community Voices"
          title="What People Think About"
          highlightText="Foodio"
          description="Early launch feedback and beta community impressions from food lovers and local foodies across Bangladesh."
        />

        {/* Demo label reminder */}
        <div className="text-center mb-8">
          <span className="text-[11px] text-neutral-400 font-medium">
            * Sample preview feedback collected during early pilot onboarding in Bangladesh.
          </span>
        </div>

        {/* Testimonials Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {testimonials.map(item => (
            <div
              key={item.id}
              className="bg-white rounded-2xl p-6 border border-neutral-200/80 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                {/* Rating stars & Quote icon */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-1">
                    {[...Array(item.rating)].map((_, i) => (
                      <Star
                        key={i}
                        className="w-4 h-4 fill-amber-400 text-amber-400"
                      />
                    ))}
                  </div>
                  <MessageSquareQuote className="w-5 h-5 text-orange-200" />
                </div>

                <p className="text-xs sm:text-sm text-neutral-700 leading-relaxed italic">
                  "{item.review}"
                </p>
              </div>

              {/* Author & Area unboxed */}
              <div className="mt-5 pt-4 border-t border-neutral-100">
                <div className="font-bold text-sm text-neutral-900 flex items-center justify-between">
                  <span>{item.name}</span>
                  {item.isDemo && (
                    <span className="text-[10px] text-neutral-400 font-normal">
                      Launch Beta
                    </span>
                  )}
                </div>
                <div className="text-xs text-neutral-500 mt-0.5">
                  {item.area}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
