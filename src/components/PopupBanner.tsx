import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { X } from 'lucide-react';
import { db } from '../services/firebase';
import { useAdmin } from '../context/AdminContext';
import { compressImageFile } from '../utils/imageUpload';

/** Firestore settings/popupBanner (everyone reads, only the admin writes). */
const ref = () => doc(db, 'settings', 'popupBanner');
const EMPTY = { active: false, title: '', text: '', image: '', restaurantId: '', startAt: '', endAt: '' };
type Banner = typeof EMPTY;

function useBanner() {
  const [banner, setBanner] = useState<Banner | null>(null);
  useEffect(() => onSnapshot(ref(), s => setBanner({ ...EMPTY, ...(s.data() as Partial<Banner> | undefined) }), e => console.warn('Popup banner:', e)), []);
  return banner;
}

/** The pop-up customers see, once per visit, between the start and end time. */
export const PopupBanner: React.FC = () => {
  const banner = useBanner();
  const navigate = useNavigate();
  const [closed, setClosed] = useState(() => sessionStorage.getItem('foodio_popup_closed') || '');
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15000); // so it appears at the start time without a reload
    return () => clearInterval(t);
  }, []);

  if (!banner?.active) return null;
  const key = `${banner.title}|${banner.startAt}`;
  if (closed === key) return null;
  if (banner.startAt && now < new Date(banner.startAt).getTime()) return null;
  if (banner.endAt && now > new Date(banner.endAt).getTime()) return null;

  const close = () => {
    sessionStorage.setItem('foodio_popup_closed', key);
    setClosed(key);
  };
  return (
    <div className="fixed inset-0 z-[200] bg-black/70 flex items-center justify-center p-5" onClick={close}>
      <div className="relative w-full max-w-sm rounded-3xl bg-white overflow-hidden text-center" onClick={e => e.stopPropagation()}>
        <button type="button" aria-label="Close" onClick={close} className="absolute top-3 right-3 p-2 rounded-full bg-black/60 text-white">
          <X className="w-4 h-4" />
        </button>
        {banner.image && <img src={banner.image} alt="" className="w-full max-h-[55vh] object-cover" />}
        <div className="p-5 space-y-3">
          <h2 className="text-xl font-black text-neutral-900">{banner.title}</h2>
          {banner.text && <p className="text-sm text-neutral-600 whitespace-pre-line">{banner.text}</p>}
          <button
            type="button"
            onClick={() => {
              close();
              if (banner.restaurantId) navigate(`/restaurants/${banner.restaurantId}`);
            }}
            className="w-full rounded-full bg-[#FF3B14] py-3 text-sm font-bold text-white"
          >
            {banner.restaurantId ? 'Order now' : 'OK'}
          </button>
        </div>
      </div>
    </div>
  );
};

/** Admin -> Offers: edit the pop-up. */
export const PopupBannerAdmin: React.FC = () => {
  const { restaurants } = useAdmin();
  const saved = useBanner();
  const [draft, setDraft] = useState<Banner | null>(null);
  const [msg, setMsg] = useState('');
  const b = draft || saved || EMPTY;
  const set = (patch: Partial<Banner>) => setDraft({ ...b, ...patch });
  const box = 'w-full px-3 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-white text-sm';

  const save = () => {
    if (b.active && !b.title.trim()) return setMsg('Write a title first.');
    setDoc(ref(), b)
      .then(() => {
        setDraft(null);
        setMsg('Saved.');
      })
      .catch(() => setMsg('Could not save. Use a smaller picture, and sign in as the main admin.'));
  };

  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-3 text-xs text-neutral-400">
      <h2 className="text-sm font-bold text-white">Pop-up banner</h2>
      <input className={box} placeholder="Title" value={b.title} onChange={e => set({ title: e.target.value })} />
      <textarea className={box} rows={2} placeholder="Details" value={b.text} onChange={e => set({ text: e.target.value })} />
      <select className={box} value={b.restaurantId} onChange={e => set({ restaurantId: e.target.value })}>
        <option value="">No restaurant button</option>
        {restaurants.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
      </select>
      <div className="grid sm:grid-cols-2 gap-3">
        <label>Show from<input type="datetime-local" className={box} value={b.startAt} onChange={e => set({ startAt: e.target.value })} /></label>
        <label>Until<input type="datetime-local" className={box} value={b.endAt} onChange={e => set({ endAt: e.target.value })} /></label>
      </div>
      <input
        type="file"
        accept="image/*"
        onChange={async e => {
          const file = e.target.files?.[0];
          if (file) set({ image: (await compressImageFile(file, 800, 1000, 0.75)).dataUrl });
        }}
      />
      {b.image && <img src={b.image} alt="" className="h-32 rounded-xl" />}
      <label className="flex items-center gap-2 text-white">
        <input type="checkbox" checked={b.active} onChange={e => set({ active: e.target.checked })} />
        Banner is on
      </label>
      <button type="button" onClick={save} className="px-5 py-2.5 rounded-xl bg-[#FF3B14] text-white font-bold">Save banner</button>
      {msg && <p className="text-white">{msg}</p>}
    </div>
  );
};
