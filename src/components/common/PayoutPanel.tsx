import React, { useState } from 'react';
import { Wallet, X, CheckCircle2, Landmark, Smartphone } from 'lucide-react';
import {
  BalanceSummary,
  MFS_LABEL,
  MIN_PAYOUT,
  MfsProvider,
  PayoutChannel,
  PayoutInput,
  PayoutRequest,
  WalletKind,
  describeAccount,
  validatePayoutInput,
} from '../../services/payouts';

interface Props {
  theme: 'dark' | 'light';
  summary: BalanceSummary;
  payouts: PayoutRequest[];
  /** Shown in the subtitle, e.g. "Total earned ৳12,400" */
  earnedLabel?: string;
  defaultHolderName?: string;
  defaultPhone?: string;
  onSubmit: (input: PayoutInput) => Promise<void>;
  /** When set, payouts are closed and this text tells the person why (e.g. cash still to be handed over to Foodio). */
  blockedReason?: string;
}

const T = {
  dark: {
    card: 'bg-neutral-900 border border-neutral-800',
    sub: 'bg-neutral-950 border border-neutral-800',
    title: 'text-white',
    muted: 'text-neutral-400',
    faint: 'text-neutral-500',
    divide: 'divide-neutral-800',
    input:
      'w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-sm text-white placeholder-neutral-600 focus:outline-none focus:border-[#FF3B14]',
    label: 'block text-[11px] font-bold text-neutral-300 uppercase tracking-wider mb-1.5',
    chipOn: 'border-[#FF3B14] bg-[#FF3B14]/10 text-white',
    chipOff: 'border-neutral-800 bg-neutral-950 text-neutral-400',
    cancel: 'bg-neutral-800 text-white border border-neutral-700',
    modal: 'bg-neutral-900 border border-neutral-800 text-white',
    avail: 'text-emerald-400',
  },
  light: {
    card: 'bg-white border border-neutral-200/90 shadow-xs',
    sub: 'bg-neutral-50 border border-neutral-200',
    title: 'text-neutral-900',
    muted: 'text-neutral-500',
    faint: 'text-neutral-400',
    divide: 'divide-neutral-100',
    input:
      'w-full px-4 py-2.5 bg-white border border-neutral-300 rounded-xl text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-[#FF3B14]',
    label: 'block text-[11px] font-bold text-neutral-600 uppercase tracking-wider mb-1.5',
    chipOn: 'border-[#FF3B14] bg-orange-50 text-neutral-900',
    chipOff: 'border-neutral-300 bg-white text-neutral-500',
    cancel: 'bg-neutral-100 text-neutral-800 border border-neutral-200',
    modal: 'bg-white border border-neutral-200 text-neutral-900',
    avail: 'text-emerald-600',
  },
} as const;

const statusClass = (s: PayoutRequest['status']) =>
  s === 'paid'
    ? 'bg-emerald-500/15 text-emerald-500'
    : s === 'rejected'
    ? 'bg-red-500/15 text-red-500'
    : 'bg-amber-500/15 text-amber-500';

