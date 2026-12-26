import React, { useEffect, useMemo, useState } from 'react';
import { useAdmin } from '../../context/AdminContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { auth, subscribeToOrders } from '../../services/firebase';
import { subscribeAllRiderEarnings } from '../../services/riderEarnings';
import { subscribeAllHandovers, isCollectedCod, computeRiderCash, CashHandover } from '../../services/cashLedger';
import { useRateResolver } from '../../context/useRateResolver';
import {
  MFS_LABEL,
  PayoutRequest,
  markPayoutPaid,
  rejectPayout,
  restaurantNetEarned,
  subscribeAllPayouts,
} from '../../services/payouts';
import { Bike, Building2, CheckCircle2, Clock, Search, XCircle, AlertTriangle, Landmark, Smartphone } from 'lucide-react';

type Tab = 'pending' | 'paid' | 'rejected' | 'all';
type Kind = 'all' | 'restaurant' | 'rider';

const fmt = (n: number) => `৳${n.toLocaleString()}`;

export const AdminPayoutRequestsPage: React.FC = () => {
  const { restaurants } = useAdmin();
  const { rateFor } = useRateResolver();

  const [rows, setRows] = useState<PayoutRequest[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [rawOrders, setRawOrders] = useState<any[]>([]);
  const [riderEarnings, setRiderEarnings] = useState<{ riderId: string; total: number }[]>([]);
  const [handovers, setHandovers] = useState<CashHandover[]>([]);

  const [tab, setTab] = useState<Tab>('pending');
  const [kind, setKind] = useState<Kind>('all');
  const [search, setSearch] = useState('');

  const [payModal, setPayModal] = useState<PayoutRequest | null>(null);
  const [rejectModal, setRejectModal] = useState<PayoutRequest | null>(null);
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const u1 = subscribeAllPayouts(r => {
      setRows(r);
      setLoaded(true);
    });
    const u2 = subscribeToOrders(setRawOrders);
    const u3 = subscribeAllRiderEarnings(r => setRiderEarnings(r as any));
    const u4 = subscribeAllHandovers(setHandovers);
    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, []);

  /** What this restaurant / rider has really earned (from Firestore orders / earning records). */
  const earnedFor = (p: PayoutRequest): number => {
    if (p.entityType === 'rider') {
      return riderEarnings.filter(e => e.riderId === p.entityId).reduce((s, e) => s + (Number(e.total) || 0), 0);
    }
    const rate = rateFor(p.entityId);
    return restaurantNetEarned(
      rawOrders.filter(o => o.restaurantId === p.entityId),
      rate
    );
  };

  /** Cash-on-delivery money this RIDER still holds (collected from customers, not yet handed over to Foodio). 0 for restaurants. */
  const cashInHandFor = (p: PayoutRequest): number => {
    if (p.entityType !== 'rider') return 0;
    const lines = rawOrders
      .filter(o => o.riderId === p.entityId && isCollectedCod(o))
      .map(o => ({ orderId: o.id, orderNumber: o.orderNumber || o.id, at: Number(o.createdAtMs) || 0, amount: Number(o.total) || 0 }));
    return computeRiderCash(p.entityId, lines, handovers).inHand;
  };

  /** Earned minus every OTHER pending/paid request of the same account = the most this request may be. */
  const capacityFor = (p: PayoutRequest): number => {
    const others = rows
      .filter(r => r.entityType === p.entityType && r.entityId === p.entityId && r.id !== p.id && r.status !== 'rejected')
      .reduce((s, r) => s + r.amount, 0);
    return earnedFor(p) - others;
  };

  const pending = rows.filter(r => r.status === 'pending');
  const pendingAmount = pending.reduce((s, r) => s + r.amount, 0);
  const paidAmount = rows.filter(r => r.status === 'paid').reduce((s, r) => s + r.amount, 0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter(r => {
      if (tab !== 'all' && r.status !== tab) return false;
      if (kind !== 'all' && r.entityType !== kind) return false;
      if (!q) return true;
      return [r.entityName, r.entityId, r.accountHolderName, r.walletNumber, r.accountNumber, r.bankName, r.contactPhone, r.referenceNumber]
        .filter(Boolean)
        .some(v => String(v).toLowerCase().includes(q));
    });
  }, [rows, tab, kind, search]);

  const openPay = (p: PayoutRequest) => {
    setPayModal(p);
    setReference('');
    setNote('');
    setError('');
  };
  const openReject = (p: PayoutRequest) => {
    setRejectModal(p);
    setNote('');
    setError('');
  };

  const adminEmail = () => auth.currentUser?.email || 'admin';

  const confirmPay = async () => {
    if (!payModal) return;
    setBusy(true);
    setError('');
    try {
      await markPayoutPaid(payModal.id, reference, note, adminEmail());
      setPayModal(null);
    } catch (e: any) {
      setError(e?.message || 'Could not save. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const confirmReject = async () => {
    if (!rejectModal) return;
    setBusy(true);
    setError('');
    try {
      await rejectPayout(rejectModal.id, note, adminEmail());
      setRejectModal(null);
    } catch (e: any) {
      setError(e?.message || 'Could not save. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const Row = ({ label, value }: { label: string; value?: string }) =>
    value ? (
      <div className="flex justify-between gap-3 text-[11px]">
        <span className="text-neutral-500">{label}</span>
        <span className="text-neutral-200 font-medium text-right break-all">{value}</span>
      </div>
    ) : null;

  const inputCls =
    'w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white placeholder-neutral-600 focus:outline-none focus:border-[#FF3B14]';

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white">Payout Requests</h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Restaurants and riders request their earnings here. Send the money by bank / mobile wallet, then mark it paid. Their portal
              balance updates instantly.
            </p>
          </div>
          <div className="px-3.5 py-1.5 bg-neutral-900 border border-neutral-800 rounded-xl text-xs font-bold text-neutral-300">
            Waiting: <strong className="text-amber-400">{fmt(pendingAmount)}</strong>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Pending</span>
              <Clock className="w-4 h-4 text-amber-400" />
            </div>
            <p className="text-2xl font-black text-amber-400">{pending.length}</p>
            <span className="text-[10px] text-neutral-400">{fmt(pendingAmount)} to send</span>
          </div>
          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Paid Out</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-2xl font-black text-white">{fmt(paidAmount)}</p>
            <span className="text-[10px] text-emerald-400">{rows.filter(r => r.status === 'paid').length} requests</span>
          </div>
          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl col-span-2 sm:col-span-1">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">All Requests</span>
              <Building2 className="w-4 h-4 text-sky-400" />
            </div>
            <p className="text-2xl font-black text-white">{rows.length}</p>
            <span className="text-[10px] text-neutral-400">
              {rows.filter(r => r.entityType === 'restaurant').length} restaurant • {rows.filter(r => r.entityType === 'rider').length} rider
            </span>
          </div>
        </div>

        <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            {(['pending', 'paid', 'rejected', 'all'] as Tab[]).map(t => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-3 py-1.5 rounded-xl capitalize cursor-pointer ${
                  tab === t ? 'bg-[#FF3B14] text-white' : 'bg-neutral-950 text-neutral-400 border border-neutral-800 hover:text-white'
                }`}
              >
                {t}
              </button>
            ))}
            <span className="w-px h-5 bg-neutral-800 mx-1" />
            {(['all', 'restaurant', 'rider'] as Kind[]).map(k => (
              <button
                key={k}
                onClick={() => setKind(k)}
                className={`px-3 py-1.5 rounded-xl capitalize cursor-pointer ${
                  kind === k ? 'bg-neutral-700 text-white' : 'bg-neutral-950 text-neutral-400 border border-neutral-800 hover:text-white'
                }`}
              >
                {k === 'all' ? 'Everyone' : k === 'restaurant' ? 'Restaurants' : 'Riders'}
              </button>
            ))}
          </div>
          <div className="relative text-xs">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              placeholder="Search name, ID, account number, wallet, phone or reference…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className={`${inputCls} pl-9`}
            />
          </div>
        </div>

        {!loaded ? (
          <p className="text-xs text-neutral-500">Loading…</p>
        ) : filtered.length === 0 ? (
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl py-12 text-center text-xs text-neutral-500">
            No payout requests here.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filtered.map(p => {
              const capacity = capacityFor(p);
              const over = p.status === 'pending' && p.amount > capacity;
              return (
                <div key={p.id} className="bg-neutral-900 border border-neutral-800 rounded-3xl p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`p-2 rounded-xl ${
                          p.entityType === 'restaurant' ? 'bg-sky-500/15 text-sky-400' : 'bg-emerald-500/15 text-emerald-400'
                        }`}
                      >
                        {p.entityType === 'restaurant' ? <Building2 className="w-4 h-4" /> : <Bike className="w-4 h-4" />}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-white text-sm truncate">{p.entityName}</p>
                        <p className="text-[10px] text-neutral-500 capitalize">
                          {p.entityType} • {p.entityId}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xl font-black text-emerald-400">{fmt(p.amount)}</p>
                      <span
                        className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          p.status === 'paid'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : p.status === 'rejected'
                            ? 'bg-red-500/15 text-red-400'
                            : 'bg-amber-500/15 text-amber-400'
                        }`}
                      >
                        {p.status}
                      </span>
                    </div>
                  </div>

                  <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-3 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-white pb-1">
                      {p.channel === 'mfs' ? <Smartphone className="w-3.5 h-3.5 text-pink-400" /> : <Landmark className="w-3.5 h-3.5 text-sky-400" />}
                      {p.channel === 'mfs'
                        ? `${MFS_LABEL[p.mfsProvider || 'bkash']} (${p.walletKind || 'personal'})`
                        : 'Bank transfer'}
                    </div>
                    {p.channel === 'mfs' ? (
                      <Row label="Wallet number" value={p.walletNumber} />
                    ) : (
                      <>
                        <Row label="Bank" value={p.bankName} />
                        <Row label="Branch" value={p.branchName} />
                        <Row label="Account number" value={p.accountNumber} />
                        <Row label="Routing no." value={p.routingNumber} />
                      </>
                    )}
                    <Row label="Account holder" value={p.accountHolderName} />
                    <Row label="Contact" value={p.contactPhone} />
                    <Row label="Note" value={p.note} />
                    <Row label="Requested" value={new Date(p.createdAt).toLocaleString()} />
                    {p.status !== 'pending' && <Row label="Processed" value={p.processedAt ? new Date(p.processedAt).toLocaleString() : ''} />}
                    <Row label="Reference" value={p.referenceNumber} />
                    <Row label={p.status === 'rejected' ? 'Reason' : 'Admin note'} value={p.adminNote} />
                  </div>

                  {p.status === 'pending' && (
                    <>
                      <p className={`text-[11px] flex items-center gap-1.5 ${over ? 'text-red-400' : 'text-neutral-500'}`}>
                        {over && <AlertTriangle className="w-3.5 h-3.5" />}
                        Earned {fmt(earnedFor(p))} • this request can be at most {fmt(Math.max(0, capacity))}
                        {over ? ' — amount is higher than what they earned, check before paying.' : ''}
                      </p>
                      {cashInHandFor(p) > 0 && (
                        <p className="text-[11px] flex items-center gap-1.5 font-bold text-amber-400">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          This rider still holds {fmt(cashInHandFor(p))} of cash-on-delivery money. Record the handover before paying.
                        </p>
                      )}
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openReject(p)}
                          className="px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-red-300 font-bold text-[11px] cursor-pointer flex items-center gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>
                        <button
                          onClick={() => openPay(p)}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] cursor-pointer flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Mark as Paid
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {(payModal || rejectModal) && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 max-w-md w-full space-y-4">
            {payModal ? (
              <>
                <h3 className="text-white font-bold">Mark payout as paid</h3>
                <p className="text-xs text-neutral-400">
                  Confirm you already sent <strong className="text-emerald-400">{fmt(payModal.amount)}</strong> to {payModal.entityName} (
                  {payModal.channel === 'mfs'
                    ? `${MFS_LABEL[payModal.mfsProvider || 'bkash']} ${payModal.walletNumber}`
                    : `${payModal.bankName}, A/C ${payModal.accountNumber}`}
                  ). Their portal will show it as paid right away.
                </p>
                {cashInHandFor(payModal) > 0 && (
                  <p className="text-xs font-bold text-amber-400 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2">
                    Warning: {payModal.entityName} still holds {fmt(cashInHandFor(payModal))} of cash-on-delivery money that belongs to Foodio. Record the cash handover first.
                  </p>
                )}
                <input
                  value={reference}
                  onChange={e => setReference(e.target.value)}
                  placeholder="Transaction / reference number (required)"
                  className={inputCls}
                />
                <input value={note} onChange={e => setNote(e.target.value)} placeholder="Note (optional)" className={inputCls} />
              </>
            ) : (
              rejectModal && (
                <>
                  <h3 className="text-white font-bold">Reject payout request</h3>
                  <p className="text-xs text-neutral-400">
                    {fmt(rejectModal.amount)} goes back to {rejectModal.entityName}'s available balance. They will see your reason.
                  </p>
                  <input
                    value={note}
                    onChange={e => setNote(e.target.value)}
                    placeholder="Reason (required), e.g. wrong account number"
                    className={inputCls}
                  />
                </>
              )
            )}
            {error && <p className="text-xs text-red-400">{error}</p>}
            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  setPayModal(null);
                  setRejectModal(null);
                }}
                className="px-4 py-2 rounded-xl bg-neutral-800 text-white text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={payModal ? confirmPay : confirmReject}
                disabled={busy}
                className={`px-4 py-2 rounded-xl text-white text-xs font-bold cursor-pointer disabled:opacity-60 ${
                  payModal ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-red-600 hover:bg-red-500'
                }`}
              >
                {busy ? 'Saving…' : payModal ? 'Confirm Paid' : 'Reject Request'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
