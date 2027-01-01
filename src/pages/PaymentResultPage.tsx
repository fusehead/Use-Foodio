import { IS_APP } from '../appMode';
import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle, Loader2, Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { getPaymentStatus, PayStatus } from '../services/onlinePay';
import { Order } from '../types';

/** Where EPS sends the customer back to. The server checks the payment with EPS; this page only shows the answer. */
export const PaymentResultPage: React.FC = () => {
  const [params] = useSearchParams();
  const txn = (params.get('txn') || '').replace(/\D/g, '');
  const navigate = useNavigate();
  const { addOrder, orders } = useAuth();
  const { clearCart } = useCart();
  const [result, setResult] = useState<PayStatus | null>(null);
  const [slow, setSlow] = useState(false);
  const handled = useRef(false);

  useEffect(() => {
    if (!txn) return;
    let stop = false;
    const started = Date.now();
    const tick = async () => {
      if (stop) return;
      const s = await getPaymentStatus(txn);
      if (stop) return;
      if (s) setResult(s);
      const done = s && !['pending', 'settling'].includes(s.status);
      if (done) return;
      if (Date.now() - started > (IS_APP ? 600000 : 120000)) { setSlow(true); return; }
      setTimeout(tick, 3000);
    };
    tick();
    return () => { stop = true; };
  }, [txn]);

  // Paid: put the order in the customer's list (once) and empty the cart.
  useEffect(() => {
    if (!result || result.status !== 'paid' || !result.order || handled.current) return;
    handled.current = true;
    const o = result.order;
    if (!orders.some(x => x.id === o.id)) {
      const order: Order = {
        id: o.id,
        restaurantId: o.restaurantId,
        restaurantName: o.restaurantName,
        restaurantImage: o.restaurantImage || '',
        items: o.items,
        subtotal: o.subtotal,
        deliveryFee: o.deliveryFee,
        discount: o.discount || 0,
        total: o.total,
        status: 'preparing',
        paymentMethod: 'online',
        deliveryAddress: o.deliveryAddress,
        createdAt: 'Just now',
        estimatedDeliveryTime: '25-35 min',
      };
      addOrder(order);
    }
    clearCart();
  }, [result, orders, addOrder, clearCart]);

  const status = result?.status;
  const waiting = !status || status === 'pending' || status === 'settling';

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md bg-white rounded-3xl border border-neutral-200 shadow-xs p-8 text-center space-y-5">
        {status === 'paid' ? (
          <>
            <CheckCircle2 className="w-14 h-14 text-green-500 mx-auto" />
            <h1 className="text-xl font-extrabold text-neutral-900">Payment received</h1>
            <p className="text-sm text-neutral-600">Your order {result?.orderId} was sent to the restaurant. Total paid: ৳{result?.total}.</p>
            <div className="flex flex-col gap-2">
              <button onClick={() => navigate(`/account/orders/${result?.orderId}/track`)} className="w-full py-3 rounded-2xl bg-[#FF3B14] text-white font-bold text-sm">Track my order</button>
              <button onClick={() => navigate('/')} className="w-full py-3 rounded-2xl border border-neutral-200 text-neutral-700 font-bold text-sm">Back to home</button>
            </div>
          </>
        ) : status === 'failed' || status === 'cancelled' || status === 'expired' ? (
          <>
            <XCircle className="w-14 h-14 text-red-500 mx-auto" />
            <h1 className="text-xl font-extrabold text-neutral-900">{status === 'cancelled' ? 'Payment cancelled' : 'Payment not completed'}</h1>
            <p className="text-sm text-neutral-600">No order was placed and nothing was charged. Your cart is still saved, so you can try again or choose Cash on Delivery.</p>
            <button onClick={() => navigate('/checkout')} className="w-full py-3 rounded-2xl bg-[#FF3B14] text-white font-bold text-sm">Back to checkout</button>
          </>
        ) : status === 'review' ? (
          <>
            <Clock className="w-14 h-14 text-amber-500 mx-auto" />
            <h1 className="text-xl font-extrabold text-neutral-900">We are checking your payment</h1>
            <p className="text-sm text-neutral-600">Your payment needs a quick manual check by our team. Please contact Foodio Support with this reference: {txn}.</p>
            <button onClick={() => navigate('/')} className="w-full py-3 rounded-2xl border border-neutral-200 text-neutral-700 font-bold text-sm">Back to home</button>
          </>
        ) : waiting && !slow ? (
          <>
            <Loader2 className="w-12 h-12 text-[#FF3B14] mx-auto animate-spin" />
            <h1 className="text-lg font-extrabold text-neutral-900">Confirming your payment…</h1>
            <p className="text-sm text-neutral-600">{IS_APP ? 'Finish paying in the browser, then come back to this app.' : 'Please do not close this page.'}</p>
          </>
        ) : (
          <>
            <Clock className="w-14 h-14 text-amber-500 mx-auto" />
            <h1 className="text-xl font-extrabold text-neutral-900">Still confirming</h1>
            <p className="text-sm text-neutral-600">We have not heard back from the bank yet. If money was taken, your order will appear in My Orders within a few minutes. If not, nothing was charged.</p>
            <div className="flex flex-col gap-2">
              <button onClick={() => navigate('/account/orders')} className="w-full py-3 rounded-2xl bg-[#FF3B14] text-white font-bold text-sm">Go to My Orders</button>
              <button onClick={() => window.location.reload()} className="w-full py-3 rounded-2xl border border-neutral-200 text-neutral-700 font-bold text-sm">Check again</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default PaymentResultPage;
