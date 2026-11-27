import React, { useState } from 'react';
import { useAdmin } from '../../context/AdminContext';
import {
  X,
  AlertTriangle,
  Bike,
  Sparkles,
  ShoppingBag,
  RefreshCw,
  CheckCircle2,
  Navigation,
  Check,
  ChevronRight,
} from 'lucide-react';

/* ================= CONFIRM MODAL ================= */
interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  confirmVariant?: 'danger' | 'primary' | 'warning';
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm Action',
  confirmVariant = 'danger',
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-rose-400 font-bold text-sm">
            <AlertTriangle className="w-4 h-4" />
            <h4 className="text-white">{title}</h4>
          </div>
          <button type="button" onClick={onCancel} className="text-neutral-500 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-neutral-400 leading-relaxed">{message}</p>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-neutral-800">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs font-bold text-neutral-400 hover:text-white rounded-xl bg-neutral-800 hover:bg-neutral-750 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 text-xs font-bold text-white rounded-xl transition-colors cursor-pointer shadow-md ${
              confirmVariant === 'danger'
                ? 'bg-rose-600 hover:bg-rose-500'
                : confirmVariant === 'warning'
                ? 'bg-amber-600 hover:bg-amber-500'
                : 'bg-[#FF3B14] hover:bg-[#e03410]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ================= REJECT REASON MODAL ================= */
interface RejectReasonModalProps {
  isOpen: boolean;
  title: string;
  entityName: string;
  onReject: (reason: string) => void;
  onCancel: () => void;
}

