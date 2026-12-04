import React from 'react';
import { RiderStatus } from '../../types';
import { Radio, Power, Bike, Clock, AlertCircle } from 'lucide-react';

interface RiderStatusBadgeProps {
  status: RiderStatus;
  size?: 'sm' | 'md' | 'lg';
  showDetails?: boolean;
}

export const RiderStatusBadge: React.FC<RiderStatusBadgeProps> = ({
  status,
  size = 'md',
  showDetails = false,
}) => {
  const getStatusConfig = () => {
    switch (status) {
      case 'online':
        return {
          label: "You're Online",
          sub: 'Ready to receive nearby delivery requests in Bangladesh',
          icon: <Radio className="w-3.5 h-3.5 animate-pulse" />,
          classes: 'bg-emerald-50 text-emerald-800 border-emerald-300',
          dot: 'bg-emerald-500 animate-ping',
        };
      case 'on_delivery':
        return {
          label: 'On Active Delivery',
          sub: 'Order in progress. Delivering to customer.',
          icon: <Bike className="w-3.5 h-3.5 text-orange-600 animate-bounce" />,
          classes: 'bg-orange-50 text-orange-800 border-orange-300',
          dot: 'bg-[#FF3B14]',
        };
      case 'busy':
        return {
          label: 'Busy / At Counter',
          sub: 'Picking up order inside restaurant',
          icon: <Clock className="w-3.5 h-3.5 text-amber-600" />,
          classes: 'bg-amber-50 text-amber-800 border-amber-300',
          dot: 'bg-amber-500',
        };
      case 'temporarily_unavailable':
        return {
          label: 'Temporarily Paused',
          sub: 'Short rest or fuel stop',
          icon: <AlertCircle className="w-3.5 h-3.5 text-neutral-600" />,
          classes: 'bg-neutral-100 text-neutral-800 border-neutral-300',
          dot: 'bg-neutral-400',
        };
      case 'offline':
      default:
        return {
          label: "You're Offline",
          sub: 'Switch online when ready to start accepting delivery orders',
          icon: <Power className="w-3.5 h-3.5 text-rose-600" />,
          classes: 'bg-rose-50 text-rose-800 border-rose-300',
          dot: 'bg-rose-500',
        };
    }
  };

  const config = getStatusConfig();

  return (
    <div className={`inline-flex items-center gap-2 border rounded-full font-bold transition-all ${config.classes} ${
      size === 'sm' ? 'px-2.5 py-0.5 text-[11px]' : size === 'lg' ? 'px-4 py-2 text-sm' : 'px-3 py-1 text-xs'
    }`}>
      <span className="relative flex h-2 w-2">
        <span className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${config.dot}`} />
        <span className={`relative inline-flex rounded-full h-2 w-2 ${config.dot.split(' ')[0]}`} />
      </span>
      <span className="flex items-center gap-1.5">
        {config.icon}
        <span>{config.label}</span>
      </span>
      {showDetails && (
        <span className="text-[10px] text-neutral-500 font-normal hidden sm:inline">
          • {config.sub}
        </span>
      )}
    </div>
  );
};
