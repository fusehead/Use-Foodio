import React from 'react';

export const RestaurantCardSkeleton: React.FC = () => {
  return (
    <div className="bg-white rounded-2xl border border-neutral-100 overflow-hidden shadow-xs animate-pulse">
      <div className="h-48 bg-neutral-200" />
      <div className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="h-5 bg-neutral-200 rounded w-2/3" />
          <div className="h-4 bg-neutral-200 rounded w-10" />
        </div>
        <div className="h-3.5 bg-neutral-200 rounded w-1/2" />
        <div className="h-3 bg-neutral-200 rounded w-3/4" />
        <div className="pt-3 border-t border-neutral-100 flex items-center justify-between">
          <div className="h-3.5 bg-neutral-200 rounded w-24" />
          <div className="h-3.5 bg-neutral-200 rounded w-16" />
        </div>
      </div>
    </div>
  );
};

export const FoodItemSkeleton: React.FC = () => {
  return (
    <div className="bg-white rounded-2xl border border-neutral-100 p-4 flex gap-4 animate-pulse">
      <div className="w-24 h-24 bg-neutral-200 rounded-xl shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-4 bg-neutral-200 rounded w-3/4" />
        <div className="h-3 bg-neutral-200 rounded w-full" />
        <div className="h-3 bg-neutral-200 rounded w-2/3" />
        <div className="flex justify-between items-center pt-2">
          <div className="h-4 bg-neutral-200 rounded w-14" />
          <div className="h-8 bg-neutral-200 rounded-xl w-16" />
        </div>
      </div>
    </div>
  );
};

export const RestaurantDetailSkeleton: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-pulse space-y-6">
      <div className="h-64 sm:h-80 bg-neutral-200 rounded-3xl" />
      <div className="h-8 bg-neutral-200 rounded w-1/3" />
      <div className="h-4 bg-neutral-200 rounded w-1/2" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
        {[1, 2, 3, 4].map(n => (
          <FoodItemSkeleton key={n} />
        ))}
      </div>
    </div>
  );
};
