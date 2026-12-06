import React, { useRef, useState } from 'react';
import { Upload, Image as ImageIcon } from 'lucide-react';
import { compressImageFile } from '../../utils/imageUpload';

interface DishImageUploadProps {
  value: string;
  onChange: (url: string) => void;
  /** Optional ready-made photos the restaurant can pick instead of uploading. */
  presets?: string[];
}

/** Upload a dish photo from the device (auto-compressed), or paste a URL / pick a preset. */
export const DishImageUpload: React.FC<DishImageUploadProps> = ({ value, onChange, presets = [] }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      setNotice('Optimizing image...');
      const res = await compressImageFile(file, 800, 600, 0.82);
      onChange(res.dataUrl);
      setNotice(`Photo ready (${res.sizeKb} KB)`);
    } catch (err) {
      setNotice('');
      setError(err instanceof Error ? err.message : 'Could not upload this image.');
    } finally {
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-start gap-3">
        <div className="w-24 h-24 rounded-xl overflow-hidden border border-neutral-200 bg-neutral-50 flex items-center justify-center shrink-0">
          {value ? (
            <img loading="lazy" decoding="async" src={value} alt="Dish preview" className="w-full h-full object-cover" />
          ) : (
            <ImageIcon className="w-6 h-6 text-neutral-300" />
          )}
        </div>
        <div className="flex-1 space-y-2">
          <input ref={inputRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl bg-neutral-900 text-white hover:bg-neutral-800 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload dish photo
          </button>
          {notice && <p className="text-[11px] text-emerald-600 font-semibold">{notice}</p>}
          {error && <p className="text-[11px] text-rose-600 font-semibold">{error}</p>}
          <input
            type="text"
            value={value.startsWith('data:') ? '' : value}
            onChange={e => {
              onChange(e.target.value);
              setNotice('');
            }}
            placeholder="Or paste an image URL (https://...)"
            className="w-full px-3.5 py-2 text-xs border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
          />
        </div>
      </div>

      {presets.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
          {presets.map((src, i) => (
            <img
              key={i}
              src={src}
              alt=""
              onClick={() => {
                onChange(src);
                setNotice('');
              }}
              className={`w-14 h-14 rounded-xl object-cover cursor-pointer border-2 transition-all shrink-0 ${
                value === src ? 'border-[#FF3B14] scale-105' : 'border-neutral-200 opacity-70 hover:opacity-100'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
};
