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
        return <Bike className="w-4 h-4 text-orange-400" />;
      case 'earnings':
        return <DollarSign className="w-4 h-4 text-emerald-400" />;
      case 'delivery':
        return <CheckCircle2 className="w-4 h-4 text-blue-400" />;
      default:
        return <AlertCircle className="w-4 h-4 text-neutral-400" />;
    }
  };

  return (
    <RiderLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-white">Rider Notifications</h1>
              {unreadNotificationCount > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-orange-500/20 text-orange-400 text-xs font-bold border border-orange-500/30">
                  {unreadNotificationCount} Unread
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Dispatch alerts, delivery assignment updates, and weekly wallet deposits.
            </p>
          </div>

          {unreadNotificationCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={markAllNotificationsRead}
              className="bg-neutral-800 text-white border-neutral-700 hover:bg-neutral-750 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5 mr-1 text-emerald-400" />
              <span>Mark All as Read</span>
            </Button>
          )}
        </div>

        {/* Filter bar */}
        <div className="flex items-center gap-2 border-b border-neutral-800 pb-3">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              filter === 'all'
                ? 'bg-neutral-800 text-white'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            All Alerts ({notifications.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('unread')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              filter === 'unread'
                ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Unread Only ({unreadNotificationCount})
          </button>
        </div>

        {/* Notifications List */}
        {filtered.length === 0 ? (
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-10 text-center space-y-3">
            <Bell className="w-8 h-8 text-neutral-500 mx-auto" />
            <h3 className="text-sm font-bold text-white">No notifications</h3>
            <p className="text-xs text-neutral-400">You are all caught up with your dispatch notices.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(item => (
              <div
                key={item.id}
                onClick={() => markNotificationRead(item.id)}
                className={`p-4 sm:p-5 rounded-3xl border transition-all cursor-pointer flex items-start gap-4 ${
                  !item.read
                    ? 'bg-neutral-900 border-orange-500/40 shadow-sm'
                    : 'bg-neutral-950 border-neutral-800 hover:border-neutral-700 opacity-80'
                }`}
              >
                <div className="w-10 h-10 rounded-2xl bg-neutral-900 border border-neutral-800 flex items-center justify-center shrink-0">
                  {getIcon(item.type)}
                </div>

                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-white">{item.title}</h4>
                    <span className="text-[11px] text-neutral-500 whitespace-nowrap">
                      {item.time}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-300 leading-relaxed">{item.message}</p>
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
