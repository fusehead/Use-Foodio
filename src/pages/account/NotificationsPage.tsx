import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AccountLayout } from '../../components/account/AccountLayout';
import { useAuth } from '../../context/AuthContext';
import { IS_APP } from '../../appMode';
import { Bell, BellRing, Bike, CheckCheck, ChevronRight, ShoppingBag, Tag } from 'lucide-react';
import type { AppNotification } from '../../types';

const TYPE_STYLE: Record<AppNotification['type'], { bg: string; fg: string; ring: string; Icon: React.ElementType }> = {
  order: { bg: 'bg-orange-50', fg: 'text-[#FF3B14]', ring: 'ring-orange-100', Icon: ShoppingBag },
  promo: { bg: 'bg-fuchsia-50', fg: 'text-fuchsia-600', ring: 'ring-fuchsia-100', Icon: Tag },
  system: { bg: 'bg-sky-50', fg: 'text-sky-600', ring: 'ring-sky-100', Icon: Bell },
};

const NotificationRow: React.FC<{ n: AppNotification; index: number; onOpen: (n: AppNotification) => void }> = ({ n, index, onOpen }) => {
  const st = TYPE_STYLE[n.type] || TYPE_STYLE.system;
  const live = n.type === 'order' && /on the way|picked up|arrived/i.test(n.title);
  const Icon = live ? Bike : st.Icon;
  return (
    <button
      type="button"
      onClick={() => onOpen(n)}
      className={`fd-rise group w-full text-left relative flex gap-3.5 rounded-3xl p-4 border transition-all active:scale-[0.985] ${
        n.read
          ? 'bg-white border-neutral-100 shadow-[0_2px_10px_rgba(17,20,24,.04)]'
          : 'bg-white border-orange-100 shadow-[0_8px_24px_rgba(255,59,20,.10)]'
      }`}
      style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }}
    >
      {!n.read && <span className="absolute left-0 top-5 bottom-5 w-1 rounded-r-full bg-[#FF3B14]" aria-hidden="true" />}
      <div className={`w-11 h-11 rounded-2xl ${st.bg} ${st.fg} flex items-center justify-center shrink-0 ${n.read ? '' : `ring-4 ${st.ring}`}`}>
        <Icon className={`w-5 h-5 ${live && !n.read ? 'fd-bob' : ''}`} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <h3 className={`text-[13px] leading-snug ${n.read ? 'font-bold text-neutral-700' : 'font-extrabold text-neutral-900'}`}>{n.title}</h3>
          <span className="text-[10px] font-semibold text-neutral-400 shrink-0 mt-0.5">{n.time}</span>
        </div>
        <p className={`mt-1 text-xs leading-relaxed ${n.read ? 'text-neutral-500' : 'text-neutral-600'}`}>{n.message}</p>
        {n.link && (
          <span className="mt-2 inline-flex items-center gap-0.5 text-[11px] font-extrabold text-[#FF3B14]">
            {n.type === 'order' ? 'Track order' : 'View'}
            <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        )}
      </div>
    </button>
  );
};

export const NotificationsPage: React.FC = () => {
  const { notifications, unreadNotificationCount, markAllNotificationsRead, markNotificationRead } = useAuth();
  const navigate = useNavigate();

  const fresh = notifications.filter(n => !n.read);
  const earlier = notifications.filter(n => n.read);

  const open = (n: AppNotification) => {
    markNotificationRead(n.id);
    if (n.link) navigate(n.link);
  };

  return (
    <AccountLayout>
      <div className="space-y-5">
        <div className="fd-rise flex items-end justify-between gap-3">
          <div>
            {!IS_APP && <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111418] tracking-tight">Notifications</h1>}
            <p className="text-xs text-neutral-500 mt-0.5">
              {unreadNotificationCount > 0 ? `${unreadNotificationCount} new ${unreadNotificationCount === 1 ? 'update' : 'updates'}` : 'You are all caught up'}
            </p>
          </div>
          {unreadNotificationCount > 0 && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#FF3B14] bg-orange-50 hover:bg-orange-100 rounded-full px-3 py-1.5 transition-colors active:scale-95"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Mark all read
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="fd-rise bg-white rounded-3xl border border-neutral-100 shadow-[0_6px_20px_rgba(17,20,24,.05)] px-6 py-14 text-center">
            <div className="relative mx-auto w-20 h-20 flex items-center justify-center">
              <span className="fd-ring absolute inset-2 rounded-full bg-orange-200/60" aria-hidden="true" />
              <div className="relative w-16 h-16 rounded-full bg-orange-50 text-[#FF3B14] flex items-center justify-center">
                <BellRing className="w-8 h-8 fd-bell" />
              </div>
            </div>
            <h2 className="mt-5 text-base font-extrabold text-neutral-900">No notifications yet</h2>
            <p className="mt-1 text-xs text-neutral-500 max-w-[240px] mx-auto">
              Order updates, rider arrival and offers will show up here.
            </p>
            <button
              type="button"
              onClick={() => navigate('/restaurants')}
              className="mt-5 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#FF3B14] text-white text-xs font-extrabold shadow-[0_8px_20px_rgba(255,59,20,.3)] active:scale-95 transition-transform"
            >
              Order something tasty
            </button>
          </div>
        ) : (
          <>
            {fresh.length > 0 && (
              <section className="space-y-2.5">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-400 px-1">New</div>
                {fresh.map((n, i) => <NotificationRow key={n.id} n={n} index={i} onOpen={open} />)}
              </section>
            )}
            {earlier.length > 0 && (
              <section className="space-y-2.5">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-400 px-1">Earlier</div>
                {earlier.map((n, i) => <NotificationRow key={n.id} n={n} index={i + fresh.length} onOpen={open} />)}
              </section>
            )}
          </>
        )}
      </div>
    </AccountLayout>
  );
};
