import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Check, Crosshair, Loader2, MapPin, X } from 'lucide-react';
import { coordsForDistrict } from '../../data/bangladeshLocations';
import { getCurrentPosition, LatLng } from '../../services/nearby';
import { isBariKoiConfigured, reverseGeocodeBariKoi } from '../../services/barikoiService';
import { addBaseLayer } from './tiles';
import { pinIcon, pinShapeHtml } from './pins';

/** What the map knows about the chosen spot (needs the Barikoi key; empty strings otherwise). */
export interface PinAddressInfo {
  address: string;
  area: string;
  city: string;
  district: string;
}

interface Props {
  /** District name, used to centre the map before a pin exists. */
  district: string;
  value: LatLng | null;
  onChange: (p: LatLng) => void;
  /** Called after the person confirms a spot, with the street address found for it (only when the map service knows it). */
  onAddress?: (info: PinAddressInfo) => void;
  className?: string;
}

/** Reverse geocode; null when the service has nothing useful (no key, offline, or it only answers "Bangladesh"). */
async function lookupAddress(p: LatLng): Promise<PinAddressInfo | null> {
  if (!isBariKoiConfigured()) return null;
  try {
    const r = await reverseGeocodeBariKoi(p.lat, p.lng);
    const address = (r.address || '').trim();
    if (!address || address.toLowerCase() === 'bangladesh') return null;
    return { address, area: r.area || '', city: r.city || '', district: r.district || '' };
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ small preview (not interactive) */
const MiniMap: React.FC<{ district: string; value: LatLng | null }> = ({ district, value }) => {
  const elRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!elRef.current || mapRef.current) return;
    const start = value || coordsForDistrict(district);
    const map = L.map(elRef.current, {
      zoomControl: false,
      dragging: false,
      touchZoom: false,
      doubleClickZoom: false,
      scrollWheelZoom: false,
      boxZoom: false,
      keyboard: false,
      tap: false,
    } as L.MapOptions).setView([start.lat, start.lng], value ? 17 : 13);
    addBaseLayer(map);
    mapRef.current = map;
    const t = setTimeout(() => map.invalidateSize(), 200);
    return () => {
      clearTimeout(t);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (value) {
      if (!markerRef.current) markerRef.current = L.marker([value.lat, value.lng], { icon: pinIcon('customer'), interactive: false }).addTo(map);
      else markerRef.current.setLatLng([value.lat, value.lng]);
      map.setView([value.lat, value.lng], 17, { animate: false });
    } else {
      markerRef.current?.remove();
      markerRef.current = null;
      const c = coordsForDistrict(district);
      map.setView([c.lat, c.lng], 13, { animate: false });
    }
  }, [value?.lat, value?.lng, district]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={elRef} className="absolute inset-0" style={{ zIndex: 0 }} />;
};

/* ------------------------------------------------------------------ full-screen picker: the map moves, the pin stays in the middle */
const PinPickerModal: React.FC<{
  district: string;
  initial: LatLng | null;
  onClose: () => void;
  onConfirm: (p: LatLng, info: PinAddressInfo | null) => void;
}> = ({ district, initial, onClose, onConfirm }) => {
  const elRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const [center, setCenter] = useState<LatLng>(initial || coordsForDistrict(district));
  const [moving, setMoving] = useState(false);
  const [info, setInfo] = useState<PinAddressInfo | null>(null);
  const [looking, setLooking] = useState(false);
  const [locating, setLocating] = useState(false);
  const [err, setErr] = useState('');
  const lookupId = useRef(0);
  const canLookup = isBariKoiConfigured();

  // the page behind must not scroll
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const lookup = (p: LatLng) => {
    if (!canLookup) return;
    const id = ++lookupId.current;
    setLooking(true);
    lookupAddress(p).then(r => {
      if (id !== lookupId.current) return;
      setInfo(r);
      setLooking(false);
    });
  };

  useEffect(() => {
    if (!elRef.current || mapRef.current) return;
    const start = initial || coordsForDistrict(district);
    const map = L.map(elRef.current, { zoomControl: false }).setView([start.lat, start.lng], initial ? 17 : 15);
    addBaseLayer(map);
    L.control.zoom({ position: 'topright' }).addTo(map);
    mapRef.current = map;
    map.on('movestart', () => setMoving(true));
    let timer: ReturnType<typeof setTimeout> | undefined;
    map.on('moveend', () => {
      setMoving(false);
      const c = map.getCenter();
      const p = { lat: c.lat, lng: c.lng };
      setCenter(p);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => lookup(p), 450);
    });
    const t = setTimeout(() => map.invalidateSize(), 150);
    lookup({ lat: start.lat, lng: start.lng });
    return () => {
      clearTimeout(t);
      if (timer) clearTimeout(timer);
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const useMyLocation = async () => {
    setLocating(true);
    setErr('');
    try {
      const p = await getCurrentPosition();
      mapRef.current?.setView([p.lat, p.lng], 17, { animate: true });
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not get your location.');
    } finally {
      setLocating(false);
    }
  };

  const title = info ? info.address.split(',')[0].trim() : '';
  const rest = info ? info.address.split(',').slice(1).join(',').trim() : '';

  return (
    <div className="fixed inset-0 z-[3000] bg-white flex flex-col" role="dialog" aria-modal="true" aria-label="Set delivery location">
      <div className="relative flex-1 min-h-0">
        <div ref={elRef} className="absolute inset-0" style={{ zIndex: 0 }} />

        {/* the pin stays in the middle; it lifts while the map is moving */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 z-10" style={{ width: 0, height: 0 }}>
          <div
            style={{
              position: 'absolute',
              left: -18,
              top: -46,
              transform: moving ? 'translateY(-10px)' : 'translateY(0)',
              transition: 'transform .18s ease-out',
            }}
            dangerouslySetInnerHTML={{ __html: pinShapeHtml('customer') }}
          />
          <div
            style={{
              position: 'absolute',
              left: -6,
              top: -3,
              width: 12,
              height: 6,
              borderRadius: '50%',
              background: 'rgba(0,0,0,.28)',
              transform: moving ? 'scale(.6)' : 'scale(1)',
              transition: 'transform .18s ease-out',
            }}
          />
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute z-20 left-3 w-10 h-10 rounded-full bg-white shadow-lg border border-neutral-200 flex items-center justify-center"
          style={{ top: 'calc(env(safe-area-inset-top, 0px) + 12px)' }}
        >
          <X className="w-5 h-5 text-neutral-800" />
        </button>

        <button
          type="button"
          onClick={useMyLocation}
          disabled={locating}
          aria-label="Use my current location"
          className="absolute z-20 right-3 bottom-4 w-11 h-11 rounded-full bg-white shadow-lg border border-neutral-200 flex items-center justify-center disabled:opacity-60"
        >
          {locating ? <Loader2 className="w-5 h-5 animate-spin text-[#FF3B14]" /> : <Crosshair className="w-5 h-5 text-[#FF3B14]" />}
        </button>
      </div>

      <div
        className="relative z-20 bg-white border-t border-neutral-200 shadow-[0_-8px_24px_rgba(0,0,0,.08)] px-4 pt-4"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 16px)' }}
      >
        <div className="flex items-start gap-3 min-h-[44px]">
          <MapPin className="w-5 h-5 text-[#FF3B14] shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            {canLookup ? (
              looking && !info ? (
                <div className="text-sm font-semibold text-neutral-500">Finding the address...</div>
              ) : info ? (
                <>
                  <div className="text-base font-extrabold text-neutral-900 truncate">{title}</div>
                  {rest && <div className="text-xs text-neutral-500 truncate">{rest}</div>}
                </>
              ) : (
                <div className="text-sm font-semibold text-neutral-700">Move the map so the pin is on your door</div>
              )
            ) : (
              <div className="text-sm font-semibold text-neutral-700">Move the map so the pin is on your door</div>
            )}
          </div>
        </div>
        {err && <p className="text-[11px] text-red-600 mt-1">{err}</p>}
        <button
          type="button"
          onClick={() => onConfirm(center, info)}
          disabled={moving}
          className="mt-3 w-full h-12 rounded-2xl bg-[#FF3B14] text-white font-extrabold text-base flex items-center justify-center gap-2 disabled:opacity-60 active:scale-[.99]"
        >
          <Check className="w-5 h-5" /> Confirm location
        </button>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ the field used on checkout / saved addresses */
export const AddressPinPicker: React.FC<Props> = ({ district, value, onChange, onAddress, className }) => {
  const [open, setOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [err, setErr] = useState('');

  const confirm = (p: LatLng, info: PinAddressInfo | null) => {
    onChange(p);
    if (info) onAddress?.(info);
    setOpen(false);
  };

  const useMyLocation = async () => {
    setLocating(true);
    setErr('');
    try {
      const p = await getCurrentPosition();
      onChange(p);
      lookupAddress(p).then(info => info && onAddress?.(info));
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not get your location.');
    } finally {
      setLocating(false);
    }
  };

  return (
    <div className={className}>
      <div className="relative h-36 rounded-2xl overflow-hidden border border-neutral-200 bg-neutral-100">
        <MiniMap district={district} value={value} />
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={value ? 'Change the delivery location on the map' : 'Set the delivery location on the map'}
          className="absolute inset-0 z-10 w-full h-full cursor-pointer"
        >
          {!value && (
            <span className="absolute inset-0 flex items-center justify-center bg-white/55 backdrop-blur-[1px]">
              <span className="inline-flex items-center gap-1.5 bg-white rounded-full shadow-md border border-neutral-200 px-3.5 py-2 text-xs font-extrabold text-neutral-900">
                <MapPin className="w-4 h-4 text-[#FF3B14]" /> Set your delivery location
              </span>
            </span>
          )}
          {value && (
            <span className="absolute right-2 bottom-2 bg-white rounded-full shadow border border-neutral-200 px-3 py-1.5 text-[11px] font-extrabold text-neutral-900">
              Edit
            </span>
          )}
        </button>
      </div>
      <div className="flex items-center justify-between gap-3 mt-2">
        <button
          type="button"
          onClick={useMyLocation}
          disabled={locating}
          className="flex items-center gap-1.5 text-xs font-bold text-[#FF3B14] disabled:opacity-60"
        >
          {locating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Crosshair className="w-3.5 h-3.5" />}
          Use my current location
        </button>
        <span className="text-[11px] text-neutral-500">{value ? 'Location set' : 'Tap the map to choose'}</span>
      </div>
      {err && <p className="text-[11px] text-red-600 mt-1">{err}</p>}
      {open &&
        createPortal(
          <PinPickerModal district={district} initial={value} onClose={() => setOpen(false)} onConfirm={confirm} />,
          document.body
        )}
    </div>
  );
};
