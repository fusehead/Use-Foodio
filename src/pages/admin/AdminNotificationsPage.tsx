import React, { useEffect, useState } from 'react';
import { useAdmin } from '../../context/AdminContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import {
  Bell,
  Send,
  Calendar,
  Users,
  Store,
  Bike,
  AlertTriangle,
  Sparkles,
  Search,
  CheckCircle2,
  Clock,
  Plus,
  X,
  Volume2,
} from 'lucide-react';
import { AdminPlatformNotification } from '../../types/admin';
import { countDevices } from '../../services/pushBroadcast';

// Pages a notification can open when tapped (in-app paths only)
const LINK_OPTIONS: Record<'customer' | 'restaurant' | 'rider', { value: string; label: string }[]> = {
  customer: [
    { value: '', label: 'Just open the app' },
    { value: '/offers', label: 'Offers' },
    { value: '/restaurants', label: 'Restaurants list' },
    { value: '/account/orders', label: 'My orders' },
  ],
  restaurant: [
    { value: '', label: 'Just open the app' },
    { value: '/partner/orders', label: 'Orders' },
    { value: '/partner/menu', label: 'Menu' },
    { value: '/partner/earnings', label: 'Earnings' },
    { value: '/partner/notifications', label: 'Notifications' },
  ],
  rider: [
    { value: '', label: 'Just open the app' },
    { value: '/rider/deliveries', label: 'Deliveries' },
    { value: '/rider/earnings', label: 'Earnings' },
    { value: '/rider/notifications', label: 'Notifications' },
  ],
};
const appOf = (t: string): 'customer' | 'restaurant' | 'rider' =>
  t.includes('Customer') ? 'customer' : t.includes('Restaurant') ? 'restaurant' : 'rider';

