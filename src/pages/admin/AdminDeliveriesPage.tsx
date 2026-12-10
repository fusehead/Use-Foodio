import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AdminStatusBadge } from '../../components/admin/AdminStatusBadge';
import { AssignRiderModal } from '../../components/admin/AdminModals';
import { DistrictOptions } from '../../components/common/DistrictOptions';
import {
  Navigation,
  Search,
  Filter,
  MapPin,
  Bike,
  Clock,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Eye,
  UserCheck,
} from 'lucide-react';

export const AdminDeliveriesPage: React.FC = () => {
  const { deliveries, orders, assignRiderToOrder } = useAdmin();

  const [activeTab, setActiveTab] = useState<'ALL' | 'ACTIVE' | 'DELAYED' | 'COMPLETED' | 'PROBLEM'>('ALL');
  const [search, setSearch] = useState('');
  const [selectedArea, setSelectedArea] = useState('ALL');

  // Assign modal state
  const [assignModal, setAssignModal] = useState<{
    isOpen: boolean;
    orderId: string;
    orderNumber: string;
    area: string;
  }>({
    isOpen: false,
    orderId: '',
    orderNumber: '',
    area: '',
  });

  const filtered = deliveries.filter(d => {
    // Tab filter
    if (activeTab === 'ACTIVE' && (d.status === 'DELIVERED' || d.status === 'CANCELLED')) return false;
    if (activeTab === 'DELAYED' && d.healthStatus !== 'Delayed') return false;
    if (activeTab === 'COMPLETED' && d.status !== 'DELIVERED') return false;
    if (activeTab === 'PROBLEM' && d.healthStatus !== 'Problem') return false;

    // Search filter
    const matchesSearch =
      d.deliveryNumber.toLowerCase().includes(search.toLowerCase()) ||
      d.orderId.toLowerCase().includes(search.toLowerCase()) ||
      d.restaurantName.toLowerCase().includes(search.toLowerCase()) ||
      d.customerName.toLowerCase().includes(search.toLowerCase()) ||
      (d.riderName || '').toLowerCase().includes(search.toLowerCase());

    // Area filter
    const matchesArea = selectedArea === 'ALL' || d.customerArea === selectedArea;

    return matchesSearch && matchesArea;
  });

  const activeCount = deliveries.filter(d => d.status !== 'DELIVERED' && d.status !== 'CANCELLED').length;
  const delayedCount = deliveries.filter(d => d.healthStatus === 'Delayed').length;
  const problemCount = deliveries.filter(d => d.healthStatus === 'Problem').length;

  const handleOpenAssign = (d: typeof deliveries[0]) => {
    setAssignModal({
      isOpen: true,
      orderId: d.orderId,
      orderNumber: d.orderId,
      area: d.customerArea,
    });
  };

  const handleAssignRider = (riderId: string) => {
    assignRiderToOrder(assignModal.orderId, riderId);
    setAssignModal(prev => ({ ...prev, isOpen: false }));
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-black text-white">Live Fleet Deliveries</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FF3B14]/20 text-[#FF3B14] border border-[#FF3B14]/30 animate-pulse">
                Live Dispatch Control
              </span>
            </div>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Active courier tracking, dispatch times, delayed trips, and automatic rider routing across Bangladesh.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="px-3.5 py-1.5 bg-neutral-900 border border-neutral-800 rounded-xl text-xs font-bold text-neutral-300">
              Active Trips: <strong className="text-emerald-400">{activeCount}</strong>
            </div>
          </div>
        </div>

        {/* Operational Overview Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Active Deliveries</span>
              <Navigation className="w-4 h-4 text-[#FF3B14]" />
            </div>
            <p className="text-2xl font-black text-white">{activeCount}</p>
            <span className="text-[10px] text-emerald-400">On-the-road couriers</span>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Delayed Deliveries</span>
              <AlertTriangle className="w-4 h-4 text-amber-400" />
            </div>
            <p className="text-2xl font-black text-amber-400">{delayedCount}</p>
            <span className="text-[10px] text-neutral-400">&gt;35 min transit time</span>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Attention Required</span>
              <Clock className="w-4 h-4 text-rose-400" />
            </div>
            <p className="text-2xl font-black text-rose-400">{problemCount}</p>
            <span className="text-[10px] text-neutral-400">Bottlenecks or weather delay</span>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Avg. Delivery Time</span>
              <CheckCircle2 className="w-4 h-4 text-sky-400" />
            </div>
            <p className="text-2xl font-black text-white">28 min</p>
            <span className="text-[10px] text-neutral-400">Bangladesh metro benchmark</span>
          </div>
        </div>

        {/* Tabs and Filters */}
        <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 pb-3">
            <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-bold">
              {[
                { id: 'ALL', label: 'All Deliveries', count: deliveries.length },
                { id: 'ACTIVE', label: 'In Transit', count: activeCount },
                { id: 'DELAYED', label: 'Delayed', count: delayedCount },
                { id: 'PROBLEM', label: 'Needs Attention', count: problemCount },
                { id: 'COMPLETED', label: 'Completed', count: deliveries.filter(d => d.status === 'DELIVERED').length },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeTab === tab.id
                      ? 'bg-[#FF3B14] text-white shadow-md shadow-[#FF3B14]/20'
                      : 'bg-neutral-950 text-neutral-400 hover:text-white border border-neutral-800'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-black/30">
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            <div className="relative">
              <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search delivery ID, order #, rider or customer..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
              />
            </div>

            <div>
              <select
                value={selectedArea}
                onChange={e => setSelectedArea(e.target.value)}
                className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
              >
                <option value="ALL">All Service Zones</option>
                <DistrictOptions />
              </select>
            </div>
          </div>
        </div>

        {/* Deliveries Table */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-neutral-950/80 border-b border-neutral-800 text-neutral-400 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3.5 px-4">Delivery ID</th>
                  <th className="py-3.5 px-4">Order ID</th>
                  <th className="py-3.5 px-4">Restaurant</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Assigned Rider</th>
                  <th className="py-3.5 px-4">Distance / ETA</th>
                  <th className="py-3.5 px-4">Health / Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-neutral-500">
                      No matching delivery operations found.
                    </td>
                  </tr>
                ) : (
                  filtered.map(d => (
                    <tr key={d.id} className="hover:bg-neutral-800/30 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-white">
                        {d.deliveryNumber}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-orange-400">
                        <Link to={`/admin/orders/${d.orderId}`} className="hover:underline">
                          #{d.orderId}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-white">{d.restaurantName}</p>
                        <p className="text-[11px] text-neutral-500">{d.customerArea}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-white">{d.customerName}</p>
                        <p className="text-[11px] text-neutral-500">{d.customerAddress}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        {d.riderName ? (
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                              <Bike className="w-3.5 h-3.5" />
                            </div>
                            <div>
                              <p className="font-bold text-white">{d.riderName}</p>
                              <p className="text-[10px] text-neutral-500">{d.riderPhone || 'Fleet'}</p>
                            </div>
                          </div>
                        ) : (
                          <span className="text-[11px] text-amber-400 font-bold bg-amber-400/10 px-2 py-0.5 rounded-full border border-amber-400/20">
                            Unassigned
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-white font-medium">{d.distanceKm ? `${d.distanceKm} km` : '-'}</div>
                        <div className="text-[10px] text-neutral-400">
                          {d.status === 'DELIVERED' || d.status === 'CANCELLED' ? '' : 'In progress'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-1">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full w-fit ${
                              d.healthStatus === 'On Time'
                                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                : d.healthStatus === 'Delayed'
                                ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                                : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                            }`}
                          >
                            {d.healthStatus === 'On Time' ? '🟢 On Time' : d.healthStatus === 'Delayed' ? '🟡 Delayed' : '🔴 Problem'}
                          </span>
                          <span className="text-[10px] text-neutral-400 capitalize">{d.status.toLowerCase().replace(/_/g, ' ')}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {!d.riderName && (
                            <button
                              type="button"
                              onClick={() => handleOpenAssign(d)}
                              className="px-2.5 py-1.5 rounded-xl bg-orange-500/15 border border-orange-500/30 text-orange-400 hover:bg-orange-500/25 text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1"
                            >
                              <UserCheck className="w-3 h-3" /> Assign
                            </button>
                          )}
                          <Link
                            to={`/admin/deliveries/${d.id}`}
                            className="px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-[11px] font-bold transition-colors flex items-center gap-1.5"
                          >
                            <Eye className="w-3 h-3" /> Track
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <AssignRiderModal
        isOpen={assignModal.isOpen}
        orderNumber={assignModal.orderNumber}
        orderArea={assignModal.area}
        onAssign={handleAssignRider}
        onCancel={() => setAssignModal(prev => ({ ...prev, isOpen: false }))}
      />
    </AdminLayout>
  );
};
