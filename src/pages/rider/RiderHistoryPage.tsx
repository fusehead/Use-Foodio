import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useRider } from '../../context/RiderContext';
import { RiderLayout } from '../../components/rider/RiderLayout';
import {
  Clock,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  ChevronRight,
  Store,
  MapPin,
  DollarSign,
  Bike,
} from 'lucide-react';

export const RiderHistoryPage: React.FC = () => {
  const { deliveryHistory } = useRider();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'DELIVERED' | 'CANCELLED'>('all');

  const filteredHistory = deliveryHistory.filter(item => {
    const matchesSearch =
      item.orderId.toLowerCase().includes(search.toLowerCase()) ||
      item.id.toLowerCase().includes(search.toLowerCase()) ||
      item.restaurant.name.toLowerCase().includes(search.toLowerCase()) ||
      item.customer.area.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === 'all' ? true : item.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const totalDelivered = deliveryHistory.filter(d => d.status === 'DELIVERED').length;
  const totalEarned = deliveryHistory
    .filter(d => d.status === 'DELIVERED')
    .reduce((sum, d) => sum + d.earning.total, 0);

  return (
    <RiderLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-neutral-900">Delivery Trip History</h1>
            <p className="text-xs sm:text-sm text-neutral-500 mt-1">
              Review completed dropoffs, distances, earnings per trip, and client zones.
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="flex items-center gap-3">
            <div className="px-3.5 py-2 bg-white border border-neutral-200/80 rounded-2xl text-right">
              <p className="text-[10px] text-neutral-500 uppercase font-bold">Total Delivered</p>
              <p className="text-sm font-black text-neutral-900">{totalDelivered} trips</p>
            </div>
            <div className="px-3.5 py-2 bg-white border border-neutral-200/80 rounded-2xl text-right">
              <p className="text-[10px] text-neutral-500 uppercase font-bold">Total Earnings</p>
              <p className="text-sm font-black text-emerald-600">৳{totalEarned}</p>
            </div>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white border border-neutral-200/80 p-3 rounded-2xl">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search by restaurant, area, or Order #..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-white border border-neutral-300 rounded-xl text-xs text-neutral-900 placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                statusFilter === 'all'
                  ? 'bg-[#111418] text-white'
                  : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              All ({deliveryHistory.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('DELIVERED')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                statusFilter === 'DELIVERED'
                  ? 'bg-emerald-500/20 text-emerald-600 border border-emerald-500/30'
                  : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              Completed ({totalDelivered})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('CANCELLED')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                statusFilter === 'CANCELLED'
                  ? 'bg-rose-500/20 text-rose-600 border border-rose-500/30'
                  : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              Cancelled
            </button>
          </div>
        </div>

        {/* History List */}
        {filteredHistory.length === 0 ? (
          <div className="bg-white border border-neutral-200/80 rounded-3xl p-10 text-center space-y-3 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
            <Clock className="w-8 h-8 text-neutral-500 mx-auto" />
            <h3 className="text-sm font-bold text-neutral-900">No delivery trips match criteria</h3>
            <p className="text-xs text-neutral-500">Try changing your search terms or filters.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredHistory.map(item => (
              <div
                key={item.id}
                className="bg-white border border-neutral-200/80 hover:border-neutral-300 rounded-3xl p-4 sm:p-5 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]"
              >
                {/* Trip Info */}
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-2xl bg-neutral-50 flex items-center justify-center shrink-0 text-orange-600 border border-neutral-200/80">
                    <Store className="w-5 h-5" />
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-bold text-neutral-900">{item.restaurant.name}</h4>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                          item.status === 'DELIVERED'
                            ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                            : 'bg-rose-500/10 text-rose-600 border border-rose-500/20'
                        }`}
                      >
                        {item.status === 'DELIVERED' ? (
                          <>
                            <CheckCircle2 className="w-2.5 h-2.5" />
                            <span>Delivered</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-2.5 h-2.5" />
                            <span>Cancelled</span>
                          </>
                        )}
                      </span>
                      <span className="text-[11px] text-neutral-500">Order #{item.orderId}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-500 mt-1">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-emerald-600" />
                        <span>Dropoff: {item.customer.area}</span>
                      </span>
                      <span>•</span>
                      <span>{item.distanceKm} km</span>
                      <span>•</span>
                      <span>{item.createdAt}</span>
                    </div>
                  </div>
                </div>

                {/* Earnings & View details */}
                <div className="flex items-center justify-between md:justify-end gap-5 border-t md:border-t-0 pt-3 md:pt-0 border-neutral-200/80">
                  <div className="text-left md:text-right">
                    <p className="text-[10px] text-neutral-500 uppercase font-bold">Earnings</p>
                    <p className="text-base font-black text-emerald-600">
                      {item.status === 'DELIVERED' ? `৳${item.earning.total}` : '৳0'}
                    </p>
                    <p className="text-[10px] text-neutral-500">
                      {item.paymentMethod === 'cod' ? 'COD' : 'Online Paid'}
                    </p>
                  </div>

                  <Link
                    to={`/rider/deliveries/${item.id}`}
                    className="p-2.5 bg-neutral-100 hover:bg-neutral-100 text-neutral-600 hover:text-neutral-900 rounded-xl transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </RiderLayout>
  );
};
