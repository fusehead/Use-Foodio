import React, { useRef, useState } from 'react';
import { useAdmin } from '../../context/AdminContext';
import { MenuItem } from '../../types';
import { MENU_CSV_TEMPLATE, MenuCsvParseResult, parseMenuCsv } from '../../utils/menuCsv';
import { X, FileSpreadsheet, Upload, Download, AlertTriangle, CheckCircle2 } from 'lucide-react';

interface ImportMenuCsvModalProps {
  isOpen: boolean;
  restaurantId: string;
  restaurantName: string;
  existingItems: MenuItem[];
  onClose: () => void;
}

export const ImportMenuCsvModal: React.FC<ImportMenuCsvModalProps> = ({
  isOpen,
  restaurantId,
  restaurantName,
  existingItems,
  onClose,
}) => {
  const { addMenuItemsBulk } = useAdmin();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fileName, setFileName] = useState('');
  const [parsed, setParsed] = useState<MenuCsvParseResult | null>(null);
  const [importedCount, setImportedCount] = useState<number | null>(null);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const reset = () => {
    setFileName('');
    setParsed(null);
    setImportedCount(null);
    setError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setImportedCount(null);
    try {
      const text = await file.text();
      setFileName(file.name);
      setParsed(parseMenuCsv(text, existingItems));
    } catch (err: any) {
      setParsed(null);
      setError(err?.message || 'Could not read this file.');
    }
  };

  const handleImport = () => {
    if (!parsed || parsed.items.length === 0) return;
    const count = addMenuItemsBulk(restaurantId, parsed.items);
    if (count === 0) {
      setError('Nothing was imported. Make sure this restaurant is saved, then try again.');
      return;
    }
    setImportedCount(count);
    setParsed(null);
    setFileName('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const downloadTemplate = () => {
    const blob = new Blob(['\uFEFF' + MENU_CSV_TEMPLATE], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'menu-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const categories = parsed ? Array.from(new Set(parsed.items.map(i => i.category))) : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-neutral-900 border border-neutral-800 rounded-3xl shadow-2xl p-6 sm:p-7 max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close"
          className="absolute top-5 right-5 p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-[#FF3B14]/15 text-[#FF3B14] flex items-center justify-center border border-[#FF3B14]/30">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-white">Import menu from CSV</h2>
            <p className="text-xs text-neutral-400 mt-0.5 truncate max-w-xs">
              For: <span className="text-white font-bold">{restaurantName}</span>
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs font-bold text-red-400">
            {error}
          </div>
        )}

        {importedCount !== null ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-xs">
                <div className="font-black text-emerald-300 text-sm">
                  {importedCount} {importedCount === 1 ? 'dish' : 'dishes'} added to the menu
                </div>
                <p className="text-neutral-400 mt-1">
                  You can still edit prices and descriptions, or add more dishes, from the menu list.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={reset}
                className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-bold cursor-pointer"
              >
                Import another file
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="px-5 py-2 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white text-xs font-extrabold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            <div className="p-4 bg-neutral-950 border border-neutral-800 rounded-2xl space-y-3">
              <p className="text-neutral-300 leading-relaxed">
                Columns, in this order: <span className="font-bold text-white">category, name, price</span> are
                required. <span className="text-neutral-400">description, dietary (veg / non-veg), spicy (yes / no), popular (yes / no),
                image (URL), sizes</span> are optional. One row per dish. A dish sold in sizes can be one row per size, for
                example "Italiano Pizza (8")" and "Italiano Pizza (10")" (they are merged into one dish with a size
                selector), or one row with the sizes column: 8"=330|10"=380|12"=470.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-2 bg-[#FF3B14] hover:bg-[#e03410] text-white font-extrabold rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{fileName ? 'Choose a different file' : 'Choose CSV file'}</span>
                </button>
                <button
                  type="button"
                  onClick={downloadTemplate}
                  className="px-3.5 py-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download template</span>
                </button>
                {fileName && <span className="text-neutral-400 truncate max-w-[14rem]">{fileName}</span>}
              </div>
            </div>

            {parsed && (
              <>
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                    <div className="text-lg font-black text-emerald-300">{parsed.items.length}</div>
                    <div className="text-neutral-400">ready to import</div>
                  </div>
                  <div className="p-3 rounded-xl bg-neutral-950 border border-neutral-800">
                    <div className="text-lg font-black text-white">{categories.length}</div>
                    <div className="text-neutral-400">categories</div>
                  </div>
                  <div
                    className={`p-3 rounded-xl border ${
                      parsed.issues.length > 0
                        ? 'bg-amber-500/10 border-amber-500/30'
                        : 'bg-neutral-950 border-neutral-800'
                    }`}
                  >
                    <div className={`text-lg font-black ${parsed.issues.length > 0 ? 'text-amber-300' : 'text-white'}`}>
                      {parsed.issues.length}
                    </div>
                    <div className="text-neutral-400">skipped</div>
                  </div>
                </div>

                {parsed.issues.length > 0 && (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1 max-h-32 overflow-y-auto">
                    <div className="flex items-center gap-1.5 font-bold text-amber-300">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>These rows will not be imported</span>
                    </div>
                    {parsed.issues.map((iss, i) => (
                      <div key={i} className="text-amber-100/80">
                        Line {iss.line}: {iss.message}
                      </div>
                    ))}
                  </div>
                )}

                {parsed.items.length > 0 && (
                  <div className="border border-neutral-800 rounded-2xl overflow-hidden">
                    <div className="max-h-64 overflow-y-auto">
                      <table className="w-full text-left">
                        <thead className="bg-neutral-950 text-neutral-400 sticky top-0">
                          <tr>
                            <th className="px-3 py-2 font-bold">Category</th>
                            <th className="px-3 py-2 font-bold">Dish</th>
                            <th className="px-3 py-2 font-bold text-right">Price (৳)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {parsed.items.map((it, i) => (
                            <tr key={i} className="border-t border-neutral-800 text-neutral-200">
                              <td className="px-3 py-1.5 text-neutral-400">{it.category}</td>
                              <td className="px-3 py-1.5">{it.name}</td>
                              <td className="px-3 py-1.5 text-right font-bold">
                                {it.variants && it.variants.length > 0
                                  ? it.variants.map(v => `${v.label} ${v.price}`).join(' · ')
                                  : it.price}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-neutral-800">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleImport}
                disabled={!parsed || parsed.items.length === 0}
                className="px-5 py-2 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white font-extrabold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                {parsed && parsed.items.length > 0 ? `Import ${parsed.items.length} dishes` : 'Import dishes'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
