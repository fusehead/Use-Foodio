import React, { useEffect, useState } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Smartphone, QrCode, CheckCircle2, Download, Copy, Share2 } from 'lucide-react';
import { resolveApkHref, resolveQrTarget, useAppLinks, useServerApk } from '../../services/appLinks';

interface DownloadAppModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DownloadAppModal: React.FC<DownloadAppModalProps> = ({ isOpen, onClose }) => {
  const links = useAppLinks();
  const serverApk = useServerApk(isOpen && !links.apkUrl);
  const [qrSvg, setQrSvg] = useState('');
  const [copied, setCopied] = useState(false);

  const apkHref = resolveApkHref(links, serverApk);
  // What the QR opens (set in Admin -> Settings -> Mobile app download): the app when there is one, otherwise the website
  const link = typeof window === 'undefined' ? '' : resolveQrTarget(links, apkHref);

  useEffect(() => {
    if (!isOpen || !link) return;
    let alive = true;
    (async () => {
      try {
        const mod: any = await import('qrcode');
        const QR = mod.default || mod;
        const svg: string = await QR.toString(link, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#111827', light: '#ffffff' } });
        if (alive) setQrSvg(svg);
      } catch {
        if (alive) setQrSvg('');
      }
    })();
    return () => {
      alive = false;
    };
  }, [isOpen, link]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      const t = document.createElement('textarea');
      t.value = link;
      document.body.appendChild(t);
      t.select();
      document.execCommand('copy');
      document.body.removeChild(t);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const share = () => {
    navigator.share?.({ title: 'Foodio', text: 'Order food on Foodio', url: link }).catch(() => undefined);
  };

  const hasPlay = !!links.playStore;
  const hasApple = !!links.appStore;
  const hasApk = !!apkHref;
  const anyApp = hasApk || hasPlay || hasApple;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Get the Foodio App"
      subtitle={anyApp ? 'Order faster from your phone.' : 'The Foodio app is coming soon. You can already order on usefoodio.com from your phone.'}
      maxWidth="md"
    >
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row items-center gap-5 p-4 bg-orange-50/50 border border-orange-100 rounded-2xl">
          <div className="p-3 bg-white rounded-xl shadow-sm border border-neutral-200/80 text-center shrink-0">
            {qrSvg ? (
              <div className="w-28 h-28 mx-auto [&>svg]:w-full [&>svg]:h-full" role="img" aria-label="QR code" dangerouslySetInnerHTML={{ __html: qrSvg }} />
            ) : (
              <div className="w-28 h-28 mx-auto rounded-lg bg-neutral-100 animate-pulse" />
            )}
            <p className="mt-2 text-[10px] font-semibold text-neutral-500 uppercase tracking-wider flex items-center justify-center gap-1">
              <QrCode className="w-3 h-3 text-[#FF4500]" /> Scan with your phone
            </p>
          </div>

          <div className="space-y-3 w-full">
            <h4 className="font-bold text-neutral-900 text-sm sm:text-base">
              {hasApk || hasPlay ? 'Foodio for Android' : hasApple ? 'Foodio for iPhone' : 'Order on the website'}
            </h4>
            <p className="text-xs text-neutral-600 leading-relaxed">
              {anyApp
                ? 'Scan the code with your phone camera, or use a button below.'
                : 'Scan the code to open usefoodio.com on your phone and order in your browser.'}
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 pt-1">
              {hasPlay && (
                <a
                  href={links.playStore}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 px-3.5 py-2.5 bg-neutral-900 text-white rounded-xl hover:bg-neutral-800 transition-colors text-left"
                >
                  <div>
                    <div className="text-[9px] uppercase tracking-wider text-neutral-400">Get it on</div>
                    <div className="text-xs font-bold leading-tight">Google Play</div>
                  </div>
                </a>
              )}
              {hasApple && (
                <a
                  href={links.appStore}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 px-3.5 py-2.5 bg-neutral-900 text-white rounded-xl hover:bg-neutral-800 transition-colors text-left"
                >
                  <div>
                    <div className="text-[9px] uppercase tracking-wider text-neutral-400">Download on the</div>
                    <div className="text-xs font-bold leading-tight">App Store</div>
                  </div>
                </a>
              )}
              {hasApk && (
                <a
                  href={apkHref}
                  {...(apkHref.startsWith('/') ? { download: true } : { target: '_blank', rel: 'noopener noreferrer' })}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 bg-[#FF3B14] text-white rounded-xl hover:bg-[#e8340f] transition-colors text-xs font-extrabold"
                >
                  <Download className="w-4 h-4" /> Download for Android (APK)
                </a>
              )}
              {!anyApp && (
                <Button type="button" variant="primary" size="md" onClick={onClose}>
                  Order on the website
                </Button>
              )}
            </div>
            {hasApk && (
              <p className="text-[11px] text-neutral-500 leading-snug">
                Android may ask you to allow installing from your browser. Only install the app from usefoodio.com.
              </p>
            )}
          </div>
        </div>

        {/* Link to send to your phone */}
        <div className="pt-1 border-t border-neutral-100">
          <label className="block text-xs font-semibold text-neutral-700 mb-1.5 pt-4">
            {anyApp ? 'Send this link to your phone (WhatsApp, Messenger...)' : 'Send this link to your phone'}
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={link}
              onFocus={e => e.currentTarget.select()}
              className="flex-1 min-w-0 px-3.5 py-2 text-base sm:text-sm border border-neutral-300 rounded-xl bg-neutral-50 text-neutral-700"
            />
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={copyLink}
              icon={copied ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            >
              {copied ? 'Copied' : 'Copy'}
            </Button>
            {typeof navigator !== 'undefined' && 'share' in navigator && (
              <button
                type="button"
                onClick={share}
                aria-label="Share link"
                className="w-10 h-10 shrink-0 rounded-xl border border-neutral-300 flex items-center justify-center text-neutral-700 hover:bg-neutral-50"
              >
                <Share2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-neutral-500 pt-2 border-t border-neutral-100">
          <Smartphone className="w-4 h-4 text-neutral-400 shrink-0" />
          <span>iPhone: the app is not available yet. Open usefoodio.com in Safari to order.</span>
        </div>
      </div>
    </Modal>
  );
};
