import React, { useState } from 'react';
import { useAdmin } from '../../context/AdminContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ConfirmModal } from '../../components/admin/AdminModals';
import { PopupBannerAdmin } from '../../components/PopupBanner';
import { DashGameAdminCard } from '../../components/admin/DashGameAdminCard';
import { BUILTIN_PROMOS, promoKey } from '../../services/promos';
import { AdminOffer } from '../../types/admin';

const day = (plus: number) => {
  const d = new Date();
  d.setDate(d.getDate() + plus);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const blank = () => ({
  title: '', code: '', discountType: 'Percentage' as AdminOffer['discountType'], discountAmount: 10, minOrder: 200,
  maxDiscount: 100, restaurantId: '', startDate: day(0), endDate: day(30), usageLimit: 100, listed: true,
});
type Form = ReturnType<typeof blank>;
type Tab = 'running' | 'off' | 'ended';

const worth = (o: { discountType: string; discountAmount: number; maxDiscount?: number }) =>
  o.discountType === 'Free Delivery' ? 'Free delivery'
    : o.discountType === 'Percentage' ? `${o.discountAmount}% off${o.maxDiscount ? ` (up to ৳${o.maxDiscount})` : ''}`
    : `৳${o.discountAmount} off`;

const box = 'w-full px-3 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-white text-sm focus:outline-none focus:border-[#FF3B14]';
const btn = 'px-3 py-2 rounded-xl bg-neutral-800 text-white text-xs font-bold';

export const AdminOffersPage: React.FC = () => {
  const { offers, createOffer, updateOfferStatus, deleteOffer, restaurants } = useAdmin();
  const [tab, setTab] = useState<Tab>('running');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<Form | null>(null);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState<AdminOffer | null>(null);

  // The built-in codes work even when not saved, so they are listed here to be seen and switched off.
  const saved = new Set(offers.map(o => promoKey(o.code)));
  const builtins: AdminOffer[] = Object.values(BUILTIN_PROMOS)
    .filter(p => !saved.has(p.code))
    .map(p => ({ ...p, id: p.code, usageCount: 0, usageLimit: 0 }));
  const all = [...offers, ...builtins];

  const tabOf = (o: AdminOffer): Tab =>
    o.status === 'Expired' || (o.endDate && o.endDate < day(0)) || (o.usageLimit > 0 && o.usageCount >= o.usageLimit)
      ? 'ended'
      : o.status === 'Paused' ? 'off' : 'running';
  const q = search.toLowerCase();
  const shown = all.filter(o => tabOf(o) === tab && `${o.code} ${o.title} ${o.restaurantName || ''}`.toLowerCase().includes(q));

  // A built-in code gets a saved copy the first time it is changed.
  const setStatus = (o: AdminOffer, status: AdminOffer['status']) => {
    if (saved.has(promoKey(o.code))) updateOfferStatus(o.id, status);
    else createOffer({ ...o, status });
  };

  const open = (o?: AdminOffer, copy = false) => {
    setError('');
    setEditing(!!o && !copy);
    if (!o) return setForm(blank());
    setForm({
      ...blank(),
      title: o.title, code: copy ? '' : o.code, discountType: o.discountType, discountAmount: o.discountAmount,
      minOrder: o.minOrder, maxDiscount: o.maxDiscount || 0,
      restaurantId: o.restaurantId || restaurants.find(r => r.name === o.restaurantName)?.id || '',
      startDate: copy || o.startDate < '2020' ? day(0) : o.startDate,
      endDate: copy || o.endDate > '2900' ? day(30) : o.endDate,
      usageLimit: o.usageLimit, listed: o.listed !== false,
    });
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const code = promoKey(form.code);
    if (!code || !form.title.trim()) return setError('Enter a title and a code.');
    if (!editing && all.some(o => promoKey(o.code) === code)) return setError('This code already exists. Edit it, or use another code.');
    if (form.discountType !== 'Free Delivery' && !(form.discountAmount > 0)) return setError('Enter the discount value.');
    if (form.discountType === 'Percentage' && form.discountAmount > 100) return setError('A percentage cannot be more than 100.');
    if (form.endDate < form.startDate) return setError('The end date is before the start date.');
    const old = all.find(o => promoKey(o.code) === code);
    createOffer({
      ...form,
      code,
      maxDiscount: form.discountType === 'Percentage' && form.maxDiscount > 0 ? form.maxDiscount : undefined,
      restaurantName: restaurants.find(r => r.id === form.restaurantId)?.name,
      restaurantId: form.restaurantId || undefined,
      status: editing && old ? old.status : 'Active',
    });
    setForm(null);
  };

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm(f => (f ? { ...f, [k]: v } : f));
  const field = (label: string, input: React.ReactNode) => (
    <label className="block text-xs font-bold text-neutral-400 space-y-1">
      <span>{label}</span>
      {input}
    </label>
  );
  const num = (k: 'discountAmount' | 'minOrder' | 'maxDiscount' | 'usageLimit') => (
    <input className={box} type="number" min={0} value={form![k]} onChange={e => set(k, Number(e.target.value))} />
  );

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black text-white">Offers & Promo Codes</h1>
            <p className="text-xs text-neutral-400">Each customer can use a code once.</p>
          </div>
          <button type="button" onClick={() => open()} className="px-5 py-2.5 rounded-xl bg-[#FF3B14] text-white text-sm font-bold">+ New offer</button>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          {([['running', 'Running'], ['off', 'Turned off'], ['ended', 'Ended']] as const).map(([k, label]) => (
            <button key={k} type="button" onClick={() => setTab(k)} className={`px-4 py-2 rounded-full text-xs font-bold ${tab === k ? 'bg-[#FF3B14] text-white' : 'bg-neutral-900 text-neutral-400'}`}>
              {label} ({all.filter(o => tabOf(o) === k).length})
            </button>
          ))}
          <input className={`${box} sm:w-64 sm:ml-auto`} placeholder="Search code or restaurant" value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {shown.map(o => (
            <div key={o.code} className="bg-neutral-900 border border-neutral-800 rounded-3xl p-5 space-y-3">
              <div className="flex justify-between gap-2">
                <span className="font-mono font-black text-white">{o.code}</span>
                {!saved.has(promoKey(o.code)) && <span className="text-[10px] font-bold text-amber-400">BUILT-IN</span>}
              </div>
              <div className="text-xl font-black text-[#FF3B14]">{worth(o)}</div>
              <div className="text-sm font-bold text-white">{o.title}</div>
              <ul className="text-xs text-neutral-400 space-y-1">
                <li>Minimum order: ৳{o.minOrder}</li>
                <li>Where: {o.restaurantName || 'All restaurants'}</li>
                <li>Used: {o.usageCount}{o.usageLimit > 0 ? ` of ${o.usageLimit}` : ' (no limit)'}</li>
                <li>{o.endDate > '2900' ? 'No end date' : `${o.startDate} to ${o.endDate}`}</li>
              </ul>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={btn} onClick={() => open(o)}>Edit</button>
                <button type="button" className={btn} onClick={() => open(o, true)}>Copy</button>
                {tab !== 'ended' && (
                  <button type="button" className={btn} onClick={() => setStatus(o, o.status === 'Paused' ? 'Active' : 'Paused')}>
                    {o.status === 'Paused' ? 'Turn on' : 'Turn off'}
                  </button>
                )}
                {/* deleting a built-in code would switch it back on, so those can only be turned off */}
                {!BUILTIN_PROMOS[promoKey(o.code)] && (
                  <button type="button" className={`${btn} text-rose-400`} onClick={() => setToDelete(o)}>Delete</button>
                )}
              </div>
            </div>
          ))}
          {!shown.length && <p className="text-sm text-neutral-500">Nothing here.</p>}
        </div>

        <PopupBannerAdmin />

        <DashGameAdminCard />
      </div>

      {form && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-start justify-center overflow-y-auto p-4">
          <form onSubmit={save} className="w-full max-w-lg bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-3 my-8">
            <h3 className="text-lg font-black text-white">{editing ? `Edit ${form.code}` : 'New offer'}</h3>
            {field('Title customers see', <input className={box} value={form.title} onChange={e => set('title', e.target.value)} />)}
            {field('Code', <input className={box} value={form.code} disabled={editing} onChange={e => set('code', promoKey(e.target.value))} />)}
            <div className="grid grid-cols-2 gap-3">
              {field('Type', (
                <select className={box} value={form.discountType} onChange={e => set('discountType', e.target.value as Form['discountType'])}>
                  <option value="Percentage">Percentage (%)</option>
                  <option value="Fixed Amount">Fixed amount (৳)</option>
                  <option value="Free Delivery">Free delivery</option>
                </select>
              ))}
              {form.discountType !== 'Free Delivery' && field(form.discountType === 'Percentage' ? 'Percent' : 'Amount (৳)', num('discountAmount'))}
              {form.discountType === 'Percentage' && field('Max discount (৳, 0 = none)', num('maxDiscount'))}
              {field('Minimum order (৳)', num('minOrder'))}
              {field('Total uses (0 = no limit)', num('usageLimit'))}
              {field('Starts', <input className={box} type="date" required value={form.startDate} onChange={e => set('startDate', e.target.value)} />)}
              {field('Ends', <input className={box} type="date" required value={form.endDate} onChange={e => set('endDate', e.target.value)} />)}
            </div>
            {field('Restaurant', (
              <select className={box} value={form.restaurantId} onChange={e => set('restaurantId', e.target.value)}>
                <option value="">All restaurants</option>
                {restaurants.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            ))}
            <label className="flex items-center gap-2 text-sm text-white">
              <input type="checkbox" className="accent-[#FF3B14]" checked={form.listed} onChange={e => set('listed', e.target.checked)} />
              Show on the customers’ Offers page
            </label>
            <p className="text-xs text-neutral-500">Customer gets: {worth(form)} on orders from ৳{form.minOrder}.</p>
            {error && <p className="text-xs font-bold text-rose-400">{error}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" className={btn} onClick={() => setForm(null)}>Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-[#FF3B14] text-white text-xs font-bold">Save</button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        isOpen={!!toDelete}
        title="Delete offer"
        message={`Delete ${toDelete?.code}? Customers will not be able to use it.`}
        confirmLabel="Delete"
        confirmVariant="danger"
        onConfirm={() => {
          if (toDelete) deleteOffer(toDelete.id);
          setToDelete(null);
        }}
        onCancel={() => setToDelete(null)}
      />
    </AdminLayout>
  );
};