export const PayoutPanel: React.FC<Props> = ({
  theme,
  summary,
  payouts,
  earnedLabel,
  defaultHolderName = '',
  defaultPhone = '',
  onSubmit,
  blockedReason,
}) => {
  const t = T[theme];
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const [amount, setAmount] = useState('');
  const [channel, setChannel] = useState<PayoutChannel>('mfs');
  const [holder, setHolder] = useState('');
  const [contact, setContact] = useState('');
  const [note, setNote] = useState('');
  const [mfsProvider, setMfsProvider] = useState<MfsProvider>('bkash');
  const [walletKind, setWalletKind] = useState<WalletKind>('personal');
  const [walletNumber, setWalletNumber] = useState('');
  const [bankName, setBankName] = useState('');
  const [branchName, setBranchName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [routingNumber, setRoutingNumber] = useState('');

  const openForm = () => {
    // Start from the last request so account details don't have to be typed again.
    const last = payouts[0];
    setAmount(summary.available >= MIN_PAYOUT ? String(summary.available) : '');
    setChannel(last?.channel || 'mfs');
    setHolder(last?.accountHolderName || defaultHolderName);
    setContact(last?.contactPhone || defaultPhone.replace(/\D/g, '').slice(-11));
    setNote('');
    setMfsProvider(last?.mfsProvider || 'bkash');
    setWalletKind(last?.walletKind || 'personal');
    setWalletNumber(last?.walletNumber || '');
    setBankName(last?.bankName || '');
    setBranchName(last?.branchName || '');
    setAccountNumber(last?.accountNumber || '');
    setRoutingNumber(last?.routingNumber || '');
    setError('');
    setDone(false);
    setOpen(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const input: PayoutInput = {
      amount: Math.floor(Number(amount)),
      channel,
      accountHolderName: holder,
      contactPhone: contact,
      note,
      ...(channel === 'mfs'
        ? { mfsProvider, walletKind, walletNumber }
        : { bankName, branchName, accountNumber, routingNumber }),
    };
    if (blockedReason) return setError(blockedReason);
    const problem = validatePayoutInput(input);
    if (problem) return setError(problem);
    if (input.amount > summary.available) return setError('Amount is more than your available balance.');
    setBusy(true);
    try {
      await onSubmit(input);
      setDone(true);
    } catch (err: any) {
      setError(err?.message || 'Could not send the request. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const digits = (v: string, max: number) => v.replace(/\D/g, '').slice(0, max);

  return (
    <div className={`${t.card} rounded-3xl p-5 sm:p-6 space-y-5`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-orange-500">Payouts</span>
          <h3 className={`text-base font-bold ${t.title}`}>Withdraw your earnings</h3>
          <p className={`text-xs ${t.muted}`}>
            {earnedLabel ? `${earnedLabel} • ` : ''}Minimum ৳{MIN_PAYOUT}. Foodio sends the money to your bank or mobile
            wallet and marks the request as paid.
          </p>
        </div>
        <button
          type="button"
          onClick={openForm}
          disabled={summary.available < MIN_PAYOUT || !!blockedReason}
          className="px-4 py-2.5 rounded-xl bg-[#FF3B14] hover:bg-[#e63412] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md shadow-[#FF3B14]/20 self-start"
        >
          <Wallet className="w-4 h-4" />
          Request Payout
        </button>
      </div>

      {blockedReason && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs font-bold text-amber-800">{blockedReason}</div>
      )}

      <div className="grid grid-cols-3 gap-3">
        <div className={`${t.sub} rounded-2xl p-3`}>
          <p className={`text-[10px] font-bold uppercase ${t.faint}`}>Available</p>
          <p className={`text-lg sm:text-xl font-black ${t.avail}`}>৳{summary.available.toLocaleString()}</p>
        </div>
        <div className={`${t.sub} rounded-2xl p-3`}>
          <p className={`text-[10px] font-bold uppercase ${t.faint}`}>Pending</p>
          <p className="text-lg sm:text-xl font-black text-amber-500">৳{summary.pending.toLocaleString()}</p>
        </div>
        <div className={`${t.sub} rounded-2xl p-3`}>
          <p className={`text-[10px] font-bold uppercase ${t.faint}`}>Paid Out</p>
          <p className={`text-lg sm:text-xl font-black ${t.title}`}>৳{summary.paid.toLocaleString()}</p>
        </div>
      </div>

      {payouts.length === 0 ? (
        <p className={`text-xs ${t.faint}`}>No payout requests yet.</p>
      ) : (
        <div className={`divide-y ${t.divide}`}>
          {payouts.map(p => (
            <div key={p.id} className="py-3 flex items-start justify-between gap-3 text-xs">
              <div className="min-w-0">
                <p className={`font-bold ${t.title}`}>
                  ৳{p.amount.toLocaleString()} • {p.channel === 'mfs' ? 'Mobile wallet' : 'Bank transfer'}
                </p>
                <p className={`text-[11px] ${t.muted} truncate`}>{describeAccount(p)}</p>
                <p className={`text-[10px] ${t.faint}`}>
                  Requested {new Date(p.createdAt).toLocaleString()}
                  {p.status === 'paid' && p.processedAt ? ` • Paid ${new Date(p.processedAt).toLocaleString()}` : ''}
                </p>
                {p.status === 'paid' && p.referenceNumber && (
                  <p className="text-[10px] font-mono text-emerald-500">Ref: {p.referenceNumber}</p>
                )}
                {p.status === 'rejected' && p.adminNote && (
                  <p className="text-[10px] text-red-500">Reason: {p.adminNote}</p>
                )}
              </div>
              <span className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${statusClass(p.status)}`}>
                {p.status}
              </span>
            </div>
          ))}
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className={`${t.modal} rounded-3xl p-6 sm:p-7 max-w-lg w-full space-y-4 my-6`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold">
                <Wallet className="w-5 h-5 text-emerald-500" />
                <span>Request Payout</span>
              </div>
              <button type="button" onClick={() => setOpen(false)} className={`${t.faint} hover:opacity-70 cursor-pointer`}>
                <X className="w-5 h-5" />
              </button>
            </div>

            {done ? (
              <div className="text-center py-6 space-y-3">
                <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-500 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h4 className="text-lg font-bold">Payout Requested</h4>
                <p className={`text-xs ${t.muted}`}>
                  Your request was sent to Foodio. It shows as pending here and turns to paid, with the transaction
                  reference, once the admin sends the money.
                </p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-5 py-2 rounded-xl bg-[#FF3B14] text-white text-xs font-bold cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                <div className={`${t.sub} rounded-2xl p-3 flex items-center justify-between`}>
                  <span className={`text-xs ${t.muted}`}>Available balance</span>
                  <span className={`text-base font-black ${t.avail}`}>৳{summary.available.toLocaleString()}</span>
                </div>

                <div>
                  <label className={t.label}>Amount (৳)</label>
                  <input
                    type="number"
                    required
                    min={MIN_PAYOUT}
                    max={summary.available}
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                    className={t.input}
                  />
                </div>

                <div>
                  <label className={t.label}>Payout account type</label>
                  <div className="grid grid-cols-2 gap-3">
                    {([
                      ['mfs', 'Mobile wallet (MFS)', Smartphone],
                      ['bank', 'Bank transfer', Landmark],
                    ] as const).map(([id, label, Icon]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setChannel(id)}
                        className={`py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                          channel === id ? t.chipOn : t.chipOff
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {channel === 'mfs' ? (
                  <>
                    <div>
                      <label className={t.label}>Wallet provider</label>
                      <div className="grid grid-cols-4 gap-2">
                        {(Object.keys(MFS_LABEL) as MfsProvider[]).map(m => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setMfsProvider(m)}
                            className={`py-2 rounded-xl border text-[11px] font-bold cursor-pointer ${
                              mfsProvider === m ? t.chipOn : t.chipOff
                            }`}
                          >
                            {MFS_LABEL[m]}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={t.label}>Wallet type</label>
                        <select
                          value={walletKind}
                          onChange={e => setWalletKind(e.target.value as WalletKind)}
                          className={t.input}
                        >
                          <option value="personal">Personal</option>
                          <option value="agent">Agent</option>
                          <option value="merchant">Merchant</option>
                        </select>
                      </div>
                      <div>
                        <label className={t.label}>Wallet number</label>
                        <input
                          type="tel"
                          inputMode="numeric"
                          required
                          placeholder="01XXXXXXXXX"
                          value={walletNumber}
                          onChange={e => setWalletNumber(digits(e.target.value, 11))}
                          className={`${t.input} font-mono`}
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={t.label}>Bank name</label>
                        <input required value={bankName} onChange={e => setBankName(e.target.value)} placeholder="e.g. Dutch-Bangla Bank" className={t.input} />
                      </div>
                      <div>
                        <label className={t.label}>Branch name</label>
                        <input required value={branchName} onChange={e => setBranchName(e.target.value)} placeholder="e.g. Narsingdi" className={t.input} />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={t.label}>Account number</label>
                        <input
                          required
                          value={accountNumber}
                          onChange={e => setAccountNumber(e.target.value.replace(/[^0-9A-Za-z-]/g, '').slice(0, 30))}
                          className={`${t.input} font-mono`}
                        />
                      </div>
                      <div>
                        <label className={t.label}>Routing no. (optional)</label>
                        <input
                          inputMode="numeric"
                          value={routingNumber}
                          onChange={e => setRoutingNumber(digits(e.target.value, 9))}
                          placeholder="9 digits"
                          className={`${t.input} font-mono`}
                        />
                      </div>
                    </div>
                  </>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={t.label}>Account holder name</label>
                    <input required value={holder} onChange={e => setHolder(e.target.value)} className={t.input} />
                  </div>
                  <div>
                    <label className={t.label}>Contact mobile</label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      required
                      placeholder="01XXXXXXXXX"
                      value={contact}
                      onChange={e => setContact(digits(e.target.value, 11))}
                      className={`${t.input} font-mono`}
                    />
                  </div>
                </div>

                <div>
                  <label className={t.label}>Note for admin (optional)</label>
                  <input value={note} maxLength={300} onChange={e => setNote(e.target.value)} className={t.input} />
                </div>

                {error && <p className="text-xs text-red-500">{error}</p>}

                <div className="pt-1 flex items-center justify-end gap-3">
                  <button type="button" onClick={() => setOpen(false)} className={`${t.cancel} px-4 py-2 rounded-xl text-xs font-bold cursor-pointer`}>
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-4 py-2 rounded-xl bg-[#FF3B14] hover:bg-[#e63412] disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                  >
                    {busy ? 'Sending…' : 'Send Payout Request'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
