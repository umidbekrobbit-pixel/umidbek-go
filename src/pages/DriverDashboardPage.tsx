import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CarFront,
  CheckCircle2,
  Eye,
  EyeOff,
  MessageSquare,
  Navigation,
  Power,
  ShieldCheck,
  Star,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UzGoMap } from '../maps/UzGoMap';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/EmptyState';
import { formatDateShort, formatDistance, formatDuration, formatUzs } from '../utils/format';
import { isActiveRideStatus, nextDriverActionStatus } from '../utils/rideState';
import { RideCategory } from '../types';

export const DriverDashboardPage: React.FC = () => {
  const {
    drivers,
    currentDriverId,
    rides,
    cities,
    cityId,
    language,
    darkMode,
    loginAsDemoDriver,
    registerDemoDriver,
    toggleDriverOnline,
    acceptRideAsDriver,
    declineRideAsDriver,
    advanceRideStatus,
    cancelRide,
    setActiveChatRideId,
    setRoute,
    t,
  } = useApp();

  const [showRegister, setShowRegister] = useState(false);
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('+998 90 ');
  const [regMake, setRegMake] = useState('Chevrolet');
  const [regModel, setRegModel] = useState('Cobalt');
  const [regPlate, setRegPlate] = useState('90 X 123 DA');
  const [regCategory, setRegCategory] = useState<RideCategory>('economy');

  const driver = drivers.find((d) => d.id === currentDriverId) ?? drivers[0];
  const city = cities.find((c) => c.id === cityId) ?? cities[0];

  const activeRide = useMemo(
    () =>
      rides.find(
        (r) => r.driverId === driver.id && isActiveRideStatus(r.status)
      ) ?? null,
    [rides, driver.id]
  );

  const availableRequests = useMemo(
    () =>
      rides.filter(
        (r) =>
          r.status === 'searching' &&
          r.driverId === null &&
          !r.declinedByDriverIds.includes(driver.id)
      ),
    [rides, driver.id]
  );

  const completedRides = useMemo(
    () => rides.filter((r) => r.driverId === driver.id && r.status === 'completed'),
    [rides, driver.id]
  );

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regPhone.trim() || !regPlate.trim()) return;
    registerDemoDriver({
      fullName: regName.trim(),
      phone: regPhone.trim(),
      vehicleMake: regMake.trim() || 'Chevrolet',
      vehicleModel: regModel.trim() || 'Cobalt',
      plateNumber: regPlate.trim(),
      category: regCategory,
    });
    setShowRegister(false);
    setRegName('');
  };

  const nextAction = activeRide ? nextDriverActionStatus(activeRide.status) : null;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 md:px-6 md:py-8">
      {/* Header + Online/Offline Switch */}
      <div className="uz-card flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#171717] text-lg font-extrabold text-[#FFD600] dark:bg-[#FFD600] dark:text-[#171717]">
            {driver.initials}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-extrabold text-[#171717] dark:text-white">
                {driver.fullName}
              </h1>
              <span className="rounded-full bg-[#FFD600]/25 px-2 py-0.5 text-[10px] font-bold text-[#171717] dark:text-[#FFD600]">
                {t('common.demoData')}
              </span>
              {driver.approved ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                  <ShieldCheck className="h-3 w-3" />
                  {t('common.approved')}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                  <AlertTriangle className="h-3 w-3" />
                  {t('common.pending')}
                </span>
              )}
            </div>
            <p className="text-xs text-neutral-500">
              {driver.vehicle.make} {driver.vehicle.model} · {driver.vehicle.plateNumber} ·{' '}
              {t(`category.${driver.vehicle.category}`)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Switch demo driver or register */}
          <select
            value={driver.id}
            onChange={(e) => loginAsDemoDriver(e.target.value)}
            className="rounded-xl bg-[#F5F5F5] px-3 py-2 text-xs font-semibold text-[#171717] outline-none dark:bg-neutral-800 dark:text-neutral-200"
            aria-label="Switch demo driver"
          >
            {drivers.slice(0, 6).map((d) => (
              <option key={d.id} value={d.id}>
                {d.fullName} ({d.vehicle.model})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowRegister((v) => !v)}
            className="uz-btn-secondary py-2 text-xs"
          >
            {showRegister ? t('common.cancel') : t('driver.registerToggle')}
          </button>

          {/* Explicit Online / Offline Availability Switch */}
          <button
            type="button"
            onClick={() => toggleDriverOnline(driver.id)}
            className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold transition-all shadow-sm ${
              driver.online
                ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                : 'bg-neutral-200 text-[#171717] hover:bg-neutral-300 dark:bg-neutral-800 dark:text-neutral-200'
            }`}
          >
            <Power className="h-4 w-4" />
            {driver.online ? t('common.online') : t('common.offline')}
          </button>
        </div>
      </div>

      {/* Location Privacy Status Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold ${
          driver.online
            ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300'
            : 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300'
        }`}
      >
        <div className="flex items-center gap-2">
          {driver.online ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
          <span>
            {driver.online ? t('driver.locationShared') : t('driver.locationHidden')} —{' '}
            {driver.online ? t('driver.onlineHint') : t('driver.offlineHint')}
          </span>
        </div>
        {!driver.approved && (
          <span className="text-amber-700 dark:text-amber-300">{t('driver.approvalWarning')}</span>
        )}
      </div>

      {/* Optional Demo Driver Registration Form */}
      {showRegister && (
        <form onSubmit={handleRegister} className="uz-card grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3 animate-slide-up">
          <div className="sm:col-span-2 lg:col-span-3">
            <h2 className="text-base font-extrabold text-[#171717] dark:text-white">
              {t('driver.registerToggle')}
            </h2>
          </div>
          <input
            type="text"
            required
            value={regName}
            onChange={(e) => setRegName(e.target.value)}
            placeholder={t('profile.fullName')}
            className="uz-input"
          />
          <input
            type="tel"
            required
            value={regPhone}
            onChange={(e) => setRegPhone(e.target.value)}
            placeholder={t('profile.phone')}
            className="uz-input"
          />
          <input
            type="text"
            required
            value={regPlate}
            onChange={(e) => setRegPlate(e.target.value)}
            placeholder={t('driver.registerPlate')}
            className="uz-input"
          />
          <input
            type="text"
            value={regMake}
            onChange={(e) => setRegMake(e.target.value)}
            placeholder="Make (e.g. Chevrolet)"
            className="uz-input"
          />
          <input
            type="text"
            value={regModel}
            onChange={(e) => setRegModel(e.target.value)}
            placeholder="Model (e.g. Cobalt)"
            className="uz-input"
          />
          <select
            value={regCategory}
            onChange={(e) => setRegCategory(e.target.value as RideCategory)}
            className="uz-input"
          >
            {(['economy', 'comfort', 'business', 'xl', 'intercity'] as RideCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {t(`category.${cat}`)}
              </option>
            ))}
          </select>
          <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-2">
            <button type="button" onClick={() => setShowRegister(false)} className="uz-btn-secondary text-xs">
              {t('common.cancel')}
            </button>
            <button type="submit" className="uz-btn-primary text-xs">
              {t('driver.registerSubmit')}
            </button>
          </div>
        </form>
      )}

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="uz-card flex items-center gap-4 p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFD600]/25 text-[#171717] dark:text-[#FFD600]">
            <Wallet className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-neutral-500">{t('driver.todayEarnings')}</p>
            <p className="text-xl font-extrabold text-[#171717] dark:text-white">
              {formatUzs(driver.todayEarningsUzs, language)}
            </p>
          </div>
        </div>
        <div className="uz-card flex items-center gap-4 p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-neutral-500">{t('driver.completedTrips')}</p>
            <p className="text-xl font-extrabold text-[#171717] dark:text-white">
              {driver.totalTrips}
            </p>
          </div>
        </div>
        <div className="uz-card flex items-center gap-4 p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
            <Star className="h-6 w-6 fill-current" />
          </div>
          <div>
            <p className="text-xs font-semibold text-neutral-500">{t('driver.rating')}</p>
            <p className="text-xl font-extrabold text-[#171717] dark:text-white">
              {driver.rating.toFixed(2)}
            </p>
          </div>
        </div>
      </div>

      {/* Main Split: Active / Requests + Map */}
      <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr]">
        <div className="space-y-6">
          {/* Active Assigned Ride */}
          {activeRide && (
            <section className="uz-card space-y-4 border-2 border-[#FFD600] p-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-neutral-400">
                    {t('driver.activeRide')} · {activeRide.code}
                  </p>
                  <h2 className="text-lg font-extrabold text-[#171717] dark:text-white">
                    {activeRide.passengerName}
                  </h2>
                </div>
                <StatusBadge status={activeRide.status} />
              </div>

              <div className="space-y-2 rounded-2xl bg-[#F5F5F5] p-3.5 text-xs dark:bg-neutral-800/70">
                <div className="flex items-start gap-2">
                  <span className="mt-1 h-2.5 w-2.5 rounded-full bg-[#FFD600]" />
                  <div>
                    <span className="text-[10px] font-semibold text-neutral-400">{t('home.pickupLabel')}</span>
                    <p className="font-bold text-[#171717] dark:text-white">{activeRide.pickup.name}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <span className="mt-1 h-2.5 w-2.5 rounded-full bg-[#171717] dark:bg-white" />
                  <div>
                    <span className="text-[10px] font-semibold text-neutral-400">{t('home.destLabel')}</span>
                    <p className="font-bold text-[#171717] dark:text-white">{activeRide.destination.name}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-neutral-200 pt-2 dark:border-neutral-700">
                  <span>
                    {formatDistance(activeRide.distanceKm, language)} ·{' '}
                    {formatDuration(activeRide.durationMin, language)}
                  </span>
                  <span className="text-sm font-extrabold text-[#171717] dark:text-[#FFD600]">
                    {formatUzs(activeRide.fareUzs, language)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {nextAction && (
                  <button
                    type="button"
                    onClick={() => advanceRideStatus(activeRide.id, nextAction, 'driver')}
                    className="uz-btn-primary flex-1 text-xs"
                  >
                    <Navigation className="h-4 w-4" />
                    {t(`driver.action.${nextAction}`)}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setActiveChatRideId(activeRide.id);
                    setRoute('messages');
                  }}
                  className="uz-btn-secondary text-xs"
                >
                  <MessageSquare className="h-4 w-4" />
                  {t('rides.openChat')}
                </button>
                <button
                  type="button"
                  onClick={() => cancelRide(activeRide.id, 'driver')}
                  className="uz-btn-secondary text-xs text-rose-600 dark:text-rose-400"
                >
                  <XCircle className="h-4 w-4" />
                  {t('common.cancel')}
                </button>
              </div>
            </section>
          )}

          {/* Available Ride Requests */}
          <section className="space-y-3">
            <h2 className="text-base font-extrabold text-[#171717] dark:text-white">
              {t('driver.requests')} ({driver.online ? availableRequests.length : 0})
            </h2>

            {!driver.online ? (
              <EmptyState
                icon={Power}
                title={t('common.offline')}
                description={t('driver.noRequestsOffline')}
                actionLabel={t('common.online')}
                onAction={() => toggleDriverOnline(driver.id)}
              />
            ) : availableRequests.length === 0 ? (
              <EmptyState
                icon={CarFront}
                title={t('driver.noRequests')}
                description={t('driver.noRequestsOnline')}
              />
            ) : (
              availableRequests.map((req) => (
                <div key={req.id} className="uz-card space-y-3 p-4 animate-fade-in">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-bold text-neutral-500">
                        {req.code} · {t(`category.${req.category}`)}
                      </span>
                      <h3 className="text-sm font-extrabold text-[#171717] dark:text-white">
                        {req.passengerName}
                      </h3>
                    </div>
                    <p className="text-base font-extrabold text-[#171717] dark:text-[#FFD600]">
                      {formatUzs(req.fareUzs, language)}
                    </p>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <p className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-[#FFD600]" />
                      <span className="font-semibold">{req.pickup.name}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-[#171717] dark:bg-white" />
                      <span className="font-semibold">{req.destination.name}</span>
                    </p>
                    <p className="text-neutral-500">
                      {formatDistance(req.distanceKm, language)} ·{' '}
                      {formatDuration(req.durationMin, language)} · {t(`payment.${req.paymentMethod}`)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => acceptRideAsDriver(req.id, driver.id)}
                      className="uz-btn-primary flex-1 py-2.5 text-xs"
                    >
                      {t('driver.accept')}
                    </button>
                    <button
                      type="button"
                      onClick={() => declineRideAsDriver(req.id, driver.id)}
                      className="uz-btn-secondary py-2.5 text-xs"
                    >
                      {t('driver.decline')}
                    </button>
                  </div>
                </div>
              ))
            )}
          </section>
        </div>

        {/* Driver Live Map */}
        <div className="uz-card overflow-hidden min-h-[380px] h-[440px]">
          <UzGoMap
            center={driver.online ? driver.location : city.center}
            zoom={13}
            darkMode={darkMode}
            drivers={driver.online ? [driver] : []}
            highlightedDriverId={driver.online ? driver.id : null}
            pickup={activeRide?.pickup ?? availableRequests[0]?.pickup ?? null}
            destination={activeRide?.destination ?? availableRequests[0]?.destination ?? null}
            routePoints={activeRide?.routePoints ?? availableRequests[0]?.routePoints ?? []}
            fitBoundsKey={activeRide?.id ?? driver.id}
          />
        </div>
      </div>

      {/* Vehicle Info + Completed Rides + Reviews */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="uz-card space-y-3 p-5">
          <h2 className="text-base font-extrabold text-[#171717] dark:text-white">
            {t('driver.vehicleInfo')}
          </h2>
          <dl className="space-y-2 text-xs">
            {[
              [t('rides.vehicle'), `${driver.vehicle.make} ${driver.vehicle.model}`],
              [t('driver.plate'), driver.vehicle.plateNumber],
              [t('driver.year'), String(driver.vehicle.year)],
              [t('driver.color'), driver.vehicle.color],
              [t('driver.category'), t(`category.${driver.vehicle.category}`)],
              [t('driver.license'), driver.licenseNumber],
            ].map(([label, val]) => (
              <div key={label} className="flex items-center justify-between border-b border-neutral-100 pb-2 dark:border-neutral-800">
                <dt className="text-neutral-500">{label}</dt>
                <dd className="font-bold text-[#171717] dark:text-white">{val}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="uz-card space-y-3 p-5">
          <h2 className="text-base font-extrabold text-[#171717] dark:text-white">
            {t('driver.completedList')}
          </h2>
          {completedRides.length === 0 ? (
            <p className="py-6 text-center text-xs text-neutral-400">{t('rides.empty')}</p>
          ) : (
            <div className="space-y-2">
              {completedRides.slice(0, 5).map((r) => (
                <div key={r.id} className="rounded-xl bg-[#F5F5F5] p-3 text-xs dark:bg-neutral-800/70">
                  <div className="flex justify-between font-bold">
                    <span>{r.code}</span>
                    <span className="text-emerald-600 dark:text-emerald-400">
                      {formatUzs(r.fareUzs, language)}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-neutral-500">
                    {r.pickup.name} → {r.destination.name}
                  </p>
                  <p className="mt-0.5 text-[10px] text-neutral-400">
                    {formatDateShort(r.createdAt, language)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="uz-card space-y-3 p-5">
          <h2 className="text-base font-extrabold text-[#171717] dark:text-white">
            {t('driver.reviews')}
          </h2>
          {driver.reviews.length === 0 ? (
            <p className="py-6 text-center text-xs text-neutral-400">—</p>
          ) : (
            <div className="space-y-2">
              {driver.reviews.slice(0, 4).map((rev) => (
                <div key={rev.id} className="rounded-xl bg-[#F5F5F5] p-3 text-xs dark:bg-neutral-800/70">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{rev.passengerName}</span>
                    <span className="inline-flex items-center gap-0.5 text-amber-500 font-bold">
                      <Star className="h-3 w-3 fill-current" />
                      {rev.rating}
                    </span>
                  </div>
                  <p className="mt-1 text-neutral-600 dark:text-neutral-300">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
