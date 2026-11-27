import React from 'react';
import { SearchX, AlertTriangle, Utensils, RefreshCw } from 'lucide-react';
import { Button } from './Button';

interface EmptyStateProps {
  type?: 'search' | 'filter' | 'cart' | 'error';
  title?: string;
  description?: string;
  actionText?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  type = 'filter',
  title,
  description,
  actionText,
  onAction,
}) => {
  const configs = {
    filter: {
      icon: <Utensils className="w-10 h-10 text-neutral-400" />,
      title: title || 'No restaurants match your filters.',
      description: description || 'Try clearing some filters or changing your location.',
      action: actionText || 'Clear Filters',
    },
    search: {
      icon: <SearchX className="w-10 h-10 text-neutral-400" />,
      title: title || "We couldn't find what you're looking for.",
      description: description || 'Try checking for typos or searching for a different dish or cuisine.',
      action: actionText || 'Reset Search',
    },
    cart: {
      icon: <Utensils className="w-10 h-10 text-neutral-400" />,
      title: title || 'Your Foodio cart is empty.',
      description: description || 'Add dishes from top Bangladesh restaurants to start an order.',
      action: actionText || 'Browse Restaurants',
    },
    error: {
      icon: <AlertTriangle className="w-10 h-10 text-amber-500" />,
      title: title || 'Something went wrong.',
      description: description || "We couldn't load this information right now.",
      action: actionText || 'Try Again',
    },
  };

  const current = configs[type];

  return (
    <div className="text-center py-16 px-4 bg-white rounded-2xl border border-dashed border-neutral-200 max-w-lg mx-auto my-6">
      <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-neutral-50 flex items-center justify-center border border-neutral-100">
        {current.icon}
      </div>
      <h3 className="text-base sm:text-lg font-bold text-neutral-900">{current.title}</h3>
      <p className="mt-1.5 text-xs sm:text-sm text-neutral-500 leading-relaxed max-w-xs mx-auto">
        {current.description}
      </p>
      {onAction && (
        <div className="mt-5">
          <Button variant="outline" size="sm" onClick={onAction}>
            {type === 'error' && <RefreshCw className="w-3.5 h-3.5 mr-1" />}
            {current.action}
          </Button>
        </div>
      )}
    </div>
  );
};
