import React, { useEffect, useMemo, useState } from 'react';
import { IS_APP } from '../../appMode';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { AccountLayout } from '../../components/account/AccountLayout';
import { useAuth } from '../../context/AuthContext';
import { EmptyState } from '../../components/common/EmptyState';
import { LeafletMap } from '../../components/maps/LeafletMap';
import { useRoadRoute } from '../../services/routing';
import { useOrderPhone } from '../../services/orderContact';
import { RateRiderCard } from '../../components/account/RateRiderCard';
import { RateRestaurantCard } from '../../components/account/RateRestaurantCard';
import { OrderChatPanel } from '../../components/chat/OrderChatPanel';
import { useOrderChat, CUSTOMER_TO_RESTAURANT_QUICK_REPLIES } from '../../services/orderChat';
import {
  Check,
  ChevronRight,
  Clock,
  Home,
  Loader2,
  MapPin,
  MessageSquare,
  Navigation,
  Phone,
  ReceiptText,
  RotateCcw,
  ShieldCheck,
  Store,
  UtensilsCrossed,
  Bike,
  Wallet,
  XCircle,
  ArrowLeft,
  ChevronUp,
} from 'lucide-react';
import { docToCustomerOrder, subscribeOrderDoc } from '../../services/orderSync';
import {
  TRACK_STEPS,
  stageCopy,
  etaMinutes,
  formatClock,
  ago,
  restaurantPoint,
  customerPoint,
  roadKm,
} from '../../services/orderTracking';
import type { Order } from '../../types';

const card = 'bg-white rounded-3xl border border-neutral-100 shadow-[0_6px_20px_rgba(17,20,24,.06)]';

const STEP_ICON = [ReceiptText, ShieldCheck, UtensilsCrossed, Store, Bike, Home];
const STAGE_EMOJI = ['🧾', '✅', '👨‍🍳', '📦', '🛵', '🎉'];

/* ------------------------------------------------------------------ hero */

