import React from 'react';
import { SectionHeading } from './common/SectionHeading';
import { Category } from '../types';
import { ArrowRight } from 'lucide-react';

interface CategoriesProps {
  categories: Category[];
  selectedCategory: string;
  onSelectCategory: (categoryId: string) => void;
}

export const Categories: React.FC<CategoriesProps> = ({
  categories,
  selectedCategory,
  onSelectCategory,
}) => {
  return (
    <section className="py-14 sm:py-20 bg-neutral-50/70 border-y border-neutral-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 sm:mb-12">
          <SectionHeading
            kicker="Explore Menus"
            title="What Are You"
            highlightText="Craving?"
            description="From traditional authentic biriyani to loaded burgers and crispy chicken, satisfy every craving in Bangladesh."
            align="left"
            className="mb-0 md:mb-0"
          />

          <div className="mt-4 md:mt-0 flex items-center gap-2">
            <button
              onClick={() => onSelectCategory('all')}
              className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-neutral-900 text-white'
                  : 'bg-white text-neutral-600 hover:text-neutral-900 border border-neutral-200'
              }`}
            >
              All Categories
            </button>
          </div>
        </div>

        {/* Categories Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 sm:gap-4">
          {categories.map(cat => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => onSelectCategory(isSelected ? 'all' : cat.id)}
                className={`group flex flex-col items-center text-center p-3 rounded-2xl transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B14] ${
                  isSelected
                    ? 'bg-white shadow-md ring-2 ring-[#FF3B14] scale-[1.02]'
                    : 'bg-white hover:bg-orange-50/40 border border-neutral-200/80 hover:border-orange-200 hover:shadow-xs'
                }`}
                aria-pressed={isSelected}
              >
                <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden mb-2.5">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
                  <span className="absolute bottom-1 right-1 text-sm select-none drop-shadow-sm">
                    {cat.icon}
                  </span>
                </div>

                <span className="text-xs sm:text-sm font-bold text-neutral-900 line-clamp-1 group-hover:text-[#FF3B14] transition-colors">
                  {cat.name}
                </span>

                <span className="text-[11px] text-neutral-400 font-medium mt-0.5">
                  {cat.count} items
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
