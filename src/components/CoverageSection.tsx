import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SectionHeading } from './common/SectionHeading';
import { ALL_BANGLADESH, LAUNCH_DISTRICTS, LAUNCH_DIVISIONS, districtOf } from '../data/bangladeshLocations';
import { useLocation } from '../context/LocationContext';
import { getStoredRestaurants } from '../services/restaurantStorage';
import { MapPin, Search, X, ArrowRight, ChevronRight, Store, Layers, Map as MapIcon } from 'lucide-react';

/** restaurants per district, counted the same way the Restaurants page filters by location */
function countByDistrict(): Record<string, number> {
  const counts: Record<string, number> = {};
  getStoredRestaurants().forEach(r => {
    const byLocation = districtOf(r.location);
    const district = LAUNCH_DISTRICTS.includes(byLocation) ? byLocation : districtOf(r.area);
    if (LAUNCH_DISTRICTS.includes(district)) counts[district] = (counts[district] || 0) + 1;
  });
  return counts;
}

export const CoverageSection: React.FC = () => {
  const [activeId, setActiveId] = useState(LAUNCH_DIVISIONS[0].id);
  const [query, setQuery] = useState('');
  const [counts, setCounts] = useState<Record<string, number>>(() => countByDistrict());
  const { selectedLocation, setSelectedLocation } = useLocation();
  const navigate = useNavigate();

  // keep the counts live while restaurants are added / opened / removed
  useEffect(() => {
    const refresh = () => setCounts(countByDistrict());
    refresh();
    window.addEventListener('foodio_restaurants_updated', refresh);
    return () => window.removeEventListener('foodio_restaurants_updated', refresh);
  }, []);

  const active = LAUNCH_DIVISIONS.find(d => d.id === activeId) || LAUNCH_DIVISIONS[0];
  const totalRestaurants = Object.keys(counts).reduce((sum, k) => sum + counts[k], 0);
  const liveDistricts = Object.keys(counts).length;
  const divisionCount = (id: string) =>
    (LAUNCH_DIVISIONS.find(d => d.id === id)?.districts || []).reduce((sum, x) => sum + (counts[x.name] || 0), 0);

  const q = query.trim().toLowerCase();
  const shown = useMemo(() => {
    const pool = q
      ? LAUNCH_DIVISIONS.flatMap(div => div.districts.map(x => ({ ...x, division: div.name })))
      : active.districts.map(x => ({ ...x, division: active.name }));
    const filtered = q ? pool.filter(x => x.name.toLowerCase().includes(q) || x.bn.includes(query.trim())) : pool;
    // districts that already have restaurants come first
    return [...filtered].sort((a, b) => (counts[b.name] || 0) - (counts[a.name] || 0));
  }, [q, query, active, counts]);

  const pickDistrict = (name: string) => {
    setSelectedLocation(name);
    navigate('/restaurants');
  };

  const browseAll = () => {
    setSelectedLocation(ALL_BANGLADESH);
    navigate('/restaurants');
  };

  return (
    <section id="coverage" className="py-16 sm:py-24 bg-neutral-50/70 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          kicker="Nationwide"
          title="Food delivery across"
          highlightText="Bangladesh."
          description="From Dhaka to Sylhet, Chattogram to Rangpur — pick your district and discover the restaurants delivering to you."
        />

        {/* Numbers */}
        <div className="grid grid-cols-3 gap-3 sm:gap-4 max-w-2xl mx-auto -mt-2 mb-8">
          {[
            { icon: <Layers className="w-4 h-4" />, value: LAUNCH_DIVISIONS.length, label: 'Divisions' },
            { icon: <MapIcon className="w-4 h-4" />, value: LAUNCH_DISTRICTS.length, label: 'Districts' },
            { icon: <Store className="w-4 h-4" />, value: totalRestaurants, label: 'Restaurants live' },
          ].map(stat => (
            <div key={stat.label} className="bg-white border border-neutral-200 rounded-2xl px-3 py-3 sm:py-4 text-center shadow-xs">
              <div className="mx-auto mb-1.5 w-8 h-8 rounded-xl bg-orange-50 text-[#FF3B14] flex items-center justify-center">
                {stat.icon}
              </div>
              <div className="text-xl sm:text-2xl font-extrabold text-[#111418] leading-none">{stat.value}</div>
              <div className="mt-1 text-[10px] sm:text-xs font-semibold text-neutral-500">{stat.label}</div>
            </div>
          ))}
        </div>

        <div className="bg-white border border-neutral-200 rounded-3xl shadow-sm overflow-hidden">
          <div className="grid lg:grid-cols-[17rem_1fr]">
            {/* Divisions */}
            <div className="p-4 sm:p-5 lg:border-r border-b lg:border-b-0 border-neutral-100 bg-neutral-50/60">
              <div className="hidden lg:block text-[11px] font-bold uppercase tracking-widest text-neutral-400 mb-3 px-2">
                Divisions
              </div>
              <div className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0 scrollbar-none">
                {LAUNCH_DIVISIONS.map(div => {
                  const isActive = div.id === activeId && !q;
                  const n = divisionCount(div.id);
                  return (
                    <button
                      key={div.id}
                      type="button"
                      onClick={() => {
                        setActiveId(div.id);
                        setQuery('');
                      }}
                      className={`shrink-0 lg:w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                        isActive
                          ? 'bg-white border-[#FF3B14]/40 shadow-sm ring-2 ring-[#FF3B14]/10'
                          : 'bg-transparent border-transparent hover:bg-white hover:border-neutral-200'
                      }`}
                    >
                      <span className="min-w-0">
                        <span className={`block text-sm font-bold ${isActive ? 'text-[#FF3B14]' : 'text-neutral-800'}`}>
                          {div.name}
                        </span>
                        <span className="block text-[11px] text-neutral-400 font-medium">
                          {div.bn} · {div.districts.length} districts
                        </span>
                      </span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        {n > 0 && (
                          <span className="px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                            {n}
                          </span>
                        )}
                        <ChevronRight
                          className={`hidden lg:block w-4 h-4 ${isActive ? 'text-[#FF3B14]' : 'text-neutral-300'}`}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Districts */}
            <div className="p-4 sm:p-6 flex flex-col">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-[#111418]">
                    {q ? `Search results` : `${active.name} Division`}
                    {!q && <span className="ml-2 text-sm font-medium text-neutral-400">{active.bn}</span>}
                  </h3>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    {q
                      ? `${shown.length} ${shown.length === 1 ? 'district' : 'districts'} found`
                      : `${active.districts.length} districts · ${active.districts.filter(x => counts[x.name]).length} with restaurants`}
                  </p>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    placeholder="Search any district..."
                    className="w-full pl-9 pr-8 py-2 text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14] focus:border-transparent"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {shown.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5">
                  {shown.map(dist => {
                    const n = counts[dist.name] || 0;
                    const isSel = dist.name === selectedLocation;
                    return (
                      <button
                        key={dist.name}
                        type="button"
                        onClick={() => pickDistrict(dist.name)}
                        className={`group text-left p-3 rounded-2xl border transition-all cursor-pointer ${
                          isSel
                            ? 'bg-[#FF3B14] border-[#FF3B14] text-white shadow-md shadow-[#FF3B14]/20'
                            : n > 0
                            ? 'bg-white border-neutral-200 hover:border-[#FF3B14]/50 hover:shadow-md'
                            : 'bg-neutral-50 border-neutral-100 hover:border-neutral-300'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                              isSel ? 'bg-white/20 text-white' : n > 0 ? 'bg-orange-50 text-[#FF3B14]' : 'bg-neutral-100 text-neutral-400'
                            }`}
                          >
                            <MapPin className="w-3.5 h-3.5" />
                          </span>
                          <ArrowRight
                            className={`w-3.5 h-3.5 mt-1.5 opacity-0 group-hover:opacity-100 transition-opacity ${
                              isSel ? 'text-white' : 'text-[#FF3B14]'
                            }`}
                          />
                        </div>
                        <div className={`mt-2 text-sm font-bold truncate ${isSel ? 'text-white' : n > 0 ? 'text-neutral-900' : 'text-neutral-600'}`}>
                          {dist.name}
                        </div>
                        <div className={`text-[11px] font-medium truncate ${isSel ? 'text-white/80' : 'text-neutral-400'}`}>
                          {dist.bn}
                          {q && <span> · {dist.division}</span>}
                        </div>
                        <div
                          className={`mt-2 inline-flex items-center gap-1 text-[10px] font-bold ${
                            isSel ? 'text-white' : n > 0 ? 'text-emerald-600' : 'text-neutral-400'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${isSel ? 'bg-white' : n > 0 ? 'bg-emerald-500' : 'bg-neutral-300'}`} />
                          {n > 0 ? `${n} ${n === 1 ? 'restaurant' : 'restaurants'}` : 'Coming soon'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="py-12 text-center rounded-2xl border border-dashed border-neutral-200 bg-neutral-50">
                  <p className="text-sm font-semibold text-neutral-700">No district found for “{query}”</p>
                  <p className="text-xs text-neutral-400 mt-1">Check the spelling, or pick a division on the left.</p>
                </div>
              )}

              {/* Footer actions */}
              <div className="mt-6 pt-5 border-t border-neutral-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-neutral-500">
                  {liveDistricts > 0
                    ? `Live in ${liveDistricts} ${liveDistricts === 1 ? 'district' : 'districts'} — more districts are opening soon.`
                    : 'Restaurants and riders are onboarded district by district.'}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={browseAll}
                    className="px-4 py-2 rounded-xl bg-[#111418] hover:bg-black text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <span>Browse all Bangladesh</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <Link
                    to="/partner/apply"
                    className="px-4 py-2 rounded-xl bg-white hover:bg-neutral-50 border border-neutral-200 text-neutral-800 text-xs font-bold transition-colors"
                  >
                    Open a restaurant here
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
