import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Smartphone, QrCode, Send, CheckCircle2, Download } from 'lucide-react';

interface DownloadAppModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DownloadAppModal: React.FC<DownloadAppModalProps> = ({ isOpen, onClose }) => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [smsSent, setSmsSent] = useState(false);
  const [downloadStarted, setDownloadStarted] = useState(false);

  const handleSendSms = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneNumber) return;
    setSmsSent(true);
    setTimeout(() => {
      setPhoneNumber('');
    }, 4000);
  };

  const handleDirectDownload = () => {
    setDownloadStarted(true);
    setTimeout(() => {
      setDownloadStarted(false);
    }, 3000);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Get the Foodio App"
      subtitle="Experience the fastest way to order food in Bangladesh right from your pocket."
      maxWidth="md"
    >
      <div className="space-y-6">
        {/* QR Code and App store buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-6 p-4 bg-orange-50/50 border border-orange-100 rounded-2xl">
          <div className="p-3 bg-white rounded-xl shadow-sm border border-neutral-200/80 text-center shrink-0">
            {/* SVG QR Code graphic representation */}
            <svg
              className="w-28 h-28 mx-auto text-neutral-900"
              viewBox="0 0 100 100"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect width="100" height="100" fill="white" />
              {/* Corner 1 */}
              <rect x="10" y="10" width="30" height="30" rx="4" fill="#111827" />
              <rect x="16" y="16" width="18" height="18" rx="2" fill="white" />
              <rect x="21" y="21" width="8" height="8" rx="1.5" fill="#FF4500" />
              {/* Corner 2 */}
              <rect x="60" y="10" width="30" height="30" rx="4" fill="#111827" />
              <rect x="66" y="16" width="18" height="18" rx="2" fill="white" />
              <rect x="71" y="21" width="8" height="8" rx="1.5" fill="#FF4500" />
              {/* Corner 3 */}
              <rect x="10" y="60" width="30" height="30" rx="4" fill="#111827" />
              <rect x="16" y="66" width="18" height="18" rx="2" fill="white" />
              <rect x="21" y="71" width="8" height="8" rx="1.5" fill="#FF4500" />
              {/* Grid dots */}
              <rect x="46" y="12" width="8" height="8" rx="1" fill="#111827" />
              <rect x="46" y="26" width="8" height="8" rx="1" fill="#111827" />
              <rect x="46" y="46" width="8" height="8" rx="1" fill="#FF4500" />
              <rect x="12" y="46" width="8" height="8" rx="1" fill="#111827" />
              <rect x="26" y="46" width="8" height="8" rx="1" fill="#111827" />
              <rect x="62" y="46" width="8" height="8" rx="1" fill="#111827" />
              <rect x="76" y="46" width="14" height="8" rx="1" fill="#111827" />
              <rect x="46" y="62" width="8" height="14" rx="1" fill="#111827" />
              <rect x="62" y="62" width="12" height="12" rx="2" fill="#FF4500" />
              <rect x="78" y="76" width="12" height="12" rx="2" fill="#111827" />
            </svg>
            <p className="mt-2 text-[10px] font-semibold text-neutral-500 uppercase tracking-wider flex items-center justify-center gap-1">
              <QrCode className="w-3 h-3 text-[#FF4500]" /> Scan to open
            </p>
          </div>

          <div className="space-y-3 w-full">
            <h4 className="font-bold text-neutral-900 text-sm sm:text-base">
              Available on iOS & Android
            </h4>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Scan with your phone camera or click below to launch the Foodio mobile experience.
            </p>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              {/* Google play button */}
              <button
                type="button"
                onClick={handleDirectDownload}
                className="flex items-center gap-2.5 px-3 py-2 bg-neutral-900 text-white rounded-xl hover:bg-neutral-800 transition-colors text-left"
              >
                <svg className="w-5 h-5 fill-current text-white shrink-0" viewBox="0 0 24 24">
                  <path d="M3.6 1.8c-.3.3-.5.8-.5 1.4v17.6c0 .6.2 1.1.5 1.4l.1.1 9.9-9.9v-.2L3.7 1.7l-.1.1zM17.4 16l-3.8-3.8v-.4l3.8-3.8.1.1 4.5 2.5c1.3.7 1.3 1.9 0 2.6l-4.6 2.8-.02.02zM13.6 12.2L3.7 22.1c.4.1.9 0 1.5-.3l11.1-6.3-2.7-3.3zM13.6 11.8L16.3 8.5 5.2 2.2C4.6 1.9 4.1 1.8 3.7 2l9.9 9.8z" />
                </svg>
                <div>
                  <div className="text-[9px] uppercase tracking-wider text-neutral-400">Get it on</div>
                  <div className="text-xs font-bold leading-tight">Google Play</div>
                </div>
              </button>

              {/* Apple App Store */}
              <button
                type="button"
                onClick={handleDirectDownload}
                className="flex items-center gap-2.5 px-3 py-2 bg-neutral-900 text-white rounded-xl hover:bg-neutral-800 transition-colors text-left"
              >
                <svg className="w-5 h-5 fill-current text-white shrink-0" viewBox="0 0 24 24">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.63-.78 1.06-1.85.94-2.94-.92.04-2.03.62-2.69 1.4-.58.67-1.09 1.76-.96 2.83 1.03.08 2.08-.52 2.71-1.29z" />
                </svg>
                <div>
                  <div className="text-[9px] uppercase tracking-wider text-neutral-400">Download on the</div>
                  <div className="text-xs font-bold leading-tight">App Store</div>
                </div>
              </button>
            </div>
          </div>
        </div>

        {downloadStarted && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Foodio Early Access APK package download initiated for Bangladesh test build!</span>
          </div>
        )}

        {/* SMS link sender */}
        <div className="pt-2 border-t border-neutral-100">
          <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
            Or receive the app download link via SMS:
          </label>
          <form onSubmit={handleSendSms} className="flex gap-2">
            <input
              type="tel"
              placeholder="e.g. 01712345678"
              value={phoneNumber}
              onChange={e => setPhoneNumber(e.target.value)}
              className="flex-1 px-3.5 py-2 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14] focus:border-transparent"
            />
            <Button
              type="submit"
              variant="primary"
              size="md"
              icon={smsSent ? <CheckCircle2 className="w-4 h-4" /> : <Send className="w-4 h-4" />}
            >
              {smsSent ? 'Link Sent!' : 'Send SMS'}
            </Button>
          </form>
          {smsSent && (
            <p className="mt-1.5 text-xs text-emerald-600 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Download link dispatched to your mobile number!
            </p>
          )}
        </div>

        {/* Direct Web / PWA note */}
        <div className="flex items-center justify-between text-xs text-neutral-500 pt-2 border-t border-neutral-100">
          <span className="flex items-center gap-1.5">
            <Smartphone className="w-4 h-4 text-neutral-400" />
            Optimized for fast 4G and offline caching in Bangladesh
          </span>
          <button
            onClick={handleDirectDownload}
            className="text-[#FF3B14] font-semibold hover:underline flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            Direct APK
          </button>
        </div>
      </div>
    </Modal>
  );
};
