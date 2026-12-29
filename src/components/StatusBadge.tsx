import React from 'react';
import { RideStatus } from '../types';
import { useTranslation } from '../hooks/useTranslation';

const STATUS_STYLES: Record<RideStatus, string> = {
  searching: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
  driver_assigned: 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300',
  driver_arriving: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300',
  driver_arrived: 'bg-[#FFD600]/30 text-[#171717] dark:bg-[#FFD600]/25 dark:text-[#FFD600]',
  trip_in_progress: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300',
  completed: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
  cancelled: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300',
};

export const StatusBadge: React.FC<{ status: RideStatus; className?: string }> = ({
  status,
  className = '',
}) => {
  const { t } = useTranslation();
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[status]} ${className}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full bg-current ${
          status === 'searching' || status === 'driver_arriving' || status === 'trip_in_progress'
            ? 'animate-pulse'
            : ''
        }`}
      />
      {t(`status.${status}`)}
    </span>
  );
};