const HeroStatus: React.FC<{
  order: Order;
  stage: number;
  arrivalMs: number | null;
  now: number;
}> = ({ order, stage, arrivalMs, now }) => {
  const cancelled = order.status === 'cancelled';
  const delivered = stage >= 5 && !cancelled;
  const copy = stageCopy(stage, !!order.rider);

  const bg = cancelled
    ? 'from-neutral-800 to-neutral-900'
    : delivered
    ? 'from-emerald-500 to-emerald-600'
    : 'from-[#FF3B14] to-[#FF7A00]';

  const minsLeft = arrivalMs ? Math.max(1, Math.round((arrivalMs - now) / 60000)) : null;

  return (
    <div className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${bg} text-white p-5 sm:p-7 shadow-lg`}>
      <div className="absolute -right-10 -top-10 w-48 h-48 rounded-full bg-white/10 blur-2xl pointer-events-none" aria-hidden="true" />
      <div className="absolute -left-12 -bottom-16 w-52 h-52 rounded-full bg-black/10 blur-2xl pointer-events-none" aria-hidden="true" />

      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest bg-white/20 backdrop-blur-xs rounded-full px-2.5 py-1">
            {cancelled ? (
              <>
                <XCircle className="w-3 h-3" />
                <span>Cancelled</span>
              </>
            ) : delivered ? (
              <>
                <Check className="w-3 h-3" />
                <span>Completed</span>
              </>
            ) : (
              <>
                <span className="relative flex w-2 h-2">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-white opacity-75 animate-ping" />
                  <span className="relative inline-flex rounded-full w-2 h-2 bg-white" />
                </span>
                <span>Live tracking</span>
              </>
            )}
          </div>

          <div className="mt-3 flex items-center gap-3">
            <div className="fd-pop w-12 h-12 shrink-0 rounded-2xl bg-white/20 backdrop-blur-xs border border-white/30 flex items-center justify-center text-2xl shadow-inner">
              <span className={cancelled || delivered ? '' : 'fd-bob inline-block'}>{cancelled ? '😕' : STAGE_EMOJI[Math.min(stage, 5)]}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
              {cancelled ? 'This order was cancelled' : copy.title}
            </h2>
          </div>
          <p className="mt-1 text-sm text-white/85 max-w-md">
            {cancelled
              ? order.cancelReason || `${order.restaurantName} could not complete this order. You have not been charged for undelivered food.`
              : delivered
              ? `Delivered${order.timeline?.delivered ? ` at ${order.timeline.delivered}` : ''}. ${copy.subtitle}`
              : copy.subtitle}
          </p>
        </div>

        {!cancelled && !delivered && minsLeft != null && arrivalMs && (
          <div className="shrink-0 bg-white/15 backdrop-blur-xs border border-white/25 rounded-2xl px-5 py-3.5 text-center sm:text-right">
            <div className="text-[10px] font-bold uppercase tracking-widest text-white/80 flex items-center justify-center sm:justify-end gap-1">
              <Clock className="w-3 h-3" />
              <span>Estimated arrival</span>
            </div>
            <div className="text-3xl font-black leading-none mt-1.5 tabular-nums">{formatClock(arrivalMs)}</div>
            <div className="text-xs font-semibold text-white/85 mt-1">about {minsLeft} min</div>
          </div>
        )}
      </div>

      {/* Segmented progress */}
      {!cancelled && (
        <div className="relative mt-6">
          <div className="flex items-center gap-1.5" role="progressbar" aria-valuemin={0} aria-valuemax={5} aria-valuenow={stage}>
            {TRACK_STEPS.map((s, i) => (
              <div key={s.key} className="flex-1 h-1.5 rounded-full bg-white/25 overflow-hidden">
                <div
                  className={`h-full rounded-full bg-white transition-all duration-700 ${i === stage && !delivered ? 'animate-pulse' : ''}`}
                  style={{ width: i < stage || delivered ? '100%' : i === stage ? '55%' : '0%' }}
                />
              </div>
            ))}
          </div>
          <div className="hidden sm:flex mt-2 text-[10px] font-semibold text-white/80">
            {TRACK_STEPS.map((s, i) => (
              <span key={s.key} className={`flex-1 truncate pr-1 ${i === stage ? 'text-white font-extrabold' : ''}`}>
                {s.label}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ timeline */

const Timeline: React.FC<{ order: Order; stage: number }> = ({ order, stage }) => {
  const cancelled = order.status === 'cancelled';
  return (
    <div className={`${card} p-5 sm:p-6`}>
      <div className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-400 mb-5">Order progress</div>
      <ol>
        {TRACK_STEPS.map((s, i) => {
          const done = !cancelled && (i < stage || stage >= 5);
          const active = !cancelled && !done && i === stage;
          const time = i === 0 ? order.createdAt : s.timeKey ? order.timeline?.[s.timeKey] : '';
          const last = i === TRACK_STEPS.length - 1;
          return (
            <li key={s.key} className="flex gap-3.5">
              <div className="flex flex-col items-center">
                <div className="relative shrink-0">
                  {active && <span className="absolute inset-0 rounded-full bg-[#FF3B14]/40 animate-ping" aria-hidden="true" />}
                  <div
                    className={`relative w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-500 ${
                      done
                        ? 'bg-emerald-500 text-white shadow-[0_4px_10px_rgba(16,185,129,.35)]'
                        : active
                        ? 'bg-[#FF3B14] text-white ring-4 ring-orange-100 shadow-[0_6px_14px_rgba(255,59,20,.4)]'
                        : 'bg-neutral-100 text-neutral-400'
                    }`}
                  >
                    {done ? <Check className="w-4 h-4" /> : (() => { const I = STEP_ICON[i] || Check; return <I className="w-4 h-4" />; })()}
                  </div>
                </div>
                {!last && <div className={`w-0.5 flex-1 min-h-[22px] my-1 rounded-full transition-colors duration-700 ${done ? 'bg-emerald-400' : active ? 'bg-gradient-to-b from-[#FF3B14]/60 to-neutral-200' : 'bg-neutral-200'}`} />}
              </div>
              <div className={`flex-1 min-w-0 ${last ? '' : 'pb-4'}`}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className={`text-sm font-bold leading-tight ${active ? 'text-[#FF3B14]' : done ? 'text-neutral-900' : 'text-neutral-400'}`}>
                    {s.label}
                  </span>
                  <span className="text-[11px] font-semibold text-neutral-400 tabular-nums shrink-0">
                    {done || (active && i === 0) ? time || '' : active ? 'Now' : ''}
                  </span>
                </div>
                {(done || active) && <p className="text-xs text-neutral-500 mt-0.5">{s.hint}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

/* ------------------------------------------------------------------ restaurant chat */

const RestaurantChatCard: React.FC<{ order: Order; unread: number; onChat: () => void }> = ({ order, unread, onChat }) => {
  // open from the moment the order is placed until it is delivered or cancelled
  if (!order.restaurantId || order.status === 'cancelled' || order.status === 'delivered') return null;
  return (
    <div className={`${card} p-4 flex items-center justify-between gap-3`}>
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-2xl bg-orange-50 text-[#FF3B14] flex items-center justify-center shrink-0">
          <MessageSquare className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-bold text-neutral-900 truncate">Message {order.restaurantName}</div>
          <div className="text-xs text-neutral-500">Ask about your food or tell them something.</div>
        </div>
      </div>
      <button
        type="button"
        onClick={onChat}
        className="relative shrink-0 px-4 py-2 rounded-xl text-xs font-bold bg-neutral-900 hover:bg-neutral-800 text-white transition-colors cursor-pointer"
      >
        Chat
        {unread > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#FF3B14] text-white text-[10px] font-black flex items-center justify-center ring-2 ring-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
    </div>
  );
};

/* ------------------------------------------------------------------ rider */

const RiderCard: React.FC<{ order: Order; stage: number; unread: number; onChat: () => void }> = ({ order, stage, unread, onChat }) => {
  const cancelled = order.status === 'cancelled';
  if (cancelled) return null;
  const rider = order.rider;
  const delivered = stage >= 5;

  if (!rider) {
    return (
      <div className={`${card} p-5 flex items-center gap-3.5`}>
        <div className="w-12 h-12 rounded-2xl bg-orange-50 text-[#FF3B14] flex items-center justify-center shrink-0">
          <Loader2 className="w-5 h-5 animate-spin" />
        </div>
        <div>
          <div className="text-sm font-bold text-neutral-900">{stage === 0 ? 'Rider assigned after acceptance' : 'Finding your rider…'}</div>
          <div className="text-xs text-neutral-500 mt-0.5">
            {stage === 0 ? 'Once the restaurant accepts, nearby riders get the request.' : 'Nearby riders have been notified. This usually takes a minute or two.'}
          </div>
        </div>
      </div>
    );
  }

  const phone = (rider.phone || '').replace(/[^\d+]/g, '');
  return (
    <div className={`${card} p-5 space-y-4`}>
      <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-neutral-400">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
        <span>Your delivery rider</span>
      </div>
      <div className="flex items-center gap-3.5">
        {rider.photo && rider.photo.startsWith('data:image/') ? (
          <img loading="lazy" decoding="async" src={rider.photo} alt={rider.name} className="w-14 h-14 rounded-2xl object-cover border border-neutral-100 shrink-0" />
        ) : (
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-100 to-orange-50 text-[#FF3B14] flex items-center justify-center font-black text-xl shrink-0">
            {(rider.name || 'R').trim().charAt(0).toUpperCase()}
          </div>
        )}
        <div className="min-w-0">
          <div className="font-extrabold text-base text-neutral-900 truncate">{rider.name}</div>
          <div className="flex items-center gap-1.5 text-xs text-neutral-500 mt-0.5 min-w-0">
            <span className="font-bold text-amber-500 shrink-0">{rider.rating > 0 ? `★ ${rider.rating.toFixed(1)}` : 'New rider'}</span>
            <span>•</span>
            <span className="truncate capitalize">{rider.vehicle}</span>
          </div>
        </div>
      </div>
      {!delivered && (
        <div className="grid grid-cols-2 gap-2.5">
          <a
            href={phone ? `tel:${phone}` : undefined}
            aria-disabled={!phone}
            className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition-colors ${
              phone ? 'bg-[#FF3B14] hover:bg-[#e03410] text-white' : 'bg-neutral-100 text-neutral-400 pointer-events-none'
            }`}
          >
            <Phone className="w-4 h-4" />
            <span>Call rider</span>
          </a>
          <button
            type="button"
            onClick={onChat}
            className="relative flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold bg-neutral-900 hover:bg-neutral-800 text-white transition-colors cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Chat</span>
            {unread > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#FF3B14] text-white text-[10px] font-black flex items-center justify-center ring-2 ring-white">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </button>
        </div>
      )}
    </div>
  );
};

