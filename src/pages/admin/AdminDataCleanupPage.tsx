import React, { useState } from 'react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { useAdmin } from '../../context/AdminContext';
import { writeActivityLog } from '../../services/platformStore';
import { buildCleanupPlan, backupJson, runCleanup, CleanupPlan, CleanupScope, CleanupResult } from '../../services/dataCleanup';
import { AlertTriangle, Download, Search, Trash2, CheckCircle2 } from 'lucide-react';

const inputCls =
  'w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white text-xs focus:outline-none focus:border-[#FF3B14] [color-scheme:dark]';

export const AdminDataCleanupPage: React.FC = () => {
  const { currentAdmin } = useAdmin();

  // default cut-off: nothing selected, the person must choose it on purpose
  const [beforeText, setBeforeText] = useState('');
  const [scope, setScope] = useState<CleanupScope>('all');
  const [includePayouts, setIncludePayouts] = useState(false);
  const [includeHandovers, setIncludeHandovers] = useState(false);
  const [releasePromos, setReleasePromos] = useState(true);

  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [plan, setPlan] = useState<CleanupPlan | null>(null);
  const [backedUp, setBackedUp] = useState(false);
  const [typed, setTyped] = useState('');
  const [result, setResult] = useState<CleanupResult | null>(null);

  const reset = () => {
    setPlan(null);
    setBackedUp(false);
    setTyped('');
    setResult(null);
  };

  const check = async () => {
    setError('');
    reset();
    const before = beforeText ? new Date(beforeText).getTime() : NaN;
    if (!Number.isFinite(before)) {
      setError('Please pick the date and time first: orders created BEFORE it will be listed.');
      return;
    }
    setBusy('Counting... (nothing is deleted)');
    try {
      setPlan(await buildCleanupPlan({ before, scope, includePayouts, includeHandovers, releasePromos }));
    } catch (e: any) {
      setError(`Could not read the data: ${e?.code || e?.message || e}. Sign in as the Super Admin.`);
    } finally {
      setBusy('');
    }
  };

  const downloadBackup = () => {
    if (!plan) return;
    const blob = new Blob([backupJson(plan)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `foodio-orders-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackedUp(true);
  };

  const confirmText = plan ? `DELETE ${plan.orders.length}` : '';
  const canDelete = !!plan && plan.orders.length + plan.payoutIds.length + plan.handoverIds.length > 0 && backedUp && typed.trim() === confirmText && !busy;

  const doDelete = async () => {
    if (!plan || !canDelete) return;
    setError('');
    try {
      const res = await runCleanup(plan, setBusy);
      setResult(res);
      writeActivityLog({
        adminName: currentAdmin.name,
        adminRole: currentAdmin.role,
        action: 'Test Data Cleanup',
        entityType: 'Settings',
        entityId: 'data-cleanup',
        entityName: 'Test data cleanup',
        details: `Deleted ${res.orders} orders (before ${new Date(plan.filter.before).toLocaleString()}), ${res.chatMessages} chat messages and ${res.other} related records.`,
      }).catch(() => {});
      setPlan(null);
      setBackedUp(false);
      setTyped('');
    } catch (e: any) {
      setError(`Stopped half way: ${e?.code || e?.message || e}. The orders were removed last, so you can press "Check" and run it again.`);
    } finally {
      setBusy('');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-5xl">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
            <Trash2 className="w-6 h-6 text-rose-400" /> Test Data Cleanup
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1">
            Remove old TEST orders before launch, so Settlements, Platform Revenue, Payments and the Dashboard start from zero.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 space-y-1.5">
          <div className="flex items-center gap-2 font-bold text-rose-300">
            <AlertTriangle className="w-4 h-4" /> Deleting can not be undone
          </div>
          <p>
            First you only COUNT. Then you download a backup file, and only then the Delete button opens. Restaurants, riders, customers, menus, offers and
            commission rates are never touched. Orders from the last hour are always kept.
          </p>
        </div>

        {/* Step 1 */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-black text-white">Step 1: choose what to remove</h2>
          <div className="grid sm:grid-cols-2 gap-4 text-xs">
            <label className="space-y-1.5 text-neutral-400 font-bold">
              Orders created BEFORE
              <input type="datetime-local" value={beforeText} onChange={e => setBeforeText(e.target.value)} className={inputCls} />
            </label>
            <label className="space-y-1.5 text-neutral-400 font-bold">
              Which orders
              <select value={scope} onChange={e => setScope(e.target.value as CleanupScope)} className={inputCls}>
                <option value="all">All orders before that time (delivered, cancelled, unfinished)</option>
                <option value="unfinished">Only cancelled / unfinished ones (keep delivered orders)</option>
              </select>
            </label>
          </div>
          <label className="flex items-start gap-2 text-xs text-neutral-300 cursor-pointer">
            <input type="checkbox" checked={releasePromos} onChange={e => setReleasePromos(e.target.checked)} className="mt-0.5" />
            <span>Give back the promo codes these orders used (so test orders do not use up a coupon's limit)</span>
          </label>
          <label className="flex items-start gap-2 text-xs text-neutral-300 cursor-pointer">
            <input type="checkbox" checked={includePayouts} onChange={e => setIncludePayouts(e.target.checked)} className="mt-0.5" />
            <span>
              Also delete payout requests created before that time <span className="text-amber-400">(money records: only for test payouts)</span>
            </span>
          </label>
          <label className="flex items-start gap-2 text-xs text-neutral-300 cursor-pointer">
            <input type="checkbox" checked={includeHandovers} onChange={e => setIncludeHandovers(e.target.checked)} className="mt-0.5" />
            <span>
              Also delete rider cash handover records created before that time <span className="text-amber-400">(only for test handovers)</span>
            </span>
          </label>
          <button
            type="button"
            onClick={check}
            disabled={!!busy}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-neutral-100 hover:bg-white text-neutral-900 text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <Search className="w-4 h-4" /> Check what would be deleted
          </button>
        </div>

        {busy && <p className="text-xs font-bold text-amber-300">{busy}</p>}
        {error && <p className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs font-bold text-rose-300">{error}</p>}

        {result && (
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 mt-0.5" />
            <span>
              Done. Removed <strong>{result.orders}</strong> orders, {result.chatMessages} chat messages and {result.other} related records. Open Settlements /
              Platform Revenue to see the new totals.
            </span>
          </div>
        )}

        {/* Step 2 */}
        {plan && (
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-black text-white">Step 2: this is what would be deleted</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              {[
                ['Orders', plan.orders.length],
                ['Rider earnings', plan.earningIds.length],
                ['Reviews', plan.riderReviewIds.length + plan.restaurantReviewIds.length],
                ['Dispatch cards', plan.dispatchIds.length],
                ['Promo uses given back', plan.promoUsageIds.length],
                ['Payout requests', plan.payoutIds.length],
                ['Cash handovers', plan.handoverIds.length],
              ].map(([label, n]) => (
                <div key={label as string} className="bg-neutral-950 border border-neutral-800 rounded-xl p-3">
                  <div className="text-neutral-500 font-bold">{label}</div>
                  <div className="text-xl font-black text-white">{n}</div>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-neutral-500">
              Everything before {new Date(plan.filter.before).toLocaleString()} (the chat messages of these orders go with them).
              {plan.withoutDate > 0 && ` ${plan.withoutDate} old order(s) have no recorded time and are counted as old.`}
            </p>

            {plan.orders.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-neutral-800">
                <table className="w-full text-left text-[11px]">
                  <thead>
                    <tr className="bg-neutral-950 text-neutral-500 uppercase text-[10px] tracking-wider">
                      <th className="py-2 px-3">Order</th>
                      <th className="py-2 px-3">Customer</th>
                      <th className="py-2 px-3">Restaurant</th>
                      <th className="py-2 px-3">Total</th>
                      <th className="py-2 px-3">Status</th>
                      <th className="py-2 px-3">Placed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800">
                    {plan.orders.slice(0, 40).map(o => (
                      <tr key={o._docId} className="text-neutral-300">
                        <td className="py-2 px-3 font-mono font-bold text-orange-400">{o.orderNumber || o.id}</td>
                        <td className="py-2 px-3">{o.customerName || o.deliveryAddress?.customerName || '-'}</td>
                        <td className="py-2 px-3">{o.restaurantName || '-'}</td>
                        <td className="py-2 px-3">৳{o.total}</td>
                        <td className="py-2 px-3">{o.restaurantStatus || o.status || '-'}</td>
                        <td className="py-2 px-3">{o.createdAtMs ? new Date(o.createdAtMs).toLocaleString() : 'no time'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {plan.orders.length > 40 && (
                  <p className="p-2.5 text-[11px] text-neutral-500 bg-neutral-950">... and {plan.orders.length - 40} more (all of them are in the backup file)</p>
                )}
              </div>
            )}

            {plan.orders.length + plan.payoutIds.length + plan.handoverIds.length === 0 ? (
              <p className="text-xs font-bold text-emerald-400">Nothing matches: there is nothing to delete.</p>
            ) : (
              <div className="space-y-3 pt-2 border-t border-neutral-800">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={downloadBackup}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-bold cursor-pointer"
                  >
                    <Download className="w-4 h-4" /> Download backup (required)
                  </button>
                  <span className={`text-[11px] font-bold ${backedUp ? 'text-emerald-400' : 'text-neutral-500'}`}>
                    {backedUp ? 'Backup downloaded: keep the file safe.' : 'The Delete button stays locked until you download the backup.'}
                  </span>
                </div>
                <label className="block text-xs text-neutral-400 font-bold space-y-1.5">
                  To confirm, type <span className="font-mono text-rose-300">{confirmText}</span>
                  <input value={typed} onChange={e => setTyped(e.target.value)} disabled={!backedUp} className={inputCls} placeholder={confirmText} />
                </label>
                <button
                  type="button"
                  onClick={doDelete}
                  disabled={!canDelete}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <Trash2 className="w-4 h-4" /> Delete permanently
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminDataCleanupPage;
