import React, { useState } from 'react';
import { useAdmin } from '../../context/AdminContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import {
  MapPin,
  Search,
  Store,
  Bike,
  ShoppingBag,
  Clock,
  DollarSign,
  CheckCircle2,
  XCircle,
  AlertTriangle,
} from 'lucide-react';
import { AdminServiceArea } from '../../types/admin';

export const AdminAreasPage: React.FC = () => {
  const { serviceAreas, updateServiceArea } = useAdmin();

  const [search, setSearch] = useState('');

  const filtered = serviceAreas.filter(
    a =>
      a.name.toLowerCase().includes(search.toLowerCase()) ||
      a.bengaliName.includes(search)
  );

  const handleToggleDelivery = (area: AdminServiceArea) => {
    updateServiceArea(area.id, area.status, !area.deliveryAvailable);
  };

  const handleToggleStatus = (area: AdminServiceArea) => {
    const nextStatus = area.status === 'Operational' ? 'Suspended' : 'Operational';
    updateServiceArea(area.id, nextStatus, nextStatus === 'Operational' ? area.deliveryAvailable : false);
  };

  const totalRest = serviceAreas.reduce((acc, a) => acc + a.restaurantsCount, 0);
  const totalRiders = serviceAreas.reduce((acc, a) => acc + a.ridersCount, 0);
  const totalOrders = serviceAreas.reduce((acc, a) => acc + a.activeOrders, 0);

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-black text-white">Bangladesh Service Areas & Coverage</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                7 Municipal Upazilas
              </span>
            </div>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Configure operational geofences, base courier fees, delivery availability switches, and fleet densities.
            </p>
          </div>

          <div className="px-3.5 py-1.5 bg-neutral-900 border border-neutral-800 rounded-xl text-xs font-bold text-neutral-300">
            Total Monitored Zones: <strong className="text-white">{serviceAreas.length}</strong>
          </div>
        </div>

        {/* Aggregate KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Operational Zones</span>
              <MapPin className="w-4 h-4 text-[#FF3B14]" />
            </div>
            <p className="text-2xl font-black text-white">
              {serviceAreas.filter(a => a.status === 'Operational').length}
            </p>
            <span className="text-[10px] text-emerald-400">Dispatching couriers</span>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Total Restaurants</span>
              <Store className="w-4 h-4 text-sky-400" />
            </div>
            <p className="text-2xl font-black text-white">{totalRest}</p>
            <span className="text-[10px] text-neutral-400">Across all upazilas</span>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Total Fleet</span>
              <Bike className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-2xl font-black text-white">{totalRiders}</p>
            <span className="text-[10px] text-neutral-400">Registered delivery riders</span>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Active Orders</span>
              <ShoppingBag className="w-4 h-4 text-amber-400" />
            </div>
            <p className="text-2xl font-black text-white">{totalOrders}</p>
            <span className="text-[10px] text-neutral-400">Currently in fulfillment</span>
          </div>
        </div>

        {/* Search */}
        <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
          <div className="relative max-w-md text-xs">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search division or district (e.g. Dhaka, Sylhet...)"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
            />
          </div>
        </div>

        {/* Areas Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map(area => {
            const isOperational = area.status === 'Operational';

            return (
              <div
                key={area.id}
                className={`bg-neutral-900 border rounded-3xl p-5 flex flex-col justify-between transition-all space-y-4 ${
                  isOperational ? 'border-neutral-800 hover:border-neutral-700 shadow-lg' : 'border-neutral-800/40 opacity-50'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-bold text-white">{area.name}</h3>
                      <p className="text-xs text-neutral-400 font-bengali">{area.bengaliName}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                          area.status === 'Operational'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                            : area.status === 'Limited'
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                            : 'bg-neutral-800 text-neutral-400 border-neutral-700'
                        }`}
                      >
                        {area.status}
                      </span>
                    </div>
                  </div>

                  {/* Density Statistics */}
                  <div className="grid grid-cols-3 gap-2 p-3 bg-neutral-950 rounded-2xl border border-neutral-800/80 text-center">
                    <div>
                      <p className="text-sm font-black text-white">{area.restaurantsCount}</p>
                      <p className="text-[10px] text-neutral-500">Restaurants</p>
                    </div>
                    <div>
                      <p className="text-sm font-black text-white">{area.ridersCount}</p>
                      <p className="text-[10px] text-neutral-500">Riders</p>
                    </div>
                    <div>
                      <p className="text-sm font-black text-white">{area.activeOrders}</p>
                      <p className="text-[10px] text-neutral-500">Live Orders</p>
                    </div>
                  </div>

                  {/* Sub-districts / neighborhoods */}
                  {area.subDistricts && area.subDistricts.length > 0 && (
                    <div className="space-y-1 text-xs">
                      <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider">
                        Sub-zones / Wards:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {area.subDistricts.map(sub => (
                          <span
                            key={sub}
                            className="px-2 py-0.5 rounded-md bg-neutral-950 border border-neutral-800 text-[10px] text-neutral-400"
                          >
                            {sub}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Controls & Toggles */}
                <div className="pt-3 border-t border-neutral-800/80 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleDelivery(area)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                        area.deliveryAvailable
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                          : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                      }`}
                    >
                      {area.deliveryAvailable ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> Ordering ON
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" /> Ordering PAUSED
                        </>
                      )}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleStatus(area)}
                    className="text-[11px] font-bold text-neutral-400 hover:text-white transition-colors cursor-pointer"
                  >
                    {isOperational ? 'Suspend Zone' : 'Activate Zone'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AdminLayout>
  );
};
