import React from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { useCart } from '../../context/CartContext';
import { AlertCircle } from 'lucide-react';

export const CartConflictModal: React.FC = () => {
  const { conflictItem, resolveConflict, currentRestaurantName } = useCart();

  if (!conflictItem) return null;

  const targetName = conflictItem.restaurant?.name || conflictItem.item.restaurantName;

  return (
    <Modal
      isOpen={!!conflictItem}
      onClose={() => resolveConflict(false)}
      title="Create New Cart?"
      subtitle="Orders can only be placed from one restaurant at a time."
      maxWidth="sm"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 p-3.5 bg-amber-50 border border-amber-200/80 rounded-xl text-xs text-amber-900 leading-relaxed">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <span>
            Your cart currently contains dishes from <strong>{currentRestaurantName}</strong>.
            Do you want to discard your current cart and start a fresh order from{' '}
            <strong>{targetName}</strong>?
          </span>
        </div>

        <div className="pt-2 flex items-center justify-end gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => resolveConflict(false)}
          >
            Keep Current Cart
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => resolveConflict(true)}
          >
            Start New Cart
          </Button>
        </div>
      </div>
    </Modal>
  );
};
