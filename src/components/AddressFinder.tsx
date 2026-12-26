import React, { useEffect, useState } from 'react';
import { ArrowRight, LocateFixed, MapPin, Loader2 } from 'lucide-react';
import { useLocation } from '../context/LocationContext';
import { useAuth } from '../context/AuthContext';
import { BariKoiPlaceResult, searchBariKoiLocations, reverseGeocodeBariKoi } from '../services/barikoiService';
import { LAUNCH_DISTRICTS, districtOf } from '../data/bangladeshLocations';

/** Home page: order to any address (search, saved address, city) or to where you are now. */
export const AddressFinder: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const { setSelectedLocation, setPlace, enableNearMe, disableNearMe, nearMeLoading, nearMeError, outOfCoverage } = useLocation();
  const { addresses } = useAuth();
  const [q, setQ] = useState('');
  const [results, setResults] = useState<BariKoiPlaceResult[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  // search while typing (waits for a short pause, ignores late answers)
  useEffect(() => {
    let off = false;
    if (q.trim().length < 2) {
      setResults([]);
      return;
    }
    const t = setTimeout(() => {
      searchBariKoiLocations(q).then(r => !off && setResults(r.slice(0, 6)));
    }, 350);
    return () => {
      off = true;
      clearTimeout(t);
    };
  }, [q]);

  const done = () => {
    setOpen(false);
    setMsg('');
    onDone();
  };

  const choose = async (label: string, lat?: number, lng?: number, hint?: string) => {
    setBusy(true);
    setMsg('');
    try {
      const at = typeof lat === 'number' && typeof lng === 'number' ? { lat, lng } : null;
      let district = districtOf(hint || '');
      if (at && !LAUNCH_DISTRICTS.includes(district)) {
        const p = await reverseGeocodeBariKoi(at.lat, at.lng);
        district = districtOf(p.district || p.city || '');
      }
      if (!LAUNCH_DISTRICTS.includes(district)) return setMsg(`We do not deliver there yet. We serve ${LAUNCH_DISTRICTS.join(', ')}.`);
      setSelectedLocation(district);
      if (at) setPlace(at);
      else disableNearMe();
      setQ(label);
      done();
    } catch {
      setMsg('Could not check this address. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const first = results[0];
    if (first) choose(first.place_name, first.latitude, first.longitude, first.district || first.city);
    else setMsg('Type your address and pick it from the list.');
  };

  const row = 'w-full flex items-start gap-3 px-4 py-2.5 text-left text-sm text-neutral-800 hover:bg-orange-50 rounded-xl';

  return (
    <div className="relative max-w-2xl" onBlur={e => !e.currentTarget.contains(e.relatedTarget as Node) && setOpen(false)}>
      <form onSubmit={submit} className="flex gap-3">
        <div className="flex-1 min-w-0 flex items-center gap-2 bg-white rounded-full pl-5 pr-2">
          <MapPin className="w-4 h-4 shrink-0 text-[#FF3B14]" />
          <input
            value={q}
            onFocus={() => setOpen(true)}
            onChange={e => {
              setQ(e.target.value);
              setOpen(true);
            }}
            placeholder="Enter your delivery address"
            className="w-full min-w-0 py-3.5 text-sm outline-none bg-transparent text-neutral-900"
          />
          <button
            type="button"
            onClick={async () => {
              setQ('');
              await enableNearMe();
              done();
            }}
            className="shrink-0 flex items-center gap-1.5 px-3 py-2 text-sm font-bold text-neutral-900"
          >
            {nearMeLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LocateFixed className="w-4 h-4" />}
            <span className="hidden sm:inline">Locate me</span>
          </button>
        </div>
        <button type="submit" aria-label="Find food" disabled={busy} className="rounded-full bg-neutral-900 text-white px-5 disabled:opacity-60">
          {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <ArrowRight className="w-5 h-5" />}
        </button>
      </form>

      {open && (
        <div tabIndex={-1} className="absolute z-30 left-0 right-0 mt-2 max-h-80 overflow-y-auto rounded-2xl bg-white shadow-2xl p-3">
          {results.map(r => (
            <button key={r.id} type="button" className={row} onClick={() => choose(r.place_name, r.latitude, r.longitude, r.district || r.city)}>
              <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
              {r.place_name}
            </button>
          ))}
          <p className="px-4 pt-2 pb-2 text-sm font-black text-neutral-900">Popular locations</p>
          <div className="flex flex-wrap gap-2 px-4 pb-2">
            {LAUNCH_DISTRICTS.map(d => (
              <button
                key={d}
                type="button"
                className="rounded-lg border border-neutral-300 px-3.5 py-1.5 text-sm font-bold text-neutral-800"
                onClick={() => {
                  setSelectedLocation(d);
                  disableNearMe();
                  setQ(d);
                  done();
                }}
              >
                {d}
              </button>
            ))}
          </div>
          {addresses.length > 0 && <p className="px-4 pt-2 text-sm font-black text-neutral-900">Saved addresses</p>}
          {addresses.map(a => (
            <button key={a.id} type="button" className={row} onClick={() => choose(a.address, a.lat, a.lng, a.area)}>
              <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
              <span>
                <b>{a.label}</b> · {a.address}
              </span>
            </button>
          ))}
        </div>
      )}

      {(msg || nearMeError || outOfCoverage) && (
        <p className="mt-3 text-sm font-bold text-white">{msg || nearMeError || 'We do not deliver where you are yet.'}</p>
      )}
    </div>
  );
};
