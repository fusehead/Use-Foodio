import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { markPriceCheckReviewed, PriceMismatch, subscribePriceMismatches } from '../../services/priceCheck';

/**
 * Amber alert at the top of every admin page: the order guard (push-worker/order-guard.js) found that an order's prices,
 * delivery fee or discount do not match the restaurant's menu / the promo code. Staff should look at it (a price may just
 * have been changed a minute ago; otherwise the customer tampered with the order) and then press "Reviewed".
 */
export const PriceMismatchAlert: React.FC = () => {
  const [list, setList] = useState<PriceMismatch[]>([]);

  useEffect(() => subscribePriceMismatches(setList), []);

  if (list.length === 0) return null;
  return (
    <div className="rounded-2xl border border-amber-500/50 bg-amber-500/10 p-4 text-amber-100 space-y-2" role="alert">
      <div className="flex items-center gap-2 text-sm font-black text-amber-300">
        <ShieldAlert className="w-4 h-4 shrink-0" />
        <span>
          {list.length} order{list.length > 1 ? 's' : ''} failed the price check: prices do not match the menu
        </span>
      </div>
      <ul className="space-y-2 text-xs">
        {list.slice(0, 5).map(o => (
          <li key={o.orderId} className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <Link to={`/admin/orders/${o.orderId}`} className="font-mono font-bold underline text-amber-50">
                #{o.orderId}
              </Link>
              <span>
                {o.restaurantName}
                {o.area ? ` → ${o.area}` : ''} · ৳{o.total}
              </span>
              <button
                type="button"
                onClick={() => markPriceCheckReviewed(o.orderId).catch(() => {})}
                className="ml-auto px-2 py-0.5 rounded-lg border border-amber-400/60 text-[11px] font-bold hover:bg-amber-400/20"
              >
                Reviewed
              </button>
            </div>
            {o.note && <div className="text-amber-200/80">{o.note}</div>}
          </li>
        ))}
        {list.length > 5 && <li>+ {list.length - 5} more</li>}
      </ul>
    </div>
  );
};
