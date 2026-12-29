import React from 'react';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}) => {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-neutral-50/70 dark:bg-neutral-900/40 px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFD600]/20 text-[#171717] dark:text-[#FFD600]">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-[#171717] dark:text-white">{title}</h3>
      {description && (
        <p className="mt-1 max-w-sm text-sm text-neutral-500 dark:text-neutral-400">{description}</p>
      )}
      {actionLabel && onAction && (
        <button onClick={onAction} className="uz-btn-primary mt-4 text-sm">
          {actionLabel}
        </button>
      )}
    </div>
  );
};
