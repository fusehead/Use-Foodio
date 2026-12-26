import React, { useEffect, useState } from 'react';
import {
  provisionMerchant,
  setPortalPassword,
  portalErrorMessage,
} from '../../services/portalAuth';
import { queueRestaurantWelcomeEmail, isValidEmail } from '../../services/mailQueue';
import { randomPassword } from '../../services/randomPassword';
import { useMerchantAccount } from './useMerchantAccount';

/** Old records carry a made-up address; never show or e-mail it. */
const realEmail = (v?: string) => (v && !/@(foodio\.partner|partner\.foodio\.bd)$/i.test(v) ? v : '');

/** Owner name + e-mail of a restaurant's login: view, edit, and send the login again. */
export const MerchantContactEditor: React.FC<{ restaurantId: string }> = ({ restaurantId }) => {
  const account = useMerchantAccount(restaurantId);
  const [owner, setOwner] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  // Fill the boxes from the saved record; typing is kept until the saved value itself changes.
  useEffect(() => {
    setOwner(account?.ownerName === 'Merchant Partner' ? '' : account?.ownerName || '');
    setEmail(realEmail(account?.email));
  }, [restaurantId, account?.ownerName, account?.email]);

  useEffect(() => setMsg(''), [restaurantId]);

  const run = async (send: boolean) => {
    if (!account || busy) return;
    const mail = email.trim();
    if (mail && !isValidEmail(mail)) return setMsg('Please enter a valid e-mail address.');
    if (send && !window.confirm('This makes a NEW one-time password (the old one stops working) and sends it by SMS and e-mail. Continue?')) return;
    setBusy(true);
    setMsg('');
    try {
      const { profile } = await provisionMerchant({ ...account, ownerName: owner.trim() || 'Merchant Partner', email: mail, password: '' });
      if (!send) return setMsg('Saved.');
      const password = randomPassword(10);
      const next = await setPortalPassword('partner', profile, password);
      try {
        await queueRestaurantWelcomeEmail({
          to: mail,
          name: owner.trim() || 'Partner',
          restaurantName: next.restaurantName,
          restaurantId,
          phone: next.phone,
          password,
        });
        setMsg(`Login queued for SMS${mail ? ' and e-mail' : ''}. One-time password: ${password}`);
      } catch {
        setMsg(`Password changed but the message could NOT be queued. Give it to the restaurant yourself: ${password}`);
      }
    } catch (e) {
      setMsg(portalErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const box = 'w-full px-3 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-white text-xs focus:outline-none focus:border-[#FF3B14]';

  if (account === undefined) return <p className="text-neutral-500">Loading owner details…</p>;
  if (account === null) return <p className="text-neutral-500">No portal login yet. Create it from Restaurants → Credentials.</p>;

  return (
    <div className="space-y-2">
      <input className={box} value={owner} onChange={e => setOwner(e.target.value)} placeholder="Owner name" />
      <input className={box} type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Owner e-mail" />
      <div className="flex gap-2">
        <button type="button" disabled={busy} onClick={() => run(false)} className="px-4 py-2 rounded-xl bg-neutral-800 text-white font-bold disabled:opacity-50">
          Save
        </button>
        <button type="button" disabled={busy} onClick={() => run(true)} className="px-4 py-2 rounded-xl bg-[#FF3B14] text-white font-bold disabled:opacity-50">
          {busy ? 'Please wait…' : 'Save & send login'}
        </button>
      </div>
      {msg && <p className="text-neutral-300 break-words">{msg}</p>}
    </div>
  );
};
