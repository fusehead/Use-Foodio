import React, { useState, useRef, useEffect } from 'react';
import { ArrowUpDown, ChevronDown, Check } from 'lucide-react';

export type SortOption =
  | 'recommended'
  | 'rating'
  | 'deliveryTime'
  | 'deliveryFee'
  | 'priceAsc'
  | 'priceDesc';

interface SortDropdownProps {
  value: SortOption;
  onChange: (value: SortOption) => void;
}

const SORT_OPTIONS: { id: SortOption; label: string }[] = [
  { id: 'recommended', label: 'Recommended' },
  { id: 'rating', label: 'Rating: High to Low' },
  { id: 'deliveryTime', label: 'Fastest Delivery' },
  { id: 'deliveryFee', label: 'Lowest Delivery Fee' },
  { id: 'priceAsc', label: 'Price: Low to High' },
  { id: 'priceDesc', label: 'Price: High to Low' },
];

export const SortDropdown: React.FC<SortDropdownProps> = ({ value, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentLabel = SORT_OPTIONS.find(o => o.id === value)?.label || 'Sort By';

  return (
    <div className="relative shrink-0" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 bg-white border border-neutral-200 hover:border-neutral-300 rounded-xl text-xs font-semibold text-neutral-800 shadow-xs cursor-pointer select-none"
      >
        <ArrowUpDown className="w-3.5 h-3.5 text-neutral-500" />
        <span>Sort: {currentLabel}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-neutral-400 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-1.5 w-52 bg-white rounded-2xl shadow-xl border border-neutral-100 py-1.5 z-40 animate-fadeIn">
          {SORT_OPTIONS.map(opt => {
            const isSelected = opt.id === value;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  onChange(opt.id);
                  setIsOpen(false);
                }}
                className={`w-full px-3.5 py-2 text-xs font-semibold flex items-center justify-between transition-colors text-left ${
                  isSelected
                    ? 'bg-orange-50 text-[#FF3B14]'
                    : 'text-neutral-700 hover:bg-neutral-50'
                }`}
              >
                <span>{opt.label}</span>
                {isSelected && <Check className="w-3.5 h-3.5 text-[#FF3B14]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
