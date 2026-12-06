import React from 'react';
import { Link } from 'react-router-dom';
import { PartnerLayout } from '../../components/partner/PartnerLayout';
import { usePartner } from '../../context/PartnerContext';
import { Button } from '../../components/common/Button';
import {
  Bell,
  ShoppingBag,
  AlertTriangle,
  UtensilsCrossed,
  Sparkles,
  CheckCircle2,
  Check,
} from 'lucide-react';
import { PartnerNotification } from '../../types';

export const PartnerNotificationsPage: React.FC = () => {
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    unreadNotificationCount,
  } = usePartner();

  const getIcon = (type: PartnerNotification['type']) => {
    switch (type) {
      case 'order':
        return <ShoppingBag className="w-5 h-5 text-[#FF3B14]" />;
      case 'cancellation':
        return <AlertTriangle className="w-5 h-5 text-rose-500" />;
      case 'menu':
        return <UtensilsCrossed className="w-5 h-5 text-purple-500" />;
      case 'announcement':
        return <Sparkles className="w-5 h-5 text-amber-500" />;
      default:
        return <Bell className="w-5 h-5 text-blue-500" />;
    }
  };

  return (
    <PartnerLayout>
      <div className="space-y-6 max-w-3xl mx-auto animate-fadeIn">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-neutral-900">
              Merchant Notifications
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 mt-1">
              Real-time alerts, operational tickets, and Foodio updates.
            </p>
          </div>

          {unreadNotificationCount > 0 && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="text-xs font-bold text-[#FF3B14] hover:underline flex items-center gap-1 self-start sm:self-auto cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Mark all as read</span>
            </button>
          )}
        </div>

        {/* Notifications List */}
        <div className="bg-white rounded-3xl border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] divide-y divide-neutral-100 overflow-hidden">
          {notifications.map(notif => (
            <div
              key={notif.id}
              onClick={() => markNotificationRead(notif.id)}
              className={`p-5 flex items-start justify-between gap-4 transition-colors cursor-pointer ${
                !notif.read ? 'bg-orange-50/30 hover:bg-orange-50/50' : 'hover:bg-neutral-50'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-2xl bg-neutral-100 flex items-center justify-center shrink-0 mt-0.5">
                  {getIcon(notif.type)}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-neutral-900 leading-snug">
                      {notif.title}
                    </h4>
                    {!notif.read && (
                      <span className="w-2 h-2 rounded-full bg-[#FF3B14] shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    {notif.message}
                  </p>
                  <div className="text-[11px] font-semibold text-neutral-400">
                    {notif.time}
                  </div>
                </div>
              </div>

              {notif.link && (
                <Link
                  to={notif.link}
                  className="shrink-0 px-3 py-1 rounded-lg text-xs font-bold text-[#FF3B14] hover:bg-orange-50"
                >
                  View →
                </Link>
              )}
            </div>
          ))}

          {notifications.length === 0 && (
            <div className="p-8 text-center text-neutral-500 text-xs">
              You're all caught up. No notifications at this time.
            </div>
          )}
        </div>
      </div>
    </PartnerLayout>
  );
};
