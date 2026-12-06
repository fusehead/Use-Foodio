import React, { useRef, useState } from 'react';
import { ImagePlus, Upload, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';
import { compressLogoFile } from '../../utils/imageUpload';
import { saveBrandLogo, useBrandLogo } from '../../services/branding';
import { FoodioLogo } from '../common/FoodioLogo';

/** Upload / replace / remove the site logo. Saved to Firestore; the website updates instantly. */
export const LogoManager: React.FC = () => {
  const liveLogo = useBrandLogo();
  const [pending, setPending] = useState<string | null>(null);
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const flash = (ok: boolean, text: string) => {
    setNotice({ ok, text });
    setTimeout(() => setNotice(null), 4000);
  };

  const onPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const res = await compressLogoFile(file);
      setPending(res.dataUrl);
      setInfo(`${res.width}×${res.height}px · ${res.sizeKb} KB`);
    } catch (err: any) {
      flash(false, err?.message || 'Could not read this image.');
    }
  };

  const publish = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      await saveBrandLogo(pending);
      setPending(null);
      flash(true, 'Logo updated. The website now shows your new logo.');
    } catch {
      flash(false, 'Save failed. Make sure you are signed in as admin and Firestore rules are deployed.');
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    if (!window.confirm('Remove the custom logo and go back to the default Foodio logo?')) return;
    setBusy(true);
    try {
      await saveBrandLogo(null);
      setPending(null);
      flash(true, 'Default logo restored.');
    } catch {
      flash(false, 'Could not reset the logo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-4 mb-6">
      <div className="flex items-center gap-2 pb-3 border-b border-neutral-800">
        <ImagePlus className="w-4 h-4 text-[#FF3B14]" />
        <h3 className="text-sm font-bold text-white">Website Logo</h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
        <div>
          <p className="text-[11px] font-bold text-neutral-300 mb-2">Currently live</p>
          <div className="rounded-2xl bg-white p-4 min-h-[88px] flex items-center">
            <FoodioLogo size="md" showTagline={false} />
          </div>
          {!liveLogo && <p className="text-[11px] text-neutral-500 mt-1.5">Default Foodio logo is showing.</p>}
        </div>

        <div>
          <p className="text-[11px] font-bold text-neutral-300 mb-2">New logo preview</p>
          <div className="rounded-2xl bg-white p-4 min-h-[88px] flex items-center">
            {pending ? (
              <img loading="lazy" decoding="async" src={pending} alt="New logo preview" style={{ height: 42, width: 'auto', maxWidth: 190 }} className="object-contain" />
            ) : (
              <span className="text-neutral-400">Choose an image to preview it here.</span>
            )}
          </div>
          {pending && <p className="text-[11px] text-neutral-500 mt-1.5">{info}</p>}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={onPick} />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-bold cursor-pointer"
        >
          <Upload className="w-4 h-4" /> Choose logo
        </button>
        <button
          type="button"
          disabled={!pending || busy}
          onClick={publish}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" /> {busy ? 'Saving…' : 'Save & publish'}
        </button>
        {liveLogo && (
          <button
            type="button"
            disabled={busy}
            onClick={reset}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-neutral-800 hover:bg-rose-600/80 text-neutral-200 text-xs font-bold disabled:opacity-40 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" /> Use default logo
          </button>
        )}
      </div>
      <p className="text-[11px] text-neutral-500">PNG with transparent background works best. Wide logos (about 4:1) look best in the header.</p>

      {notice && (
        <div className={`p-3 rounded-2xl text-xs font-bold flex items-center gap-2 border ${notice.ok ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400' : 'bg-rose-500/10 border-rose-500/30 text-rose-400'}`}>
          {notice.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{notice.text}</span>
        </div>
      )}
    </div>
  );
};
