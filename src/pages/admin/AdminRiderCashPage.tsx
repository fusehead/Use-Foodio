import React, { useEffect, useMemo, useState } from 'react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { useAdmin } from '../../context/AdminContext';
import { subscribeRiderAccounts, RiderAccountLive } from '../../services/portalAuth';
import { writeActivityLog } from '../../services/platformStore';
import {
  CashHandover,
  CashLine,
  HANDOVER_METHODS,
  HandoverMethod,
  computeRiderCash,
  deleteHandover,
  recordHandover,
  subscribeAllHandovers,
} from '../../services/cashLedger';
import { Banknote, Search, X, HandCoins, Trash2, Clock } from 'lucide-react';

const inputCls =
  'w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white text-xs focus:outline-none focus:border-[#FF3B14] [color-scheme:dark]';
const money = (n: number) => `৳${Math.round(n).toLocaleString()}`;
const ago = (ms?: number) => {
  if (!ms) return '-';
  const days = Math.floor((Date.now() - ms) / 86400000);
  return days <= 0 ? 'today' : days === 1 ? '1 day ago' : `${days} days ago`;
};

export const AdminRiderCashPage: React.FC = () => {
  const { orders, currentAdmin, isSuperAdmin } = useAdmin();
  const [accounts, setAccounts] = useState<RiderAccountLive[]>([]);
  const [handovers, setHandovers] = useState<CashHandover[]>([]);
  const [search, setSearch] = useState('');
  const [showSettled, setShowSettled] = useState(false);

  useEffect(() => subscribeRiderAccounts(setAccounts), []);
  useEffect(() => subscribeAllHandovers(setHandovers), []);

  // cash-on-delivery money each rider collected = his delivered COD orders (cancelled orders collect nothing)
  const linesByRider = useMemo(() => {
    const m = new Map<string, CashLine[]>();
    orders.forEach(o => {
      if (!o.rider?.id || o.status !== 'DELIVERED' || o.paymentMethod !== 'COD') return;
      const k = o.rider.id;
      m.set(k, [...(m.get(k) || []), { orderId: o.id, orderNumber: o.orderNumber, at: o.createdAtMs || 0, amount: o.total }]);
    });
    return m;
  }, [orders]);

  const rows = useMemo(() => {
    const ids = new Set<string>([...linesByRider.keys(), ...handovers.map(h => h.riderId)]);
    return Array.from(ids)
      .map(riderId => {
        const acc = accounts.find(a => (a.riderId || a.id) === riderId);
        const last = handovers.find(h => h.riderId === riderId);
        return {
          riderId,
          name: acc?.name || last?.riderName || riderId,
          phone: acc?.phone || '',
          uid: (acc as any)?.uid || last?.riderUid || '',
          cash: computeRiderCash(riderId, linesByRider.get(riderId) || [], handovers),
          lastHandoverAt: last?.createdAt,
        };
      })
      .sort((a, b) => b.cash.inHand - a.cash.inHand);
  }, [linesByRider, handovers, accounts]);

  const totals = rows.reduce(
    (t, r) => ({ collected: t.collected + r.cash.collected, handed: t.handed + r.cash.handedOver, inHand: t.inHand + r.cash.inHand, holding: t.holding + (r.cash.inHand > 0 ? 1 : 0) }),
    { collected: 0, handed: 0, inHand: 0, holding: 0 }
  );

  const q = search.trim().toLowerCase();
  const shown = rows.filter(r => (showSettled || r.cash.inHand > 0) && (!q || r.name.toLowerCase().includes(q) || r.riderId.toLowerCase().includes(q)));

  // Record-handover dialog
  const [target, setTarget] = useState<(typeof rows)[number] | null>(null);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<HandoverMethod>('Cash at office');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const openDialog = (r: (typeof rows)[number]) => {
    setTarget(r);
    setAmount(String(r.cash.inHand));
    setMethod('Cash at office');
    setReference('');
    setNote('');
    setFormError('');
  };

  const save = async () => {
    if (!target) return;
    const n = Math.round(Number(amount));
    if (!Number.isFinite(n) || n <= 0) return setFormError('Enter the amount you received.');
    if (n > target.cash.inHand) return setFormError(`${target.name} only holds ${money(target.cash.inHand)}. You can not record more than that.`);
    if (!target.uid) return setFormError('This rider has no app account, so the handover can not be linked to him.');
    if (method !== 'Cash at office' && !reference.trim()) return setFormError('Enter the transaction ID / reference of the transfer.');
    setSaving(true);
    setFormError('');
    try {
      await recordHandover({
        riderId: target.riderId,
        riderUid: target.uid,
        riderName: target.name,
        amount: n,
        method,
        reference: reference.trim(),
        note: note.trim(),
        receivedBy: currentAdmin.name,
      });
      writeActivityLog({
        adminName: currentAdmin.name,
        adminRole: currentAdmin.role,
        action: 'Recorded Rider Cash Handover',
        entityType: 'Rider',
        entityId: target.riderId,
        entityName: target.name,
        details: `Received ${money(n)} (${method}${reference.trim() ? `, ref ${reference.trim()}` : ''}).`,
      }).catch(() => {});
      setTarget(null);
    } catch (e: any) {
      setFormError(`Could not save: ${e?.code || e?.message || e}`);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (h: CashHandover) => {
    if (!window.confirm(`Delete this handover of ${money(h.amount)} from ${h.riderName}? The rider will owe it again.`)) return;
    try {
      await deleteHandover(h.id);
      writeActivityLog({
        adminName: currentAdmin.name,
        adminRole: currentAdmin.role,
        action: 'Deleted Rider Cash Handover',
        entityType: 'Rider',
        entityId: h.riderId,
        entityName: h.riderName,
        details: `Removed a recorded handover of ${money(h.amount)} (${h.method}).`,
      }).catch(() => {});
    } catch (e: any) {
      window.alert(`Could not delete: ${e?.code || e?.message || e}`);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
            <Banknote className="w-6 h-6 text-emerald-400" /> Rider Cash
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1 max-w-3xl">
            On cash-on-delivery orders the rider collects the customer's money. This is how much cash each rider holds and still has to hand over to Foodio.
            Cash collected is counted from delivered orders; you record every handover you receive.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            ['Cash with riders now', money(totals.inHand), `${totals.holding} rider${totals.holding === 1 ? '' : 's'} holding cash`, 'text-amber-400'],
            ['Collected from customers', money(totals.collected), 'Delivered cash-on-delivery orders', 'text-white'],
            ['Handed over to Foodio', money(totals.handed), `${handovers.length} handover${handovers.length === 1 ? '' : 's'} recorded`, 'text-emerald-400'],
            ['Longest unsettled', ago(rows.reduce<number | undefined>((o, r) => (r.cash.oldestAt && (!o || r.cash.oldestAt < o) ? r.cash.oldestAt : o), undefined)), 'Oldest cash a rider still holds', 'text-white'],
          ].map(([label, value, sub, color]) => (
            <div key={label} className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">{label}</div>
              <div className={`text-2xl font-black mt-1 ${color}`}>{value}</div>
              <div className="text-[11px] text-neutral-500 mt-0.5">{sub}</div>
            </div>
          ))}
        </div>

        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search rider name or ID..." className={`${inputCls} pl-9`} />
            </div>
            <label className="flex items-center gap-2 text-xs text-neutral-400 font-bold cursor-pointer">
              <input type="checkbox" checked={showSettled} onChange={e => setShowSettled(e.target.checked)} />
              Show riders with nothing to hand over
            </label>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-neutral-500 uppercase text-[10px] tracking-wider border-b border-neutral-800">
                  <th className="py-2.5 px-3">Rider</th>
                  <th className="py-2.5 px-3">COD trips</th>
                  <th className="py-2.5 px-3">Collected</th>
                  <th className="py-2.5 px-3">Handed over</th>
                  <th className="py-2.5 px-3">Cash in hand</th>
                  <th className="py-2.5 px-3">Oldest cash</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {shown.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-neutral-500">
                      {rows.length === 0 ? 'No cash-on-delivery order has been delivered yet.' : 'No rider is holding cash right now.'}
                    </td>
                  </tr>
                )}
                {shown.map(r => (
                  <tr key={r.riderId} className="text-neutral-300">
                    <td className="py-3 px-3">
                      <div className="font-bold text-white">{r.name}</div>
                      <div className="text-[10px] text-neutral-500 font-mono">{r.riderId}</div>
                    </td>
                    <td className="py-3 px-3">{r.cash.trips}</td>
                    <td className="py-3 px-3">{money(r.cash.collected)}</td>
                    <td className="py-3 px-3 text-emerald-400">{money(r.cash.handedOver)}</td>
                    <td className={`py-3 px-3 font-black ${r.cash.inHand > 0 ? 'text-amber-400' : 'text-neutral-500'}`}>{money(r.cash.inHand)}</td>
                    <td className="py-3 px-3 text-neutral-400">
                      {r.cash.oldestAt ? (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {ago(r.cash.oldestAt)}
                        </span>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => openDialog(r)}
                        disabled={r.cash.inHand <= 0}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white font-bold cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <HandCoins className="w-3.5 h-3.5" /> Record handover
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* history */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 sm:p-5 space-y-3">
          <h2 className="text-sm font-black text-white">Handover history</h2>
          {handovers.length === 0 ? (
            <p className="text-xs text-neutral-500">Nothing recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-neutral-500 uppercase text-[10px] tracking-wider border-b border-neutral-800">
                    <th className="py-2 px-3">When</th>
                    <th className="py-2 px-3">Rider</th>
                    <th className="py-2 px-3">Amount</th>
                    <th className="py-2 px-3">How</th>
                    <th className="py-2 px-3">Received by</th>
                    <th className="py-2 px-3">Note</th>
                    {isSuperAdmin && <th className="py-2 px-3" />}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800">
                  {handovers.slice(0, 100).map(h => (
                    <tr key={h.id} className="text-neutral-300">
                      <td className="py-2.5 px-3 whitespace-nowrap">{new Date(h.createdAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                      <td className="py-2.5 px-3 font-bold text-white">{h.riderName}</td>
                      <td className="py-2.5 px-3 text-emerald-400 font-bold">{money(h.amount)}</td>
                      <td className="py-2.5 px-3">
                        {h.method}
                        {h.reference ? <span className="text-neutral-500"> · {h.reference}</span> : null}
                      </td>
                      <td className="py-2.5 px-3">{h.receivedBy}</td>
                      <td className="py-2.5 px-3 text-neutral-500">{h.note || '-'}</td>
                      {isSuperAdmin && (
                        <td className="py-2.5 px-3 text-right">
                          <button type="button" onClick={() => remove(h)} className="text-neutral-600 hover:text-rose-400 cursor-pointer" title="Delete (mistake)">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {target && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={() => !saving && setTarget(null)}>
          <div className="w-full max-w-md bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-black text-white">Record cash handover</h3>
                <p className="text-xs text-neutral-400 mt-0.5">
                  {target.name} holds <strong className="text-amber-400">{money(target.cash.inHand)}</strong>
                </p>
              </div>
              <button type="button" onClick={() => setTarget(null)} className="text-neutral-500 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <label className="block text-xs text-neutral-400 font-bold space-y-1.5">
              Amount received (৳)
              <input type="number" min={1} max={target.cash.inHand} value={amount} onChange={e => setAmount(e.target.value)} className={inputCls} />
            </label>
            <label className="block text-xs text-neutral-400 font-bold space-y-1.5">
              How did he give it?
              <select value={method} onChange={e => setMethod(e.target.value as HandoverMethod)} className={inputCls}>
                {HANDOVER_METHODS.map(m => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
            {method !== 'Cash at office' && (
              <label className="block text-xs text-neutral-400 font-bold space-y-1.5">
                Transaction ID / reference
                <input value={reference} onChange={e => setReference(e.target.value)} className={inputCls} placeholder="e.g. TrxID 9K3L..." />
              </label>
            )}
            <label className="block text-xs text-neutral-400 font-bold space-y-1.5">
              Note (optional)
              <input value={note} onChange={e => setNote(e.target.value)} className={inputCls} maxLength={300} />
            </label>

            {formError && <p className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs font-bold text-rose-300">{formError}</p>}

            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => setTarget(null)} disabled={saving} className="flex-1 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-bold cursor-pointer">
                Cancel
              </button>
              <button type="button" onClick={save} disabled={saving} className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50">
                {saving ? 'Saving...' : 'Save handover'}
              </button>
            </div>
            <p className="text-[10px] text-neutral-500">A saved handover can not be edited. If you made a mistake, the Super Admin can delete it.</p>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminRiderCashPage;
