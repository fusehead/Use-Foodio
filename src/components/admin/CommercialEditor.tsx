import React, { useEffect, useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAdmin } from '../../context/AdminContext';
import { isValidRate, saveCommissionRate, subscribeCommissionRate } from '../../services/commissionRates';
import { getStoredRestaurants, updateRestaurant as updateStoredRestaurant } from '../../services/restaurantStorage';
import { useMerchantAccount } from './useMerchantAccount';

const METHODS = ['bKash Merchant', 'bKash', 'Nagad', 'Rocket', 'Bank Transfer'];

/** Commission % and where the restaurant is paid. */
export const CommercialEditor: React.FC<{ restaurantId: string }> = ({ restaurantId }) => {
  const { getRestaurantById, updateRestaurant } = useAdmin();
  const restaurant = getRestaurantById(restaurantId);
  const account = useMerchantAccount(restaurantId) as any;
  const [saved, setSaved] = useState<number | null>(null);
  // null = not edited yet, so the saved value is shown
  const [rate, setRate] = useState<string | null>(null);
  const [method, setMethod] = useState<string | null>(null);
  const [number, setNumber] = useState<string | null>(null);
  // Bank transfer details (null = not edited yet)
  const [bank, setBank] = useState<{ payoutBankName?: string; payoutBranch?: string; payoutHolder?: string }>({});
  const [min, setMin] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    setSaved(null);
    setRate(null);
    setMethod(null);
    setNumber(null);
    setBank({});
    setMin(null);
    setMsg('');
    return subscribeCommissionRate(restaurantId, setSaved);
  }, [restaurantId]);

  const rateValue = rate ?? String(saved ?? restaurant?.commissionRate ?? '');
  const methodValue = method ?? account?.payoutMethod ?? restaurant?.payoutMethod ?? METHODS[0];
  const numberValue = number ?? account?.payoutAccount ?? restaurant?.payoutAccount ?? '';

  const isBank = methodValue === 'Bank Transfer';
  const bankValue = (k: 'payoutBankName' | 'payoutBranch' | 'payoutHolder'): string => bank[k] ?? account?.[k] ?? '';

  const minValue = min ?? String(getStoredRestaurants().find(r => r.id === restaurantId)?.minimumOrder ?? 0);
  // Saved on its own button, so it does not depend on the bank details being filled in.
  const saveMin = () => {
    const amount = Number(minValue);
    if (minValue.trim() === '' || !(amount >= 0)) return setMsg('Minimum order must be 0 or more.');
    updateStoredRestaurant(restaurantId, { minimumOrder: amount });
    setMin(String(amount));
    setMsg('Minimum order saved.');
  };

  const save = async () => {
    const pct = Number(rateValue);
    if (rateValue.trim() === '' || !isValidRate(pct)) return setMsg('Commission must be a number from 0 to 99.');
    if (!numberValue.trim()) return setMsg('Please enter the account number.');
    const bankName = bankValue('payoutBankName').trim();
    const branch = bankValue('payoutBranch').trim();
    if (isBank && (!bankName || !branch)) return setMsg('Please enter the bank name and branch name.');
    setBusy(true);
    setMsg('');
    try {
      await saveCommissionRate(restaurantId, pct);
      if (account) await updateDoc(doc(db, 'merchants', account.uid), { payoutMethod: methodValue, payoutAccount: numberValue.trim(), payoutBankName: bankName, payoutBranch: branch, payoutHolder: bankValue('payoutHolder').trim() });
      updateRestaurant(restaurantId, { commissionRate: pct, payoutMethod: methodValue, payoutAccount: isBank && account ? [numberValue.trim(), bankName, branch].join(' · ') : numberValue.trim() });
      setRate(null);
      setMsg(account ? 'Saved.' : 'Commission saved. Settlement details need a portal login first.');
    } catch (e: any) {
      setMsg(e?.message || 'Could not save.');
    } finally {
      setBusy(false);
    }
  };

  const box = 'w-full px-3 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-white text-xs focus:outline-none focus:border-[#FF3B14]';
  const label = 'block text-neutral-500 mb-1';

  return (
    <div className="space-y-2">
      <label className={label}>
        Minimum order (৳)
        <span className="flex gap-2">
          <input className={box} type="number" min={0} value={minValue} onChange={e => setMin(e.target.value)} />
          <button type="button" onClick={saveMin} className="px-4 rounded-xl bg-neutral-800 text-white font-bold">Set</button>
        </span>
      </label>
      <label className={label}>
        Platform commission (%)
        <input className={box} type="number" min={0} max={99} step="0.5" value={rateValue} onChange={e => setRate(e.target.value)} />
      </label>
      <label className={label}>
        Settlement method
        <select className={box} value={methodValue} onChange={e => setMethod(e.target.value)}>
          {(METHODS.includes(methodValue) ? METHODS : [methodValue, ...METHODS]).map(m => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </label>
      {isBank &&
        ([['payoutBankName', 'Bank name'], ['payoutBranch', 'Branch name'], ['payoutHolder', 'Account holder name (optional)']] as const).map(([key, title]) => (
          <label key={key} className={label}>
            {title}
            <input className={box} value={bankValue(key)} onChange={e => setBank(b => ({ ...b, [key]: e.target.value }))} />
          </label>
        ))}
      <label className={label}>
        Account number
        <input className={box} value={numberValue} onChange={e => setNumber(e.target.value)} />
      </label>
      <button type="button" disabled={busy || account === undefined} onClick={save} className="px-4 py-2 rounded-xl bg-[#FF3B14] text-white font-bold disabled:opacity-50">
        {busy ? 'Saving…' : 'Save'}
      </button>
      {msg && <p className="text-neutral-300">{msg}</p>}
    </div>
  );
};
