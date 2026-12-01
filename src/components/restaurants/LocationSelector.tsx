import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from '../../context/LocationContext';
import { ALL_BANGLADESH, LAUNCH_DIVISIONS } from '../../data/bangladeshLocations';
import { MapPin, ChevronDown, Check, Search } from 'lucide-react';

interface LocationSelectorProps {
  className?: string;
  compact?: boolean;
}

export const LocationSelector: React.FC<LocationSelectorProps> = ({
  className = '',
  compact = false,
}) => {
  const { selectedLocation, setSelectedLocation } = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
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

  const choose = (loc: string) => {
    setSelectedLocation(loc);
    setIsOpen(false);
    setQuery('');
  };

  const q = query.trim().toLowerCase();
  const groups = LAUNCH_DIVISIONS.map(div => ({
    ...div,
    districts: div.districts.filter(
      x => !q || x.name.toLowerCase().includes(q) || x.bn.includes(query.trim())
    ),
  })).filter(div => div.districts.length > 0);

  const Row: React.FC<{ value: string; label?: string }> = ({ value, label }) => {
    const isSelected = value === selectedLocation;
    return (
      <button
        type="button"
        onClick={() => choose(value)}
        className={`w-full px-3 py-2 text-xs font-semibold flex items-center justify-between transition-colors text-left ${
          isSelected ? 'bg-orange-50 text-[#FF3B14]' : 'text-neutral-700 hover:bg-neutral-50'
        }`}
        role="option"
        aria-selected={isSelected}
      >
        <span className="flex items-center gap-2">
          <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-[#FF3B14]' : 'bg-neutral-300'}`} />
          {label || value}
        </span>
        {isSelected && <Check className="w-3.5 h-3.5 text-[#FF3B14]" />}
      </button>
    );
  };

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 rounded-xl transition-all cursor-pointer select-none text-left ${
          compact
            ? 'px-2.5 py-1.5 text-xs bg-neutral-100 hover:bg-neutral-200/80 text-neutral-800'
            : 'px-3.5 py-2.5 bg-white border border-neutral-200 hover:border-neutral-300 text-sm shadow-xs'
        }`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <MapPin className={`${compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-[#FF3B14] shrink-0`} />
        <div className="flex-1 truncate">
          {!compact && (
            <span className="text-[10px] uppercase font-bold text-neutral-400 block leading-tight">
              Location
            </span>
          )}
          <span className={`font-bold text-neutral-900 block truncate ${compact ? 'max-w-[9rem] font-semibold' : ''}`}>{selectedLocation}</span>
        </div>
        <ChevronDown className={`w-3.5 h-3.5 text-neutral-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div
          className="absolute left-0 top-full mt-1.5 w-72 bg-white rounded-2xl shadow-xl border border-neutral-100 py-2 z-50 animate-fadeIn"
          role="listbox"
        >
          <div className="px-3 pb-2 border-b border-neutral-100">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search district..."
                className="w-full pl-8 pr-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-lg focus:outline-none focus:border-[#FF3B14]"
                autoFocus
              />
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto py-1">
            {(!q || 'all bangladesh'.includes(q)) && (
              <div className="pb-1 mb-1 border-b border-neutral-100">
                <Row value={ALL_BANGLADESH} />
              </div>
            )}
            {groups.map(div => (
              <div key={div.id}>
                <div className="px-3 pt-2 pb-1 text-[10px] font-bold text-neutral-400 uppercase tracking-wider">
                  {div.name} Division
                </div>
                {div.districts.map(x => (
                  <Row key={x.name} value={x.name} />
                ))}
              </div>
            ))}
            {groups.length === 0 && !'all bangladesh'.includes(q) && (
              <div className="px-3 py-4 text-xs text-neutral-400 text-center">No district found.</div>
            )}
          </div>

          <div className="px-3 pt-2 pb-1 border-t border-neutral-100 text-[10px] text-neutral-400">
            {selectedLocation === ALL_BANGLADESH ? 'Showing restaurants from all of Bangladesh' : `Showing restaurants delivering to ${selectedLocation}`}
          </div>
        </div>
      )}
    </div>
  );
};