/** true on a desktop-size window (lg and up). Updates when the window is resized or rotated. */
function useIsDesktop(): boolean {
  const q = '(min-width: 1024px)';
  const [v, setV] = useState(() => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(q).matches : true));
  useEffect(() => {
    if (!window.matchMedia) return;
    const m = window.matchMedia(q);
    const on = () => setV(m.matches);
    on();
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return v;
}

/* ------------------------------------------------------------------ page */

export const OrderTrackingPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user, getOrderById } = useAuth();
  const navigate = useNavigate();

  const localOrder = id ? getOrderById(id) : undefined;

  // Order placed on another phone/browser: load it from the cloud (only if it is this customer's order)
  const [remote, setRemote] = useState<Order | null | undefined>(undefined);
  useEffect(() => {
    if (localOrder || !id || !user) return;
    setRemote(undefined);
    return subscribeOrderDoc(id, d => setRemote(d && d.customerId && d.customerId === user.id ? docToCustomerOrder(d) : null));
  }, [localOrder, id, user?.id]);

  const order = localOrder || remote || undefined;
  // the customer's own number is kept in a private document on new orders
  const ownPhone = useOrderPhone(order?.id, order?.deliveryAddress?.phone);
  const [sheetOpen, setSheetOpen] = useState(false);
  const isDesktop = useIsDesktop();

  // Chat with the rider: opens once a rider is assigned, closes when the order ends
  const [chatOpen, setChatOpen] = useState(false);
  const chatEnabled = !!order?.rider && order?.status !== 'cancelled';
  const chat = useOrderChat(order?.id, 'customer', chatEnabled, chatOpen);

  // Chat with the restaurant: open while the order is active
  const [restChatOpen, setRestChatOpen] = useState(false);
  const restChatEnabled = !!order?.restaurantId && order?.status !== 'cancelled' && order?.status !== 'delivered';
  const restChat = useOrderChat(order?.id, 'customer', restChatEnabled, restChatOpen, 'restaurant');

  // Clock tick for "updated x sec ago" and the minutes-left counter
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);

  const stage = order ? (order.status === 'delivered' ? 5 : order.stage ?? 0) : 0;

  const points = useMemo(() => (order ? { rest: restaurantPoint(order), cust: customerPoint(order) } : null), [order?.id, order?.restaurantLoc, order?.customerLoc, order?.restaurantArea]);

  // Real road route + travel time: rider -> you once the food is picked up, otherwise restaurant -> you
  const trackingLive = !!order && order.status !== 'cancelled' && stage < 5;
  const routeFrom = order && stage >= 3 && order.riderLocation ? order.riderLocation : points?.rest;
  const road = useRoadRoute(routeFrom, points?.cust, trackingLive && !!points);
  // On a phone, live tracking is a full-screen map with a bottom sheet
  const phoneLive = trackingLive && !isDesktop;
  useEffect(() => {
    if (!phoneLive) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [phoneLive]);

  // ETA is recalculated only when something real changes (step, rider moved ~100 m), so the clock time stays stable.
  const loc = order?.riderLocation;
  const etaKey = `${order?.id}|${order?.status}|${stage}|${loc ? `${loc.lat.toFixed(3)},${loc.lng.toFixed(3)}` : ''}|${road ? Math.round(road.durationMin) : ''}`;
  const [arrivalMs, setArrivalMs] = useState<number | null>(null);
  useEffect(() => {
    if (!order) return;
    const m = etaMinutes(order);
    // On the road to you: trust the real route time (+2 min to find the door)
    const roadM = road && stage >= 3 && loc ? Math.round(road.durationMin) + 2 : null;
    setArrivalMs(m == null ? null : Date.now() + (roadM ?? m) * 60000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [etaKey]);

  // Tell the customer (buzz + banner) the moment the rider is at the door
  const arrivedAtDoor = (order as any)?.deliveryStatus === 'ARRIVED_AT_CUSTOMER' && stage < 5;
  useEffect(() => {
    if (arrivedAtDoor) {
      try { navigator.vibrate?.([250, 120, 250, 120, 400]); } catch { /* not supported */ }
    }
  }, [arrivedAtDoor]);

  if (!order || !points) {
    if (!localOrder && remote === undefined && user) {
      return (
        <AccountLayout>
          <div className="flex items-center justify-center gap-2 py-24 text-sm text-neutral-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading your order…</span>
          </div>
        </AccountLayout>
      );
    }
    return (
      <AccountLayout>
        <EmptyState
          type="error"
          title="Order not found"
          description="We couldn't find tracking details for this order on your account."
          actionText="Back to My Orders"
          onAction={() => navigate('/account/orders')}
        />
      </AccountLayout>
    );
  }

  const cancelled = order.status === 'cancelled';
  const delivered = stage >= 5 && !cancelled;
  const showMap = !cancelled && !delivered;

  const riderKm = order.riderLocation ? roadKm(order.riderLocation, points.cust) : null;
  const routePts =
    stage >= 3 && order.riderLocation ? [order.riderLocation, points.cust] : [points.rest, points.cust];
  const roadFromRider = !!road && stage >= 3 && !!order.riderLocation;

  const mapChip = order.riderLocation
    ? { text: `${roadFromRider ? `${road!.distanceKm} km away · ` : ''}Updated ${ago(order.riderLocation.updatedAt || now, now)}`, live: true }
    : order.rider
    ? { text: 'Waiting for the rider’s live location…', live: false }
    : { text: 'Rider will appear on the map once assigned', live: false };

  const itemCount = order.items.reduce((s, i) => s + i.quantity, 0);
  const addr = order.deliveryAddress;

  const deliveryCard = (
            <div className={`${card} p-5 space-y-4`}>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-400">Delivery details</div>
              <div className="flex gap-3">
                <div className="w-9 h-9 rounded-xl bg-neutral-900 text-white flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div className="min-w-0 text-sm">
                  <div className="font-bold text-neutral-900">{addr.customerName}</div>
                  <div className="text-neutral-600 text-xs mt-0.5 break-words">
                    {addr.address}
                    {addr.area ? `, ${addr.area}` : ''}
                  </div>
                  {ownPhone && <div className="text-neutral-500 text-xs mt-0.5">{ownPhone}</div>}
                  {addr.instructions && (
                    <div className="mt-2 text-[11px] text-neutral-600 bg-neutral-50 border border-neutral-100 rounded-lg px-2.5 py-1.5">
                      “{addr.instructions}”
                    </div>
                  )}
                </div>
              </div>

              {order.paymentMethod === 'cod' ? (
                <div className="flex items-center gap-3 bg-amber-50 border border-amber-200/80 rounded-2xl px-3.5 py-3">
                  <Wallet className="w-4 h-4 text-amber-600 shrink-0" />
                  <div className="text-xs text-amber-900">
                    {delivered ? 'Paid in cash on delivery' : <>Pay <strong>৳{order.total}</strong> in cash to the rider</>}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200/80 rounded-2xl px-3.5 py-3">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div className="text-xs text-emerald-900 font-semibold">Paid online — nothing to pay at the door</div>
                </div>
              )}
            </div>
  );

  const receiptCard = (
            <div className={`${card} p-5 space-y-3`}>
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-neutral-400">
                <ReceiptText className="w-3.5 h-3.5" />
                <span>Order summary</span>
              </div>
              <ul className="divide-y divide-neutral-100">
                {order.items.map((ci, idx) => (
                  <li key={`${ci.item.id}-${idx}`} className="flex items-center gap-3 py-2.5">
                    {ci.item.image ? (
                      <img src={ci.item.image} alt="" className="w-11 h-11 rounded-xl object-cover bg-neutral-100 shrink-0" loading="lazy" />
                    ) : (
                      <div className="w-11 h-11 rounded-xl bg-neutral-100 shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-neutral-900 truncate">{ci.item.name}</div>
                      <div className="text-[11px] text-neutral-500">
                        {ci.item.variantLabel ? `${ci.item.variantLabel} · ` : ''}Qty {ci.quantity}
                      </div>
                    </div>
                    <div className="text-sm font-bold text-neutral-900 tabular-nums">৳{ci.item.price * ci.quantity}</div>
                  </li>
                ))}
              </ul>
              <div className="pt-2 border-t border-neutral-100 space-y-1.5 text-xs text-neutral-600">
                <div className="flex justify-between"><span>Subtotal</span><span className="tabular-nums">৳{order.subtotal}</span></div>
                <div className="flex justify-between"><span>Delivery fee</span><span className="tabular-nums">{order.deliveryFee > 0 ? `৳${order.deliveryFee}` : 'Free'}</span></div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-semibold"><span>Discount</span><span className="tabular-nums">−৳{order.discount}</span></div>
                )}
                <div className="flex justify-between pt-2 border-t border-neutral-100 text-sm font-extrabold text-neutral-900">
                  <span>Total</span>
                  <span className="text-[#FF3B14] tabular-nums">৳{order.total}</span>
                </div>
              </div>
            </div>
  );

  const minsLeft = arrivalMs ? Math.max(1, Math.round((arrivalMs - now) / 60000)) : null;
  const stepCopy = stageCopy(stage, !!order.rider);
  const mapMarkers = [
    { ...points.rest, label: order.restaurantName, kind: 'restaurant' as const },
    ...(order.riderLocation
      ? [{ ...order.riderLocation, label: stage >= 3 && minsLeft != null ? `${minsLeft} min` : 'Rider', kind: 'rider' as const }]
      : []),
    { ...points.cust, label: 'Your address', kind: 'customer' as const },
  ];

  const phoneTracker = (
    <div className="fixed inset-0 z-[60] bg-neutral-100">
      <div className="absolute inset-0" style={{ zIndex: 0 }}>
        <LeafletMap
          markers={mapMarkers}
          route={road?.points ?? routePts}
          routeStyle={road ? 'road' : 'dashed'}
          bottomInset={Math.round((typeof window !== 'undefined' ? window.innerHeight : 800) * 0.47)}
          controlsPosition="top"
          zoomControl={false}
        />
      </div>

      <div
        className="absolute z-10 left-3 right-3 flex items-start justify-between gap-2 pointer-events-none"
        style={{ top: 'calc(var(--sat, env(safe-area-inset-top, 0px)) + 12px)' }}
      >
        <button
          type="button"
          onClick={() => navigate('/account/orders')}
          aria-label="Back to my orders"
          className="pointer-events-auto w-10 h-10 rounded-full bg-white shadow-lg border border-neutral-200 flex items-center justify-center"
        >
          <ArrowLeft className="w-5 h-5 text-neutral-900" />
        </button>
        <span
          className={`inline-flex items-center gap-1.5 text-[11px] font-bold rounded-full px-3 py-2 bg-white shadow-lg border border-neutral-200 ${
            mapChip.live ? 'text-emerald-700' : 'text-neutral-600'
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${mapChip.live ? 'bg-emerald-500 animate-pulse' : 'bg-neutral-400'}`} />
          {mapChip.text}
        </span>
      </div>

      <div
        className="absolute z-10 left-0 right-0 bottom-0 bg-white rounded-t-3xl shadow-[0_-10px_30px_rgba(0,0,0,.18)] flex flex-col transition-[max-height] duration-300"
        style={{ maxHeight: sheetOpen ? '80%' : '47%' }}
      >
        <button
          type="button"
          onClick={() => setSheetOpen(v => !v)}
          aria-label={sheetOpen ? 'Show less' : 'Show more'}
          aria-expanded={sheetOpen}
          className="pt-2.5 pb-2 flex justify-center shrink-0"
        >
          <span className="w-10 h-1.5 rounded-full bg-neutral-300" />
        </button>

        <div
          className="px-4 overflow-y-auto overscroll-contain space-y-4"
          style={{ paddingBottom: 'calc(var(--sab, env(safe-area-inset-bottom, 0px)) + 16px)' }}
        >
          {arrivedAtDoor && (
            <div className="rounded-2xl bg-emerald-500 text-white px-4 py-3 flex items-center gap-3 animate-pulse">
              <span className="text-2xl">🛵</span>
              <div>
                <div className="font-extrabold text-sm">Your rider has arrived!</div>
                <div className="text-[11px] text-emerald-50">Please come out to collect your order.</div>
              </div>
            </div>
          )}

          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-400">Estimated arrival</div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-4xl font-black text-neutral-900 tabular-nums leading-none">{minsLeft ?? '--'}</span>
                <span className="text-sm font-bold text-neutral-500">min</span>
              </div>
              {arrivalMs && <div className="text-[11px] font-semibold text-neutral-500 mt-1">Arrives by {formatClock(arrivalMs)}</div>}
            </div>
            <div className="text-right min-w-0">
              <div className="text-sm font-extrabold text-neutral-900 leading-tight">{stepCopy.title}</div>
              <div className="text-[11px] text-neutral-500 mt-0.5 line-clamp-2">{stepCopy.subtitle}</div>
            </div>
          </div>

          <div className="flex items-center gap-1.5" role="progressbar" aria-valuemin={0} aria-valuemax={5} aria-valuenow={stage}>
            {TRACK_STEPS.map((st, i) => (
              <div key={st.key} className="flex-1 h-1.5 rounded-full bg-neutral-200 overflow-hidden">
                <div
                  className={`h-full rounded-full bg-[#FF3B14] transition-all duration-700 ${i === stage ? 'animate-pulse' : ''}`}
                  style={{ width: i < stage ? '100%' : i === stage ? '55%' : '0%' }}
                />
              </div>
            ))}
          </div>

          {!order.rider && <RestaurantChatCard order={order} unread={restChat.unread} onChat={() => setRestChatOpen(true)} />}
          <RiderCard order={order} stage={stage} unread={chat.unread} onChat={() => setChatOpen(true)} />

          {!sheetOpen && (
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-neutral-100 text-xs font-extrabold text-neutral-800"
            >
              <ChevronUp className="w-4 h-4" /> Order details · ৳{order.total}
            </button>
          )}

          {sheetOpen && (
            <>
              {order.rider && <RestaurantChatCard order={order} unread={restChat.unread} onChat={() => setRestChatOpen(true)} />}
              <Timeline order={order} stage={stage} />
              {deliveryCard}
              {receiptCard}
            </>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <AccountLayout>
      {phoneLive && phoneTracker}
      <div className={phoneLive ? 'hidden' : 'space-y-5'}>
        {/* Header */}
        <div>
          <div className={`items-center gap-1.5 text-xs text-neutral-400 font-medium mb-1 ${IS_APP ? 'hidden' : 'flex'}`}>
            <Link to="/account/orders" className="hover:text-neutral-900 transition-colors">
              My Orders
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span>Tracking</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111418] tracking-tight">Order #{order.id}</h1>
            <span className="text-xs font-bold text-neutral-500 bg-neutral-100 rounded-full px-2.5 py-1">
              {itemCount} {itemCount === 1 ? 'item' : 'items'} · ৳{order.total}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-neutral-500 mt-1 flex items-center gap-1.5 flex-wrap">
            <Store className="w-3.5 h-3.5" />
            <strong className="text-neutral-700">{order.restaurantName}</strong>
            <span>→</span>
            <Home className="w-3.5 h-3.5" />
            <strong className="text-neutral-700">{addr.area}</strong>
          </p>
        </div>

        {arrivedAtDoor && (
          <div className="rounded-3xl bg-emerald-500 text-white px-5 py-4 shadow-lg flex items-center gap-3 animate-pulse">
            <span className="text-3xl">🛵</span>
            <div>
              <div className="font-extrabold text-base">Your rider has arrived!</div>
              <div className="text-xs text-emerald-50">Please come out to collect your order.</div>
            </div>
          </div>
        )}

        <HeroStatus order={order} stage={stage} arrivalMs={arrivalMs} now={now} />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: map + timeline */}
          <div className="lg:col-span-7 space-y-5">
            {showMap && !phoneLive && (
              <div className="rounded-3xl overflow-hidden border border-neutral-200/90 shadow-xs bg-white">
                <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100">
                  <div className="flex items-center gap-2 text-sm font-bold text-neutral-900">
                    <Navigation className="w-4 h-4 text-[#FF3B14]" />
                    <span>Live map</span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 text-[11px] font-semibold rounded-full px-2.5 py-1 ${
                      mapChip.live ? 'bg-emerald-50 text-emerald-700' : 'bg-neutral-100 text-neutral-500'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${mapChip.live ? 'bg-emerald-500 animate-pulse' : 'bg-neutral-400'}`} />
                    {mapChip.text}
                  </span>
                </div>
                <div className={`relative bg-neutral-100 ${IS_APP ? 'h-[44vh] min-h-[280px]' : 'h-[300px] sm:h-[380px]'}`}>
                  <LeafletMap markers={mapMarkers} route={road?.points ?? routePts} routeStyle={road ? 'road' : 'dashed'} />
                </div>
                <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-500 border-t border-neutral-100">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1">🍔 Restaurant</span>
                    <span className="flex items-center gap-1">🛵 Rider</span>
                    <span className="flex items-center gap-1">📍 You</span>
                  </div>
                  {riderKm != null && stage >= 3 && (
                    <span className="font-bold text-neutral-700">~{riderKm.toFixed(1)} km away</span>
                  )}
                </div>
              </div>
            )}

            {/* Rider card shows here on phones, in the right column on desktop */}
            <div className="lg:hidden space-y-5">
              <RestaurantChatCard order={order} unread={restChat.unread} onChat={() => setRestChatOpen(true)} />
              <RiderCard order={order} stage={stage} unread={chat.unread} onChat={() => setChatOpen(true)} />
            </div>

            {delivered && (
              <div className="lg:hidden space-y-5">
                <RateRestaurantCard order={order} />
                <RateRiderCard order={order} />
              </div>
            )}

            <Timeline order={order} stage={stage} />
          </div>

          {/* Right: rider, delivery details, receipt */}
          <div className="lg:col-span-5 space-y-5">
            <div className="hidden lg:block space-y-5">
              <RestaurantChatCard order={order} unread={restChat.unread} onChat={() => setRestChatOpen(true)} />
              <RiderCard order={order} stage={stage} unread={chat.unread} onChat={() => setChatOpen(true)} />
              {delivered && <RateRestaurantCard order={order} />}
              {delivered && <RateRiderCard order={order} />}
            </div>

            {cancelled && (
              <div className={`${card} p-5 flex items-center justify-between gap-3`}>
                <div className="text-sm font-bold text-neutral-900">Still hungry?</div>
                <Link
                  to={order.restaurantId ? `/restaurants/${order.restaurantId}` : '/restaurants'}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white text-xs font-bold"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Order again</span>
                </Link>
              </div>
            )}

            {deliveryCard}

            {receiptCard}
          </div>
        </div>
      </div>

      {order.rider && (
        <OrderChatPanel
          open={chatOpen}
          onClose={() => setChatOpen(false)}
          orderId={order.id}
          role="customer"
          myName={addr.customerName || user?.name || 'Customer'}
          otherName={order.rider.name}
          otherSubtitle="Your delivery rider · Foodio verified"
          messages={chat.messages}
          loadError={chat.error}
          theme="light"
          closedReason={delivered ? 'This delivery is complete, so the chat is closed.' : cancelled ? 'This order was cancelled.' : undefined}
        />
      )}
      {order.restaurantId && (
        <OrderChatPanel
          open={restChatOpen}
          onClose={() => setRestChatOpen(false)}
          orderId={order.id}
          role="customer"
          thread="restaurant"
          myName={addr.customerName || user?.name || 'Customer'}
          otherName={order.restaurantName}
          otherSubtitle="The restaurant preparing your order"
          messages={restChat.messages}
          loadError={restChat.error}
          theme="light"
          quickReplies={CUSTOMER_TO_RESTAURANT_QUICK_REPLIES}
          closedReason={delivered ? 'This order was delivered, so the chat is closed.' : cancelled ? 'This order was cancelled.' : undefined}
        />
      )}
    </AccountLayout>
  );
};