export const RejectReasonModal: React.FC<RejectReasonModalProps> = ({
  isOpen,
  title,
  entityName,
  onReject,
  onCancel,
}) => {
  const [reason, setReason] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;
    onReject(reason);
    setReason('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-bold text-white">{title}</h4>
          <button type="button" onClick={onCancel} className="text-neutral-500 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-neutral-400">
          Provide a clear, formal explanation for rejecting <strong className="text-white">{entityName}</strong>:
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <textarea
            required
            rows={3}
            placeholder="e.g. Invalid trade license expiration date, unclear NID scan, or failed background check..."
            value={reason}
            onChange={e => setReason(e.target.value)}
            className="w-full p-3 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-rose-500"
          />

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-xs font-bold text-neutral-400 hover:text-white rounded-xl bg-neutral-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!reason.trim()}
              className="px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white rounded-xl cursor-pointer"
            >
              Confirm Rejection
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ================= ASSIGN RIDER MODAL ================= */
interface AssignRiderModalProps {
  isOpen: boolean;
  orderNumber: string;
  orderArea?: string;
  onAssign: (riderId: string) => void;
  onCancel: () => void;
}

export const AssignRiderModal: React.FC<AssignRiderModalProps> = ({
  isOpen,
  orderNumber,
  orderArea = 'Dhaka',
  onAssign,
  onCancel,
}) => {
  const { riders } = useAdmin();
  const [selectedRiderId, setSelectedRiderId] = useState<string>('');

  if (!isOpen) return null;

  const onlineRiders = riders.filter(r => r.status === 'Online' || r.status === 'On Delivery');

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl animate-in fade-in zoom-in-95 duration-150 max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between pb-2 border-b border-neutral-800">
          <div>
            <h4 className="text-sm font-bold text-white">Manual Fleet Dispatch</h4>
            <p className="text-xs text-neutral-400">
              Assign a rider to Order <span className="font-mono text-orange-400">{orderNumber}</span> ({orderArea})
            </p>
          </div>
          <button type="button" onClick={onCancel} className="text-neutral-500 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {onlineRiders.length === 0 ? (
            <div className="p-8 text-center text-xs text-neutral-500">
              No online fleet riders found currently.
            </div>
          ) : (
            onlineRiders.map(r => {
              const isSelected = selectedRiderId === r.id;
              return (
                <div
                  key={r.id}
                  onClick={() => setSelectedRiderId(r.id)}
                  className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'bg-[#FF3B14]/15 border-[#FF3B14] shadow-md shadow-[#FF3B14]/20'
                      : 'bg-neutral-950 border-neutral-800 hover:border-neutral-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-neutral-900 border border-neutral-800 flex items-center justify-center text-emerald-400 shrink-0">
                      <Bike className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-bold text-white">{r.name}</p>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-neutral-800 text-neutral-400 capitalize">
                          {r.vehicleType}
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-400 mt-0.5">
                        Rating: ★ {r.rating} • {r.completedDeliveries} trips completed
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        r.status === 'Online'
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                      }`}
                    >
                      {r.status}
                    </span>
                    <input
                      type="radio"
                      name="selectedRider"
                      checked={isSelected}
                      onChange={() => setSelectedRiderId(r.id)}
                      className="accent-[#FF3B14]"
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="pt-3 border-t border-neutral-800 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs font-bold text-neutral-400 hover:text-white rounded-xl bg-neutral-800"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!selectedRiderId}
            onClick={() => {
              if (selectedRiderId) {
                onAssign(selectedRiderId);
                onCancel();
              }
            }}
            className="px-4 py-2 text-xs font-bold bg-[#FF3B14] hover:bg-[#e03410] disabled:opacity-50 text-white rounded-xl cursor-pointer"
          >
            Confirm Assignment
          </button>
        </div>
      </div>
    </div>
  );
};

/* ================= DEMO OPERATIONS SIMULATOR MODAL ================= */
interface DemoSimulatorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DemoSimulatorModal: React.FC<DemoSimulatorModalProps> = ({ isOpen, onClose }) => {
  const {
    orders,
    simulateNewOrder,
    simulateAdvanceWorkflow,
    simulateResetDemo,
  } = useAdmin();

  const [activeTab, setActiveTab] = useState<'simulate' | 'reset'>('simulate');
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setSuccessBanner(msg);
    setTimeout(() => setSuccessBanner(null), 2500);
  };

  const pendingOrActiveOrders = orders.filter(
    o => o.status !== 'DELIVERED' && o.status !== 'CANCELLED'
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-orange-500/20 text-[#FF3B14] flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white">Operations Sandbox Simulator</h3>
              <p className="text-[11px] text-neutral-400">Trigger live marketplace events and order lifecycles</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="text-neutral-500 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {successBanner && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-emerald-400 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successBanner}</span>
          </div>
        )}

        <div className="flex items-center gap-2 border-b border-neutral-800 pb-2 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('simulate')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-colors cursor-pointer ${
              activeTab === 'simulate' ? 'bg-[#FF3B14] text-white' : 'text-neutral-400 hover:text-white'
            }`}
          >
            Order Lifecycle Workflow
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reset')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-colors cursor-pointer ${
              activeTab === 'reset' ? 'bg-[#FF3B14] text-white' : 'text-neutral-400 hover:text-white'
            }`}
          >
            Database Reset
          </button>
        </div>

        {activeTab === 'simulate' ? (
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
            {/* Quick Action: New Order */}
            <div className="p-4 bg-neutral-950 rounded-2xl border border-neutral-800 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-white flex items-center gap-1.5">
                    <ShoppingBag className="w-4 h-4 text-[#FF3B14]" />
                    <span>Inject New Incoming Order</span>
                  </h4>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    Simulates a customer in Bangladesh checking out food from a restaurant.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    simulateNewOrder();
                    showToast('New simulated order generated and added to Orders pipeline!');
                  }}
                  className="px-3.5 py-2 bg-gradient-to-r from-orange-500 to-[#FF3B14] hover:from-orange-600 hover:to-red-600 text-white font-bold rounded-xl shrink-0 cursor-pointer shadow-md"
                >
                  + Trigger Order
                </button>
              </div>
            </div>

            {/* Advance Active Orders */}
            <div className="space-y-2">
              <p className="font-bold text-neutral-400 uppercase tracking-wider text-[10px]">
                Advance In-Progress Orders ({pendingOrActiveOrders.length})
              </p>

              {pendingOrActiveOrders.length === 0 ? (
                <div className="p-6 text-center text-neutral-500 bg-neutral-950 rounded-2xl border border-neutral-800">
                  No pending orders right now. Click "Trigger Order" above to create one!
                </div>
              ) : (
                pendingOrActiveOrders.map(ord => (
                  <div
                    key={ord.id}
                    className="p-3 bg-neutral-950 rounded-2xl border border-neutral-800 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white">{ord.orderNumber}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 font-bold uppercase">
                          {ord.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-400 mt-0.5">
                        {ord.restaurant.name} &rarr; {ord.customer.name} (৳{ord.total})
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        simulateAdvanceWorkflow(ord.id);
                        showToast(`Advanced Order ${ord.orderNumber} to next status!`);
                      }}
                      className="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-750 text-white font-bold rounded-xl text-xs flex items-center gap-1 shrink-0 cursor-pointer border border-neutral-700"
                    >
                      <span>Advance</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="p-6 text-center space-y-4 bg-neutral-950 rounded-2xl border border-neutral-800 text-xs">
            <RefreshCw className="w-8 h-8 text-neutral-500 mx-auto" />
            <div>
              <h4 className="text-sm font-bold text-white">Reset Sandbox Baseline</h4>
              <p className="text-neutral-400 mt-1 max-w-sm mx-auto">
                Restore all 25 customers, 15 restaurants, 15 riders, 30 orders, 15 deliveries, and settlements to their default demonstration states.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                simulateResetDemo();
                showToast('All admin datasets restored to factory demonstration baseline!');
              }}
              className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl cursor-pointer shadow-md"
            >
              Reset All Sandbox Data
            </button>
          </div>
        )}

        <div className="pt-3 border-t border-neutral-800 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-white rounded-xl bg-neutral-800 hover:bg-neutral-750"
          >
            Close Sandbox
          </button>
        </div>
      </div>
    </div>
  );
};
