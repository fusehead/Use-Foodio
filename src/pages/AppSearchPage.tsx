import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Search, X, Store, UtensilsCrossed, Plus, Clock, Flame } from 'lucide-react';
import { FoodioAPI } from '../services/api';
import { Restaurant, MenuItem } from '../types';
import { FoodQuickViewModal } from '../components/food/FoodQuickViewModal';
import { EmptyState } from '../components/common/EmptyState';
import { getStoredRestaurants } from '../services/restaurantStorage';
import { ExploreRow } from './AppExplorePage';

const POPULAR = ['Burger', 'Kacchi', 'Pizza', 'Chicken', 'Chinese', 'Chai'];
const RECENT_KEY = 'foodio_recent_searches';

function readRecent(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    return Array.isArray(v) ? v.filter(x => typeof x === 'string').slice(0, 6) : [];
  } catch {
    return [];
  }
}
function saveRecent(term: string) {
  try {
    const next = [term, ...readRecent().filter(t => t.toLowerCase() !== term.toLowerCase())].slice(0, 6);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

const Skeleton: React.FC = () => <div className="h-28 rounded-2xl bg-white border border-neutral-100 animate-pulse" />;

/** App-style search screen (customer Android app). The website keeps SearchPage. */
export const AppSearchPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const query = searchParams.get('q') || '';

  const [inputVal, setInputVal] = useState(query);
  const [tab, setTab] = useState<'restaurants' | 'food'>('restaurants');
  const [loading, setLoading] = useState(false);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [foods, setFoods] = useState<MenuItem[]>([]);
  const [quickView, setQuickView] = useState<MenuItem | null>(null);
  const [recent, setRecent] = useState<string[]>(readRecent);

  useEffect(() => setInputVal(query), [query]);

  useEffect(() => {
    let alive = true;
    const q = query.trim();
    if (!q) {
      setRestaurants([]);
      setFoods([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const run = () =>
      Promise.all([FoodioAPI.getRestaurants({ search: q }), FoodioAPI.searchFoods(q)]).then(([rs, fs]) => {
        if (!alive) return;
        setRestaurants(rs.data);
        setFoods(fs.data);
        setLoading(false);
        if (rs.data.length === 0 && fs.data.length > 0) setTab('food');
        else if (rs.data.length > 0 && fs.data.length === 0) setTab('restaurants');
      });
    run();
    // restaurants may finish loading after the page opens
    window.addEventListener('foodio_restaurants_updated', run);
    return () => {
      alive = false;
      window.removeEventListener('foodio_restaurants_updated', run);
    };
  }, [query]);

  const submit = (term: string) => {
    const t = term.trim();
    if (!t) return;
    saveRecent(t);
    setRecent(readRecent());
    setSearchParams({ q: t });
  };

  const clear = () => {
    setInputVal('');
    setSearchParams({});
  };

  // delivery fee / open state of each dish's restaurant (for the quick view)
  const byId = useMemo(() => {
    const m = new Map<string, Restaurant>();
    getStoredRestaurants().forEach(r => m.set(r.id, r));
    return m;
  }, [foods]);

  const back = () => (window.history.length > 1 ? navigate(-1) : navigate('/'));

  return (
    <div className="pb-6 bg-neutral-50 min-h-screen">
      {/* ---------- Header with search box ---------- */}
      <div
        className="bg-gradient-to-br from-[#FF7A00] to-[#FF3B14] rounded-b-[2rem] px-4 pb-5 shadow-lg shadow-orange-500/20"
        style={{ paddingTop: 'calc(var(--sat) + 12px)' }}
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={back}
            aria-label="Back"
            className="w-10 h-10 -ml-1 rounded-full bg-white/20 text-white flex items-center justify-center shrink-0 active:bg-white/30"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <form
            onSubmit={e => {
              e.preventDefault();
              submit(inputVal);
            }}
            className="relative flex-1 min-w-0"
          >
            <Search className="w-5 h-5 text-[#FF3B14] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              enterKeyHint="search"
              autoFocus={!query}
              value={inputVal}
              onChange={e => setInputVal(e.target.value)}
              placeholder="Search restaurants or dishes"
              className="w-full h-12 pl-11 pr-10 rounded-2xl bg-white shadow-md text-sm font-medium text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
            />
            {inputVal && (
              <button
                type="button"
                onClick={clear}
                aria-label="Clear"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-neutral-400 active:bg-neutral-100"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </form>
        </div>
      </div>

      {/* ---------- Nothing searched yet ---------- */}
      {!query.trim() ? (
        <div className="px-4 mt-6 space-y-6">
          {recent.length > 0 && (
            <section>
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-neutral-900">Recent</h2>
                <button
                  type="button"
                  onClick={() => {
                    try {
                      localStorage.removeItem(RECENT_KEY);
                    } catch {
                      /* ignore */
                    }
                    setRecent([]);
                  }}
                  className="text-xs font-bold text-[#FF3B14]"
                >
                  Clear
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {recent.map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => submit(t)}
                    className="px-3.5 h-9 rounded-full bg-white border border-neutral-200 text-xs font-bold text-neutral-700 flex items-center gap-1.5 active:bg-neutral-100"
                  >
                    <Clock className="w-3.5 h-3.5 text-neutral-400" />
                    {t}
                  </button>
                ))}
              </div>
            </section>
          )}
          <section>
            <h2 className="text-base font-extrabold text-neutral-900">Popular searches</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {POPULAR.map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => submit(t)}
                  className="px-3.5 h-9 rounded-full bg-orange-50 text-[#FF3B14] text-xs font-extrabold flex items-center gap-1.5 active:bg-orange-100"
                >
                  <Flame className="w-3.5 h-3.5" />
                  {t}
                </button>
              ))}
            </div>
          </section>
        </div>
      ) : (
        <>
          {/* ---------- Tabs ---------- */}
          <div className="mt-4 px-4">
            <div className="flex p-1 bg-white rounded-2xl border border-neutral-200 shadow-sm">
              <button
                type="button"
                onClick={() => setTab('restaurants')}
                className={`flex-1 h-10 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors ${
                  tab === 'restaurants' ? 'bg-[#FF3B14] text-white shadow-md shadow-orange-500/25' : 'text-neutral-600'
                }`}
              >
                <Store className="w-4 h-4" /> Restaurants ({restaurants.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('food')}
                className={`flex-1 h-10 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors ${
                  tab === 'food' ? 'bg-[#FF3B14] text-white shadow-md shadow-orange-500/25' : 'text-neutral-600'
                }`}
              >
                <UtensilsCrossed className="w-4 h-4" /> Dishes ({foods.length})
              </button>
            </div>
          </div>

          {/* ---------- Results ---------- */}
          <div className="mt-4 px-4 space-y-3">
            {loading ? (
              [0, 1, 2].map(i => <Skeleton key={i} />)
            ) : tab === 'restaurants' ? (
              restaurants.length > 0 ? (
                restaurants.map(r => <ExploreRow key={r.id} r={r} />)
              ) : (
                <EmptyState
                  type="search"
                  title={`No restaurants for "${query}"`}
                  description="Check the Dishes tab or try another word."
                  actionText="View dishes"
                  onAction={() => setTab('food')}
                />
              )
            ) : foods.length > 0 ? (
              foods.map(item => {
                const rest = byId.get(item.restaurantId);
                const closed = rest ? !rest.isOpen : false;
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setQuickView(item)}
                    onKeyDown={e => e.key === 'Enter' && setQuickView(item)}
                    className="flex gap-3 bg-white rounded-2xl p-2.5 shadow-sm border border-neutral-100 active:scale-[0.99] transition-transform"
                  >
                    <div className="relative w-24 h-24 rounded-xl overflow-hidden bg-neutral-100 shrink-0">
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover" loading="lazy" />
                      {closed && (
                        <span className="absolute inset-0 bg-white/60 flex items-center justify-center text-[11px] font-extrabold text-neutral-700">
                          CLOSED
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 py-0.5 flex flex-col">
                      <div className="flex items-start gap-1.5">
                        {item.dietary && (
                          <span
                            className={`mt-1 w-3 h-3 rounded-sm border flex items-center justify-center shrink-0 ${
                              item.dietary === 'veg' ? 'border-emerald-600' : 'border-rose-600'
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${item.dietary === 'veg' ? 'bg-emerald-600' : 'bg-rose-600'}`} />
                          </span>
                        )}
                        <h3 className="font-extrabold text-[15px] text-neutral-900 leading-snug line-clamp-2">{item.name}</h3>
                      </div>
                      <p className="text-xs text-neutral-500 truncate mt-0.5">{item.restaurantName}</p>
                      <div className="mt-auto flex items-center justify-between">
                        <span className="font-extrabold text-neutral-900">
                          {item.variants && item.variants.length > 0 ? 'from ' : ''}৳{item.price}
                        </span>
                        <span className="w-9 h-9 rounded-full bg-[#FF3B14] text-white flex items-center justify-center shadow-md shadow-orange-500/25">
                          <Plus className="w-5 h-5" />
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <EmptyState
                type="search"
                title={`No dishes for "${query}"`}
                description="Check the Restaurants tab or search another dish."
                actionText="View restaurants"
                onAction={() => setTab('restaurants')}
              />
            )}
          </div>
        </>
      )}

      <FoodQuickViewModal
        item={quickView}
        onClose={() => setQuickView(null)}
        restaurantDeliveryFee={quickView ? byId.get(quickView.restaurantId)?.deliveryFee : undefined}
        closed={quickView ? byId.get(quickView.restaurantId)?.isOpen === false : false}
      />
    </div>
  );
};
