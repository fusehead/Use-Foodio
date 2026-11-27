import React, { useState } from 'react';
import { useAdmin } from '../../context/AdminContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import {
  History,
  Search,
  Filter,
  Shield,
  Clock,
  User,
  Store,
  Bike,
  CreditCard,
  Tag,
  Settings,
  Grid,
} from 'lucide-react';

export const AdminActivityLogPage: React.FC = () => {
  const { activityLogs } = useAdmin();

  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState('ALL');

  const filtered = activityLogs.filter(log => {
    const matchesSearch =
      log.adminName.toLowerCase().includes(search.toLowerCase()) ||
      log.action.toLowerCase().includes(search.toLowerCase()) ||
      log.details.toLowerCase().includes(search.toLowerCase()) ||
      log.entityName.toLowerCase().includes(search.toLowerCase());

    const matchesEntity = entityFilter === 'ALL' || log.entityType === entityFilter;

    return matchesSearch && matchesEntity;
  });

  const getEntityIcon = (type: string) => {
    switch (type) {
      case 'Order':
        return <Clock className="w-3.5 h-3.5 text-orange-400" />;
      case 'Restaurant':
        return <Store className="w-3.5 h-3.5 text-sky-400" />;
      case 'Rider':
        return <Bike className="w-3.5 h-3.5 text-emerald-400" />;
      case 'Settlement':
        return <CreditCard className="w-3.5 h-3.5 text-purple-400" />;
      case 'Offer':
        return <Tag className="w-3.5 h-3.5 text-pink-400" />;
      case 'Category':
        return <Grid className="w-3.5 h-3.5 text-amber-400" />;
      case 'Settings':
        return <Settings className="w-3.5 h-3.5 text-neutral-400" />;
      default:
        return <Shield className="w-3.5 h-3.5 text-neutral-400" />;
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-black text-white">System Activity & Audit Trail</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-neutral-800 text-neutral-300 border border-neutral-700">
                Immutable Operations Log
              </span>
            </div>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Traceable records of status updates, rider assignments, merchant approvals, review moderation & financial disbursements.
            </p>
          </div>

          <div className="px-3.5 py-1.5 bg-neutral-900 border border-neutral-800 rounded-xl text-xs font-bold text-neutral-300">
            Total Audit Records: <strong className="text-white">{activityLogs.length}</strong>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search admin name, action, or target entity..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
            />
          </div>

          <div>
            <select
              value={entityFilter}
              onChange={e => setEntityFilter(e.target.value)}
              className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
            >
              <option value="ALL">All Entity Operations</option>
              <option value="Order">Order Workflow</option>
              <option value="Restaurant">Restaurant Management</option>
              <option value="Rider">Rider Fleet Operations</option>
              <option value="Customer">Customer Accounts</option>
              <option value="Settlement">Finance & Settlements</option>
              <option value="Offer">Promotions & Offers</option>
              <option value="Category">Taxonomy / Categories</option>
              <option value="Settings">System Settings</option>
            </select>
          </div>
        </div>

        {/* Activity Logs Table */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-neutral-950/80 border-b border-neutral-800 text-neutral-400 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3.5 px-4">Timestamp</th>
                  <th className="py-3.5 px-4">Operator / Role</th>
                  <th className="py-3.5 px-4">Action</th>
                  <th className="py-3.5 px-4">Entity</th>
                  <th className="py-3.5 px-4">Operation Details</th>
                  <th className="py-3.5 px-4 text-right">IP Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-neutral-500">
                      No activity logs match the filter criteria.
                    </td>
                  </tr>
                ) : (
                  filtered.map(log => (
                    <tr key={log.id} className="hover:bg-neutral-800/30 transition-colors">
                      <td className="py-3.5 px-4 text-neutral-400 font-mono text-[11px] whitespace-nowrap">
                        {log.timestamp}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-lg bg-neutral-800 flex items-center justify-center font-bold text-[10px] text-white">
                            {log.adminName.charAt(0)}
                          </div>
                          <div>
                            <p className="font-bold text-white text-xs">{log.adminName}</p>
                            <span className="text-[10px] text-orange-400 font-semibold">
                              {log.adminRole}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-white bg-neutral-950 px-2 py-1 rounded-md border border-neutral-800 text-[11px]">
                          {log.action}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          {getEntityIcon(log.entityType)}
                          <span className="font-bold text-white">{log.entityName}</span>
                        </div>
                        <span className="text-[10px] font-mono text-neutral-500">
                          {log.entityId}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-neutral-300 max-w-xs text-[11px]">
                        {log.details}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-neutral-500 text-[10px]">
                        {log.ipAddress || '192.168.1.42 (Demo)'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
