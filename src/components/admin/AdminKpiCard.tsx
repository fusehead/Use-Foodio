import React from 'react';
import { TrendingUp, TrendingDown, LucideIcon } from 'lucide-react';

interface AdminKpiCardProps {
  title: string;
  value: string | number;
  change?: string;
  isPositive?: boolean;
  subtext?: string;
  icon: LucideIcon;
  iconColor?: string;
  badge?: string;
}

export const AdminKpiCard: React.FC<AdminKpiCardProps> = ({
  title,
  value,
  change,
  isPositive = true,
  subtext = '',
  icon: Icon,
  iconColor = 'text-[#FF3B14]',
  badge,
}) => {
  return (
    <div className="bg-neutral-900 border border-neutral-800 hover:border-neutral-700 transition-all rounded-2xl p-4 sm:p-5 flex flex-col justify-between shadow-sm relative overflow-hidden group">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">
              {title}
            </span>
            {badge && (
              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-neutral-800 text-neutral-300 border border-neutral-700">
                {badge}
              </span>
            )}
          </div>
          <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-1">
            {value}
          </h3>
        </div>

        <div className={`w-11 h-11 rounded-xl bg-neutral-800/80 border border-neutral-750 flex items-center justify-center shrink-0 ${iconColor}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-neutral-800/80 flex items-center justify-between text-[11px]">
        {change ? (
          <span className={`inline-flex items-center font-bold ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
            {isPositive ? (
              <TrendingUp className="w-3.5 h-3.5 mr-1" />
            ) : (
              <TrendingDown className="w-3.5 h-3.5 mr-1" />
            )}
            {change}
          </span>
        ) : (
          <span className="text-neutral-500 font-medium">Live platform metrics</span>
        )}
        <span className="text-[10px] text-neutral-500 uppercase tracking-wider font-semibold">
          {subtext}
        </span>
      </div>
    </div>
  );
};