// default schedule = tomorrow 12:00 (local time), in the format <input type="datetime-local"> needs
const defaultSchedule = () => {
  const d = new Date(Date.now() + 24 * 3600 * 1000);
  d.setHours(12, 0, 0, 0);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

export const AdminNotificationsPage: React.FC = () => {
  const { notifications, sendPlatformNotification, restaurants, riders, customers } = useAdmin();

  const [search, setSearch] = useState('');
  const [recipientFilter, setRecipientFilter] = useState('ALL');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [devices, setDevices] = useState<{ customer: number | null; restaurant: number | null; rider: number | null }>({ customer: null, restaurant: null, rider: null });

  useEffect(() => {
    (['customer', 'restaurant', 'rider'] as const).forEach(a =>
      countDevices(a).then(n => setDevices(prev => ({ ...prev, [a]: n }))).catch(() => {})
    );
  }, []);

  // Form state
  const [form, setForm] = useState({
    title: '',
    message: '',
    recipientType: 'All Customers' as AdminPlatformNotification['recipientType'],
    recipientId: '',
    recipientName: '',
    link: '',
    type: 'announcement' as AdminPlatformNotification['type'],
    scheduleType: 'IMMEDIATE' as 'IMMEDIATE' | 'SCHEDULED',
    scheduledFor: defaultSchedule(),
  });

  const filtered = notifications.filter(n => {
    const matchesSearch =
      n.title.toLowerCase().includes(search.toLowerCase()) ||
      n.message.toLowerCase().includes(search.toLowerCase());
    const matchesRecipient = recipientFilter === 'ALL' || n.recipientType === recipientFilter;

    return matchesSearch && matchesRecipient;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.message.trim()) return;
    if (form.recipientType.startsWith('Specific') && !form.recipientId) return;

    sendPlatformNotification({
      title: form.title.trim(),
      message: form.message.trim(),
      recipientType: form.recipientType,
      recipientId: form.recipientId || undefined,
      recipientName: form.recipientName || undefined,
      link: form.link || undefined,
      type: form.type,
      scheduledFor: form.scheduleType === 'IMMEDIATE' ? 'Immediate' : form.scheduledFor,
    });

    setIsCreateOpen(false);
    setForm({
      title: '',
      message: '',
      recipientType: 'All Customers',
      recipientId: '',
      recipientName: '',
      link: '',
      type: 'announcement',
      scheduleType: 'IMMEDIATE',
      scheduledFor: defaultSchedule(),
    });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-black text-white">Broadcast & Push Notifications</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-pink-500/20 text-pink-400 border border-pink-500/30">
                Multi-Channel Dispatch
              </span>
            </div>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Send instant operational alerts, promotional push notices, and system broadcast messages across Foodio apps.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white text-xs font-bold transition-all shadow-md shadow-[#FF3B14]/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Send Notification
          </button>
        </div>

        {/* Quick Audience Breakdown */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">All Customers</span>
              <Users className="w-4 h-4 text-sky-400" />
            </div>
            <p className="text-2xl font-black text-white">{devices.customer === null ? '—' : devices.customer}</p>
            <span className="text-[10px] text-neutral-400">Customer phones that can get push</span>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Active Merchants</span>
              <Store className="w-4 h-4 text-[#FF3B14]" />
            </div>
            <p className="text-2xl font-black text-white">{restaurants.length}</p>
            <span className="text-[10px] text-neutral-400">{devices.restaurant === null ? '—' : devices.restaurant} phones can get push</span>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Riders Fleet</span>
              <Bike className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-2xl font-black text-white">{riders.length}</p>
            <span className="text-[10px] text-neutral-400">{devices.rider === null ? '—' : devices.rider} phones can get push</span>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Broadcast Sent</span>
              <Send className="w-4 h-4 text-amber-400" />
            </div>
            <p className="text-2xl font-black text-white">{notifications.length}</p>
            <span className="text-[10px] text-neutral-400">History records logged</span>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search notification titles or message text..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
            />
          </div>

          <div>
            <select
              value={recipientFilter}
              onChange={e => setRecipientFilter(e.target.value)}
              className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
            >
              <option value="ALL">All Target Audiences</option>
              <option value="All Customers">All Customers</option>
              <option value="Restaurants">All Restaurants</option>
              <option value="Riders">All Riders</option>
              <option value="Specific Restaurant">Specific Restaurant</option>
              <option value="Specific Rider">Specific Rider</option>
              <option value="Specific Customer">Specific Customer</option>
            </select>
          </div>
        </div>

        {/* Notifications Table */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-neutral-950/80 border-b border-neutral-800 text-neutral-400 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3.5 px-4">Title & Content</th>
                  <th className="py-3.5 px-4">Target Audience</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Dispatched Time</th>
                  <th className="py-3.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-neutral-500">
                      No broadcast notifications found.
                    </td>
                  </tr>
                ) : (
                  filtered.map(notif => (
                    <tr key={notif.id} className="hover:bg-neutral-800/30 transition-colors">
                      <td className="py-3.5 px-4 max-w-md">
                        <p className="font-bold text-white text-xs">{notif.title}</p>
                        <p className="text-[11px] text-neutral-400 mt-0.5 line-clamp-2">
                          {notif.message}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-white block">{notif.recipientType}</span>
                        {notif.recipientName && (
                          <span className="text-[10px] text-orange-400 font-mono">
                            {notif.recipientName}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            notif.type === 'alert'
                              ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                              : notif.type === 'promotional'
                              ? 'bg-purple-500/15 text-purple-400 border border-purple-500/30'
                              : notif.type === 'maintenance'
                              ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                              : 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                          }`}
                        >
                          {notif.type}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-neutral-400 text-[11px]">
                        {notif.sentAt || notif.scheduledFor || 'Immediate'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            notif.status === 'Sent'
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                          }`}
                        >
                          {notif.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Create Broadcast Modal */}
        {isCreateOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-800">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#FF3B14]" />
                  <h3 className="text-sm font-bold text-white">Create Platform Push / Broadcast</h3>
                </div>
                <button type="button" onClick={() => setIsCreateOpen(false)} className="text-neutral-500 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                    Notification Title
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Flash Offer Today: 25% Off Across Bangladesh!"
                    value={form.title}
                    onChange={e => setForm(prev => ({ ...prev, title: e.target.value }))}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                    Message Body
                  </label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Type the message that will pop up on customer or partner devices..."
                    value={form.message}
                    onChange={e => setForm(prev => ({ ...prev, message: e.target.value }))}
                    className="w-full p-3 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                      Recipient Audience
                    </label>
                    <select
                      value={form.recipientType}
                      onChange={e => setForm(prev => ({ ...prev, recipientType: e.target.value as any, recipientId: '', recipientName: '', link: '' }))}
                      className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                    >
                      <option value="All Customers">All Registered Customers</option>
                      <option value="Restaurants">All Restaurant Partners</option>
                      <option value="Riders">All Rider Fleet</option>
                      <option value="Specific Restaurant">Specific Restaurant</option>
                      <option value="Specific Rider">Specific Rider</option>
                      <option value="Specific Customer">Specific Customer</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                      Notification Type
                    </label>
                    <select
                      value={form.type}
                      onChange={e => setForm(prev => ({ ...prev, type: e.target.value as any }))}
                      className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                    >
                      <option value="announcement">Platform Announcement</option>
                      <option value="promotional">Promotional Offer</option>
                      <option value="alert">Operational Alert</option>
                      <option value="maintenance">Maintenance Notice</option>
                    </select>
                  </div>
                </div>

                {form.recipientType.startsWith('Specific') && (
                  <div>
                    <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                      {form.recipientType === 'Specific Customer' ? 'Select Customer' : form.recipientType === 'Specific Restaurant' ? 'Select Restaurant' : 'Select Rider'}
                    </label>
                    <select
                      required
                      value={form.recipientId}
                      onChange={e => {
                        const id = e.target.value;
                        let name = '';
                        if (form.recipientType === 'Specific Customer') {
                          const c = customers.find(x => x.id === id);
                          name = c ? `${c.name} (${c.phone})` : '';
                        } else if (form.recipientType === 'Specific Restaurant') {
                          name = restaurants.find(x => x.id === id)?.name || '';
                        } else {
                          name = riders.find(x => x.id === id)?.name || '';
                        }
                        setForm(prev => ({ ...prev, recipientId: id, recipientName: name }));
                      }}
                      className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                    >
                      <option value="">Choose...</option>
                      {form.recipientType === 'Specific Customer' &&
                        customers.map(c => (
                          <option key={c.id} value={c.id}>
                            {c.name} {c.phone ? `- ${c.phone}` : ''}
                          </option>
                        ))}
                      {form.recipientType === 'Specific Restaurant' &&
                        restaurants.map(r => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      {form.recipientType === 'Specific Rider' &&
                        riders.map(r => (
                          <option key={r.id} value={r.id}>
                            {r.name} {r.phone ? `- ${r.phone}` : ''}
                          </option>
                        ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="text-[11px] font-bold text-neutral-300 block mb-1">When tapped, open</label>
                  <select
                    value={form.link}
                    onChange={e => setForm(prev => ({ ...prev, link: e.target.value }))}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                  >
                    {LINK_OPTIONS[appOf(form.recipientType)].map(o => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>

                <p className="text-[10px] text-neutral-500">
                  A real push notification goes to the phones of the selected app, even when the app is closed. Users need the latest app build and must have logged in once.
                </p>

                <div>
                  <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                    Dispatch Timing
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setForm(prev => ({ ...prev, scheduleType: 'IMMEDIATE' }))}
                      className={`py-2 rounded-xl font-bold transition-all ${
                        form.scheduleType === 'IMMEDIATE'
                          ? 'bg-[#FF3B14] text-white shadow-md'
                          : 'bg-neutral-950 text-neutral-400 border border-neutral-800'
                      }`}
                    >
                      Send Immediately
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm(prev => ({ ...prev, scheduleType: 'SCHEDULED' }))}
                      className={`py-2 rounded-xl font-bold transition-all ${
                        form.scheduleType === 'SCHEDULED'
                          ? 'bg-[#FF3B14] text-white shadow-md'
                          : 'bg-neutral-950 text-neutral-400 border border-neutral-800'
                      }`}
                    >
                      Schedule Later
                    </button>
                  </div>
                </div>

                {form.scheduleType === 'SCHEDULED' && (
                  <div>
                    <label className="text-[11px] font-bold text-neutral-300 block mb-1">
                      Scheduled Date & Time
                    </label>
                    <input
                      type="datetime-local"
                      value={form.scheduledFor}
                      onChange={e => setForm(prev => ({ ...prev, scheduledFor: e.target.value }))}
                      className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
                    />
                  </div>
                )}

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-neutral-800">
                  <button
                    type="button"
                    onClick={() => setIsCreateOpen(false)}
                    className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white font-bold shadow-md cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" /> Dispatched Notice
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};
