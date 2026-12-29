import React, { useMemo, useState } from 'react';
import {
  Clock,
  MessageSquare,
  RotateCcw,
  Star,
  Banknote,
  CreditCard,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { StatusBadge } from '../components/StatusBadge';
import { CarIcon } from '../components/CarIcon';
import { EmptyState } from '../components/EmptyState';
import { formatDateShort, formatDistance, formatDuration, formatUzs } from '../utils/format';
import { isActiveRideStatus } from '../utils/rideState';

type FilterTab = 'all' | 'active' | 'completed' | 'cancelled';

export const RidesPage: React.FC = () => {
  const {
    rides,
    role,
    passengerProfile,
    language,
    requestRebook,
    setRoute,
    setActiveChatRideId,
    cancelRide,
    rateRide,
    t,
  } = useApp();

  const [tab, setTab] = useState<FilterTab>('all');
  const [ratingTarget, setRatingTarget] = useState<string | null>(null);
  const [score, setScore] = useState(5);
  const [comment, setComment] = useState('');

  const scopedRides = useMemo(() => {
    const base = role === 'admin' ? rides : rides.filter((r) => r.passengerId === passengerProfile.id);
    return base.filter((r) => {
      if (tab === 'active') return isActiveRideStatus(r.status);
      if (tab === 'completed') return r.status === 'completed';
      if (tab === 'cancelled') return r.status === 'cancelled';
      return true;
    });
  }, [rides, role, passengerProfile.id, tab]);

  const tabs: Array<{ id: FilterTab; label: string }> = [
    { id: 'all', label: t('rides.tabAll') },
    { id: 'active', label: t('rides.tabActive') },
    { id: 'completed', label: t('rides.tabCompleted') },
    { id: 'cancelled', label: t('rides.tabCancelled') },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 md:px-6 md:py-8">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#171717] dark:text-white">
            {t('rides.title')}
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            {t('rides.subtitle')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRoute('home')}
          className="uz-btn-primary text-xs self-start sm:self-auto"
        >
          {t('rides.goToMap')}
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="mt-6 flex gap-1.5 overflow-x-auto pb-1">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-all ${
              tab === item.id
                ? 'bg-[#171717] text-white dark:bg-[#FFD600] dark:text-[#171717]'
                : 'bg-[#F5F5F5] text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Rides List */}
      <div className="mt-5 space-y-3">
        {scopedRides.length === 0 ? (
          <EmptyState
            icon={Clock}
            title={t('rides.empty')}
            description={t('rides.emptyHint')}
            actionLabel={t('rides.goToMap')}
            onAction={() => setRoute('home')}
          />
        ) : (
          scopedRides.map((ride) => (
            <article key={ride.id} className="uz-card p-4 md:p-5 animate-fade-in">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-16 items-center justify-center rounded-2xl bg-[#F5F5F5] dark:bg-neutral-800">
                    <CarIcon category={ride.category} className="h-8 w-14" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-neutral-500">
                        {ride.code}
                      </span>
                      <StatusBadge status={ride.status} />
                    </div>
                    <p className="mt-1 text-xs text-neutral-500">
                      {formatDateShort(ride.createdAt, language)} ·{' '}
                      {t(`category.${ride.category}`)}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-base font-extrabold text-[#171717] dark:text-[#FFD600]">
                    {formatUzs(ride.fareUzs, language)}
                  </p>
                  <p className="inline-flex items-center gap-1 text-[11px] text-neutral-500">
                    {ride.paymentMethod === 'cash' ? (
                      <Banknote className="h-3.5 w-3.5" />
                    ) : (
                      <CreditCard className="h-3.5 w-3.5" />
                    )}
                    {t(`payment.${ride.paymentMethod}`)}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid gap-3 border-t border-neutral-100 pt-3.5 dark:border-neutral-800 md:grid-cols-2">
                <div className="space-y-2 text-xs">
                  <div className="flex items-start gap-2.5">
                    <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#FFD600]" />
                    <div>
                      <p className="font-semibold text-[#171717] dark:text-white">
                        {ride.pickup.name}
                      </p>
                      <p className="text-neutral-500">{ride.pickup.address}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#171717] dark:bg-white" />
                    <div>
                      <p className="font-semibold text-[#171717] dark:text-white">
                        {ride.destination.name}
                      </p>
                      <p className="text-neutral-500">{ride.destination.address}</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-2 text-xs text-neutral-500">
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    <span>
                      {formatDistance(ride.distanceKm, language)} ·{' '}
                      {formatDuration(ride.durationMin, language)}
                    </span>
                    {ride.driverName && (
                      <span>
                        <strong className="text-[#171717] dark:text-neutral-200">
                          {t('rides.driver')}:
                        </strong>{' '}
                        {ride.driverName}
                      </span>
                    )}
                    {ride.vehicleLabel && (
                      <span>
                        {ride.vehicleLabel} ({ride.vehiclePlate})
                      </span>
                    )}
                  </div>

                  {ride.rating && (
                    <div className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                      {Array.from({ length: ride.rating }).map((_, idx) => (
                        <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                      ))}
                      {ride.reviewComment && (
                        <span className="ml-1 text-neutral-500">“{ride.reviewComment}”</span>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    {isActiveRideStatus(ride.status) && (
                      <button
                        type="button"
                        onClick={() => cancelRide(ride.id, role)}
                        className="uz-btn-secondary px-3 py-1.5 text-xs text-rose-600 dark:text-rose-400"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        {t('home.cancelRide')}
                      </button>
                    )}
                    {ride.driverId && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveChatRideId(ride.id);
                          setRoute('messages');
                        }}
                        className="uz-btn-secondary px-3 py-1.5 text-xs"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        {t('rides.openChat')}
                      </button>
                    )}
                    {ride.status === 'completed' && !ride.rating && (
                      <button
                        type="button"
                        onClick={() => {
                          setRatingTarget(ride.id);
                          setScore(5);
                          setComment('');
                        }}
                        className="uz-btn-secondary px-3 py-1.5 text-xs"
                      >
                        <Star className="h-3.5 w-3.5" />
                        {t('rides.rate')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => requestRebook(ride)}
                      className="uz-btn-primary px-3 py-1.5 text-xs"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {t('rides.rebook')}
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))
        )}
      </div>

      {/* Inline Rating Modal */}
      {ratingTarget && (
        <div className="fixed inset-0 z-[900] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-float dark:bg-[#1B1B1B]">
            <h3 className="text-lg font-extrabold text-[#171717] dark:text-white">
              {t('home.rateYourDriver')}
            </h3>
            <div className="my-4 flex items-center justify-center gap-2">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setScore(s)}
                  className="p-1 transition-transform hover:scale-110"
                >
                  <Star
                    className={`h-8 w-8 ${
                      s <= score ? 'fill-[#FFD600] text-[#FFD600]' : 'text-neutral-300 dark:text-neutral-600'
                    }`}
                  />
                </button>
              ))}
            </div>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              placeholder={t('home.ratePlaceholder')}
              className="uz-input resize-none"
            />
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setRatingTarget(null)}
                className="uz-btn-secondary flex-1 text-xs"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  rateRide(ratingTarget, score, comment);
                  setRatingTarget(null);
                }}
                className="uz-btn-primary flex-1 text-xs"
              >
                {t('home.submitRating')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
