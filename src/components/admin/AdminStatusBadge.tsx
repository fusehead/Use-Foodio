import React from 'react';
import { OrderLifecycleStatus } from '../../types/admin';

interface StatusBadgeProps {
  status: string;
  type?: 'order' | 'restaurant' | 'rider' | 'customer' | 'payment' | 'delivery' | 'health';
  size?: 'sm' | 'md';
}

export const AdminStatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  type = 'order',
  size = 'sm',
}) => {
  const getBadgeStyle = () => {
    const s = status.toUpperCase();

    // Order Lifecycle Statuses
    if (s === 'PENDING' || s === 'DOCS PENDING' || s === 'NOT UPLOADED') return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
    if (s === 'CONFIRMED') return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
    if (s === 'PREPARING') return 'bg-orange-500/10 text-orange-500 border-orange-500/20';
    if (s === 'READY_FOR_PICKUP' || s === 'READY') return 'bg-purple-500/10 text-purple-500 border-purple-500/20';
    if (s === 'ASSIGNED') return 'bg-cyan-500/10 text-cyan-500 border-cyan-500/20';
    if (s === 'PICKED_UP') return 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20';
    if (s === 'OUT_FOR_DELIVERY' || s === 'HEADING_TO_CUSTOMER') return 'bg-[#FF3B14]/15 text-[#FF3B14] border-[#FF3B14]/30 animate-pulse';
    if (s === 'DELIVERED' || s === 'COMPLETED' || s === 'PAID' || s === 'ACTIVE' || s === 'VERIFIED' || s === 'OPERATIONAL') {
      return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
    }
    if (s === 'CANCELLED' || s === 'REJECTED' || s === 'SUSPENDED' || s === 'FAILED' || s === 'PROBLEM') {
      return 'bg-rose-500/10 text-rose-500 border-rose-500/20';
    }
    if (s === 'ON DELIVERY') return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
    if (s === 'ONLINE') return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
    if (s === 'OFFLINE' || s === 'INACTIVE' || s === 'CLOSED') return 'bg-neutral-800 text-neutral-400 border-neutral-700';
    if (s === 'UNDER REVIEW') return 'bg-sky-500/10 text-sky-400 border-sky-500/20';
    if (s === 'DELAYED' || s === 'LIMITED') return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
    if (s === 'ON TIME') return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';

    return 'bg-neutral-800 text-neutral-300 border-neutral-700';
  };

  const formatText = (text: string) => {
    return text.replace(/_/g, ' ');
  };

  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center font-bold tracking-wider uppercase rounded-full border ${sizeClasses} ${getBadgeStyle()}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5 opacity-80" />
      <span>{formatText(status)}</span>
    </span>
  );
};
