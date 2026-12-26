import React from 'react';
import { useRider } from '../../context/RiderContext';
import { RiderLayout } from '../../components/rider/RiderLayout';
import { PayoutPanel } from '../../components/common/PayoutPanel';
import { DollarSign, TrendingUp, Wallet, Banknote } from 'lucide-react';
import { auth } from '../../services/firebase';
import { useOwnCash } from '../../services/cashLedger';

export const RiderEarningsPage: React.FC = () => {
  const { earningsHistory, weeklyAnalytics, payouts, payoutSummary, requestPayout, profile } = useRider();

  // Cash-on-delivery money the rider collected from customers and has not handed over to Foodio yet (live)
  const { cash, handovers } = useOwnCash(profile.id, auth.currentUser?.uid);

  // Every number below comes from Firestore (riderEarnings / payoutRequests). A new rider sees ৳0.
  const totalEarned = earningsHistory.reduce((sum, e) => sum + e.total, 0);
  const thisWeekTotal = weeklyAnalytics.reduce((sum, w) => sum + w.earnings, 0);
  const todayEarned = weeklyAnalytics[weeklyAnalytics.length - 1]?.earnings || 0;
  const totalTrips = weeklyAnalytics.reduce((sum, w) => sum + w.trips, 0);
  const avgPerTrip = totalTrips > 0 ? Math.round(thisWeekTotal / totalTrips) : 0;

  return (
    <RiderLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-neutral-900">Earnings & Payouts</h1>
            <p className="text-xs sm:text-sm text-neutral-500 mt-1">
              Your real per-trip earnings and payout requests, saved to your account.
            </p>
          </div>
        </div>

        {/* Cash the rider holds (cash on delivery) */}
        {cash && cash.collected > 0 && (
          <div
            className={`rounded-3xl p-4 sm:p-5 border space-y-3 ${
              cash.inHand > 0 ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 font-black text-sm text-neutral-900">
                <Banknote className={`w-5 h-5 ${cash.inHand > 0 ? 'text-amber-600' : 'text-emerald-600'}`} />
                Cash you hold for Foodio
              </div>
              <div className={`text-2xl font-black ${cash.inHand > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>৳{cash.inHand.toLocaleString()}</div>
            </div>
            <p className="text-xs text-neutral-600">
              {cash.inHand > 0
                ? 'This is the cash you collected from customers on cash-on-delivery orders and have not handed over yet. Please hand it over to Foodio and ask for it to be recorded.'
                : 'You have handed over all the cash you collected. Thank you!'}
            </p>
            <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
              <div className="bg-white/70 rounded-2xl p-2.5">
                <div className="text-neutral-500 font-bold">Collected</div>
                <div className="font-black text-neutral-900">৳{cash.collected.toLocaleString()}</div>
              </div>
              <div className="bg-white/70 rounded-2xl p-2.5">
                <div className="text-neutral-500 font-bold">Handed over</div>
                <div className="font-black text-emerald-700">৳{cash.handedOver.toLocaleString()}</div>
              </div>
              <div className="bg-white/70 rounded-2xl p-2.5">
                <div className="text-neutral-500 font-bold">Still with you</div>
                <div className="font-black text-amber-700">৳{cash.inHand.toLocaleString()}</div>
              </div>
            </div>
            {handovers.length > 0 && (
              <div className="text-[11px] text-neutral-600 space-y-1 pt-1 border-t border-black/5">
                <div className="font-bold text-neutral-700">Your recent handovers</div>
                {handovers.slice(0, 4).map(h => (
                  <div key={h.id} className="flex justify-between">
                    <span>
                      {new Date(h.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} · {h.method}
                    </span>
                    <span className="font-bold">৳{h.amount.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* METRICS 4-GRID */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          <div className="bg-white border border-neutral-200/80 p-4 sm:p-5 rounded-3xl space-y-1 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
            <div className="flex items-center justify-between text-neutral-500">
              <span className="text-[11px] font-bold uppercase tracking-wider">Today's Earnings</span>
              <DollarSign className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl sm:text-3xl font-black text-neutral-900">৳{todayEarned}</p>
            <p className="text-[11px] text-neutral-500">Live updated today</p>
          </div>

          <div className="bg-white border border-neutral-200/80 p-4 sm:p-5 rounded-3xl space-y-1 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
            <div className="flex items-center justify-between text-neutral-500">
              <span className="text-[11px] font-bold uppercase tracking-wider">This Week</span>
              <TrendingUp className="w-4 h-4 text-orange-600" />
            </div>
            <p className="text-2xl sm:text-3xl font-black text-emerald-600">৳{thisWeekTotal}</p>
            <p className="text-[11px] text-neutral-500">{totalTrips} completed trips</p>
          </div>

          <div className="bg-white border border-neutral-200/80 p-4 sm:p-5 rounded-3xl space-y-1 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
            <div className="flex items-center justify-between text-neutral-500">
              <span className="text-[11px] font-bold uppercase tracking-wider">Avg. Per Trip</span>
              <TrendingUp className="w-4 h-4 text-blue-600" />
            </div>
            <p className="text-2xl sm:text-3xl font-black text-neutral-900">৳{avgPerTrip}</p>
            <p className="text-[11px] text-neutral-500">This week, per completed trip</p>
          </div>

          <div className="bg-white border border-neutral-200/80 p-4 sm:p-5 rounded-3xl space-y-1 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
            <div className="flex items-center justify-between text-neutral-500">
              <span className="text-[11px] font-bold uppercase tracking-wider">Total Earned</span>
              <Wallet className="w-4 h-4 text-purple-600" />
            </div>
            <p className="text-2xl sm:text-3xl font-black text-neutral-900">৳{totalEarned}</p>
            <p className="text-[11px] text-neutral-500">Available: ৳{payoutSummary.available}</p>
          </div>
        </div>

        {/* PAYOUTS */}
        <PayoutPanel
          theme="dark"
          summary={payoutSummary}
          payouts={payouts}
          earnedLabel={`Total earned ৳${totalEarned.toLocaleString()}`}
          defaultHolderName={profile.name}
          defaultPhone={profile.phone}
          onSubmit={requestPayout}
          blockedReason={
            cash && cash.inHand > 0
              ? `You are still holding ৳${cash.inHand.toLocaleString()} of cash-on-delivery money that belongs to Foodio. Please hand it over first; payout requests open again as soon as Foodio records your handover.`
              : undefined
          }
        />

        {/* 7-DAY DAILY EARNINGS CHART */}
        <div className="bg-white border border-neutral-200/80 rounded-3xl p-5 sm:p-6 space-y-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-900">
              7-Day Performance & Trip Trend
            </h3>
            <span className="text-xs text-neutral-500">Past 7 Days</span>
          </div>

          <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-48 pt-6">
            {weeklyAnalytics.map((day, idx) => {
              const maxEarnings = Math.max(...weeklyAnalytics.map(d => d.earnings), 100);
              const heightPercent = day.earnings > 0 ? Math.max(15, Math.round((day.earnings / maxEarnings) * 100)) : 4;

              return (
                <div key={idx} className="flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[10px] sm:text-xs font-bold text-neutral-900">৳{day.earnings}</span>
                  <div
                    style={{ height: `${heightPercent}%` }}
                    className="w-full max-w-[42px] bg-gradient-to-t from-orange-600 to-[#FF3B14] hover:from-orange-500 hover:to-red-500 rounded-xl transition-all cursor-pointer shadow-md shadow-[#FF3B14]/20 relative group"
                  >
                    <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-black text-neutral-900 text-[10px] px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                      {day.trips} trips
                    </div>
                  </div>
                  <div className="text-center">
                    <p className="text-[11px] font-bold text-neutral-600">{day.day}</p>
                    <p className="text-[9px] text-neutral-500 hidden sm:block">{day.trips} trips</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* TRIP-BY-TRIP EARNINGS TABLE */}
        <div className="bg-white border border-neutral-200/80 rounded-3xl p-5 sm:p-6 space-y-4 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
          <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-900">
            Trip-by-Trip Earnings Statement
          </h3>

          {earningsHistory.length === 0 && (
            <p className="text-xs text-neutral-500">No earnings yet. Complete a delivery and it will appear here.</p>
          )}

          <div className="divide-y divide-neutral-200">
            {earningsHistory.map(rec => (
              <div
                key={rec.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h5 className="font-bold text-neutral-900">{rec.restaurantName}</h5>
                    <span className="text-[10px] font-mono text-neutral-500">Order #{rec.orderId}</span>
                  </div>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    Dropoff: {rec.customerArea} • {rec.date} at {rec.time}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-5">
                  <div className="text-right text-[11px] text-neutral-500 hidden md:block">
                    <span>Base ৳{rec.base}</span> + <span>Dist ৳{rec.distance}</span> +{' '}
                    <span>Bonus ৳{rec.bonus}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-black text-emerald-600 text-sm">৳{rec.total}</p>
                    <p className="text-[9px] text-emerald-500">Credited to Balance</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

    </RiderLayout>
  );
};
