import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { useRepeatingAlert } from '../../services/alertSound';
import { ADMIN_ALERT_AFTER_MIN } from '../../services/dispatch';
import { SoundGate } from '../common/SoundGate';

/**
 * Red alert at the top of every admin page when an order the restaurant accepted has waited for a rider longer than
 * ADMIN_ALERT_AFTER_MIN minutes (the call to riders has already been widened to the whole city by then), so staff can
 * phone riders / the restaurant / the customer. Beeps every 30 s while at least one such order exists.
 */
export const StuckOrdersAlert: React.FC = () => {
  const { stuckOrders } = useAdmin();
  useRepeatingAlert(stuckOrders.length > 0, 'order', 'admin', 30000);

  if (stuckOrders.length === 0) return null;
  return (
    <>
      <SoundGate />
      <div className="rounded-2xl border border-red-500/50 bg-red-500/10 p-4 text-red-200 space-y-2" role="alert">
        <div className="flex items-center gap-2 text-sm font-black text-red-300">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            {stuckOrders.length} order{stuckOrders.length > 1 ? 's' : ''} waiting for a rider for {ADMIN_ALERT_AFTER_MIN}+ minutes
          </span>
        </div>
        <ul className="space-y-1 text-xs">
          {stuckOrders.slice(0, 5).map(o => (
            <li key={o.orderId} className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <Link to={`/admin/orders/${o.orderId}`} className="font-mono font-bold underline text-red-100">
                #{o.orderId}
              </Link>
              <span>
                {o.restaurantName}
                {o.area ? ` → ${o.area}` : ''} · ৳{o.total} ·{' '}
                <strong className={o.waitingMinutes >= 10 ? 'text-red-300' : ''}>{o.waitingMinutes} min</strong>
              </span>
            </li>
          ))}
          {stuckOrders.length > 5 && <li>+ {stuckOrders.length - 5} more</li>}
        </ul>
      </div>
    </>
  );
};
