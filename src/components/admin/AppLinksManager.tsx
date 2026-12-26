import React, { useEffect, useState } from 'react';
import { Smartphone, CheckCircle2, AlertCircle, QrCode, ExternalLink } from 'lucide-react';
import {
  DEFAULT_APP_LINKS,
  AppLinks,
  resolveApkHref,
  resolveQrTarget,
  saveAppLinks,
  useAppLinks,
  useServerApk,
  validateAppLink,
} from '../../services/appLinks';

const FIELD_CLASS =
  'w-full px-3 py-2.5 text-sm bg-neutral-950 border border-neutral-700 rounded-xl text-white placeholder-neutral-600 focus:outline-none focus:ring-2 focus:ring-[#FF3B14]';

/**
 * Admin -> Settings: where customers download the app and what the QR code opens.
 * Saved to Firestore settings/appLinks; the "Get the Foodio App" popup on the website updates by itself.
 */
export const AppLinksManager: React.FC = () => {
  const live = useAppLinks();
  const [form, setForm] = useState<AppLinks>(live);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [qrSvg, setQrSvg] = useState('');
  const serverApk = useServerApk(true);

  // Follow what is saved, until the admin starts typing
  useEffect(() => {
    if (!dirty) setForm(live);
  }, [live, dirty]);

  const set = (k: keyof AppLinks, v: string) => {
    setDirty(true);
    setForm(f => ({ ...f, [k]: v }));
  };

  const errors = {
    playStore: validateAppLink(form.playStore),
    appStore: validateAppLink(form.appStore),
    apkUrl: validateAppLink(form.apkUrl),
    qrUrl: validateAppLink(form.qrUrl),
  };
  const hasError = Object.values(errors).some(Boolean);

  // What customers will get with the values in the form
  const typed: AppLinks = {
    playStore: errors.playStore ? '' : form.playStore.trim(),
    appStore: errors.appStore ? '' : form.appStore.trim(),
    apkUrl: errors.apkUrl ? '' : form.apkUrl.trim(),
    qrUrl: errors.qrUrl ? '' : form.qrUrl.trim(),
  };
  const apkHref = resolveApkHref(typed, serverApk);
  const qrTarget = resolveQrTarget(typed, apkHref);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const mod: any = await import('qrcode');
        const QR = mod.default || mod;
        const svg: string = await QR.toString(qrTarget, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#111827', light: '#ffffff' } });
        if (alive) setQrSvg(svg);
      } catch {
        if (alive) setQrSvg('');
      }
    })();
    return () => {
      alive = false;
    };
  }, [qrTarget]);

  const flash = (ok: boolean, text: string) => {
    setNotice({ ok, text });
    setTimeout(() => setNotice(null), 4500);
  };

  const save = async () => {
    if (hasError) return flash(false, 'Fix the links marked in red first.');
    setBusy(true);
    try {
      await saveAppLinks(form);
      setDirty(false);
      flash(true, 'Saved. The website popup and the QR code now use these links.');
    } catch {
      flash(false, 'Save failed. Make sure you are signed in as admin.');
    } finally {
      setBusy(false);
    }
  };

  const clearAll = () => {
    setDirty(true);
    setForm(DEFAULT_APP_LINKS);
  };

  const row = (k: keyof AppLinks, label: string, placeholder: string, help: string) => (
    <div>
      <label className="block text-[11px] font-bold text-neutral-300 mb-1">{label}</label>
      <input
        type="url"
        inputMode="url"
        value={form[k]}
        onChange={e => set(k, e.target.value)}
        placeholder={placeholder}
        className={`${FIELD_CLASS} ${errors[k] ? 'border-rose-500' : ''}`}
      />
      <p className={`text-[11px] mt-1 ${errors[k] ? 'text-rose-400' : 'text-neutral-500'}`}>{errors[k] || help}</p>
    </div>
  );

  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-4 mb-6">
      <div className="flex items-center gap-2 pb-3 border-b border-neutral-800">
        <Smartphone className="w-4 h-4 text-[#FF3B14]" />
        <h3 className="text-sm font-bold text-white">Mobile app download (QR code)</h3>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-3">
          {row('playStore', 'Google Play link', 'https://play.google.com/store/apps/details?id=...', 'Only fill this once the app is really published on Google Play. Empty = no Google Play button.')}
          {row('appStore', 'App Store link', 'https://apps.apple.com/app/...', 'Only fill this once the iPhone app is published. Empty = no App Store button.')}
          {row('apkUrl', 'Android APK link (optional)', 'https://...', 'A direct link to the APK. Empty = use the APK uploaded to your server at /download/foodio.apk (if it is there).')}
          {row('qrUrl', 'QR code opens (optional)', 'https://...', 'Empty = automatic: Google Play, else the APK, else the App Store, else usefoodio.com.')}
        </div>

        <div>
          <p className="text-[11px] font-bold text-neutral-300 mb-2 flex items-center gap-1.5">
            <QrCode className="w-3.5 h-3.5 text-[#FF3B14]" /> What customers will scan
          </p>
          <div className="rounded-2xl bg-white p-3 w-40 h-40 mx-auto">
            {qrSvg ? <div className="w-full h-full [&>svg]:w-full [&>svg]:h-full" dangerouslySetInnerHTML={{ __html: qrSvg }} /> : null}
          </div>
          <p className="text-[11px] text-neutral-400 mt-2 break-all text-center">{qrTarget}</p>
          <a
            href={qrTarget}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1.5 flex items-center justify-center gap-1 text-[11px] font-bold text-[#FF8A5C] hover:underline"
          >
            <ExternalLink className="w-3 h-3" /> Open this link to test it
          </a>
        </div>
      </div>

      <ul className="text-[11px] text-neutral-400 space-y-1 bg-neutral-950/60 border border-neutral-800 rounded-2xl p-3">
        <li>Google Play button: <b className={typed.playStore ? 'text-emerald-400' : 'text-neutral-500'}>{typed.playStore ? 'shown' : 'hidden'}</b></li>
        <li>App Store button: <b className={typed.appStore ? 'text-emerald-400' : 'text-neutral-500'}>{typed.appStore ? 'shown' : 'hidden'}</b></li>
        <li>
          Android APK button:{' '}
          <b className={apkHref ? 'text-emerald-400' : 'text-neutral-500'}>
            {typed.apkUrl ? 'shown (your link)' : apkHref ? 'shown (file found on this server)' : serverApk === null ? 'checking...' : 'hidden (no link and no file at /download/foodio.apk)'}
          </b>
        </li>
        {!typed.playStore && !typed.appStore && !apkHref && (
          <li className="text-amber-400">With nothing set, the popup says "The Foodio app is coming soon" and the QR code opens usefoodio.com.</li>
        )}
      </ul>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={busy || !dirty || hasError}
          onClick={save}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" /> {busy ? 'Saving…' : 'Save & publish'}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={clearAll}
          className="px-4 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-bold cursor-pointer"
        >
          Clear all links
        </button>
      </div>

      {notice && (
        <div className={`p-3 rounded-2xl text-xs font-bold flex items-center gap-2 border ${notice.ok ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/15 border-rose-500/30 text-rose-300'}`}>
          {notice.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{notice.text}</span>
        </div>
      )}
    </div>
  );
};
