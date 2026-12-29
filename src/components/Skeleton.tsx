import React from 'react';

export const SkeletonLine: React.FC<{ className?: string }> = ({ className = 'h-4 w-full' }) => (
  <div className={`uz-skeleton rounded-xl ${className}`} />
);

export const RideCardSkeleton: React.FC = () => (
  <div className="flex items-center gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-3">
    <div className="uz-skeleton h-10 w-14 rounded-xl shrink-0" />
    <div className="flex-1 space-y-2">
      <SkeletonLine className="h-3.5 w-24" />
      <SkeletonLine className="h-3 w-36" />
    </div>
    <SkeletonLine className="h-4 w-16" />
  </div>
);
