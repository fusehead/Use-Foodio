import React, { useState } from 'react';
import { useRider } from '../../context/RiderContext';
import { RiderLayout } from '../../components/rider/RiderLayout';
import { Button } from '../../components/common/Button';
import {
  Bell,
  CheckCircle2,
  DollarSign,
  Bike,
  AlertCircle,
  Clock,
  Check,
  Flame,
} from 'lucide-react';

/** "Just now", "5 min ago", "2 h ago", "3 d ago": computed from when the notification was created. */
function timeAgo(at: number | undefined, fallback: string): string {
  if (!at) return fallback;
  const min = Math.floor((Date.now() - at) / 60000);
  if (min < 1) return 'Just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.floor(h / 24)} d ago`;
}

export const RiderNotificationsPage: React.FC = () => {
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    unreadNotificationCount,
  } = useRider();

  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const filtered = notifications.filter(n => (filter === 'unread' ? !n.read : true));

  const getIcon = (type: string) => {
    switch (type) {
      case 'request':
        return <Bike className="w-4 h-4 text-orange-600" />;
      case 'earnings':
        return <DollarSign className="w-4 h-4 text-emerald-600" />;
      case 'delivery':
        return <CheckCircle2 className="w-4 h-4 text-blue-600" />;
      default:
        return <AlertCircle className="w-4 h-4 text-neutral-500" />;
    }
  };

  return (
    <RiderLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-neutral-900">Rider Notifications</h1>
              {unreadNotificationCount > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-orange-500/20 text-orange-600 text-xs font-bold border border-orange-500/30">
                  {unreadNotificationCount} Unread
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-neutral-500 mt-1">
              Dispatch alerts, delivery assignment updates, and weekly wallet deposits.
            </p>
          </div>

          {unreadNotificationCount > 0 && (
            <Button
              variant="dark"
              size="sm"
              onClick={markAllNotificationsRead}
              className="cursor-pointer"
            >
              <Check className="w-3.5 h-3.5 mr-1 text-emerald-600" />
              <span>Mark All as Read</span>
            </Button>
          )}
        </div>

        {/* Filter bar */}
        <div className="flex items-center gap-2 border-b border-neutral-200 pb-3">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              filter === 'all'
                ? 'bg-[#111418] text-white'
                : 'text-neutral-500 hover:text-neutral-900'
            }`}
          >
            All Alerts ({notifications.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('unread')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              filter === 'unread'
                ? 'bg-orange-500/20 text-orange-600 border border-orange-500/30'
                : 'text-neutral-500 hover:text-neutral-900'
            }`}
          >
            Unread Only ({unreadNotificationCount})
          </button>
        </div>

        {/* Notifications List */}
        {filtered.length === 0 ? (
          <div className="bg-white border border-neutral-200 rounded-3xl p-10 text-center space-y-3">
            <Bell className="w-8 h-8 text-neutral-500 mx-auto" />
            <h3 className="text-sm font-bold text-neutral-900">No notifications</h3>
            <p className="text-xs text-neutral-500">You are all caught up with your dispatch notices.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(item => (
              <div
                key={item.id}
                onClick={() => markNotificationRead(item.id)}
                className={`p-4 sm:p-5 rounded-3xl border transition-all cursor-pointer flex items-start gap-4 ${
                  !item.read
                    ? 'bg-white border-orange-500/40 shadow-sm'
                    : 'bg-neutral-50 border-neutral-200/80 hover:border-neutral-300 opacity-80'
                }`}
              >
                <div className="w-10 h-10 rounded-2xl bg-white border border-neutral-200/80 flex items-center justify-center shrink-0">
                  {getIcon(item.type)}
                </div>

                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-neutral-900">{item.title}</h4>
                    <span className="text-[11px] text-neutral-500 whitespace-nowrap">
                      {timeAgo(item.at, item.time)}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-600 leading-relaxed">{item.message}</p>
                </div>

                {!item.read && (
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FF3B14] shrink-0 mt-2" />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </RiderLayout>
  );
};
