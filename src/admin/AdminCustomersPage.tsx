import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AdminStatusBadge } from '../../components/admin/AdminStatusBadge';
import { Users, Search, Filter, Star, ShoppingBag, ChevronRight } from 'lucide-react';
import { DistrictOptions } from '../../components/common/DistrictOptions';

export const AdminCustomersPage: React.FC = () => {
  const { customers } = useAdmin();

  const [search, setSearch] = useState('');
  const [areaFilter, setAreaFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filtered = customers.filter(c => {
    const matchesSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search) ||
      c.email.toLowerCase().includes(search.toLowerCase());
    const matchesArea = areaFilter === 'ALL' ? true : c.area === areaFilter;
    const matchesStatus = statusFilter === 'ALL' ? true : c.status === statusFilter;

    return matchesSearch && matchesArea && matchesStatus;
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white">Registered Customers</h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Customer accounts, ordering frequencies, loyalty ratings, and account status controls.
            </p>
          </div>

          <div className="px-3.5 py-1.5 bg-neutral-900 border border-neutral-800 rounded-xl text-xs font-bold text-neutral-300">
            Total Customers: <strong className="text-white">{customers.length}</strong>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search customer name, phone, email..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
            />
          </div>

          <div>
            <select
              value={areaFilter}
              onChange={e => setAreaFilter(e.target.value)}
              className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
            >
              <option value="ALL">All Neighborhoods / Areas</option>
              <DistrictOptions />
            </select>
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
            >
              <option value="ALL">All Account Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Suspended">Suspended</option>
            </select>
          </div>
        </div>

        {/* Customers Table */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-neutral-300">
              <thead className="bg-neutral-950/80 text-[10px] font-bold uppercase tracking-wider text-neutral-400 border-b border-neutral-800">
                <tr>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4">Area</th>
                  <th className="py-3 px-4">Total Orders</th>
                  <th className="py-3 px-4">Total Spend</th>
                  <th className="py-3 px-4">Joined Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/80">
                {filtered.map(cust => (
                  <tr key={cust.id} className="hover:bg-neutral-800/40 transition-colors">
                    <td className="py-3.5 px-4">
                      <Link
                        to={`/admin/customers/${cust.id}`}
                        className="font-bold text-white hover:text-orange-400 block"
                      >
                        {cust.name}
                      </Link>
                      <span className="text-[11px] text-neutral-500 font-mono">{cust.email}</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-neutral-300 font-bold">{cust.phone}</td>
                    <td className="py-3.5 px-4 text-neutral-400">{cust.area}</td>
                    <td className="py-3.5 px-4 font-mono font-bold text-white">
                      {cust.totalOrders}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">
                      ৳{cust.totalSpend.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-neutral-500 whitespace-nowrap">{cust.joinedDate}</td>
                    <td className="py-3.5 px-4">
                      <AdminStatusBadge status={cust.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <Link
                        to={`/admin/customers/${cust.id}`}
                        className="px-2.5 py-1 bg-neutral-800 hover:bg-neutral-750 text-neutral-200 hover:text-white rounded-lg text-xs font-bold transition-colors inline-block"
                      >
                        Profile
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
