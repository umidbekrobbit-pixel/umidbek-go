import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  CarFront,
  CheckCircle2,
  DollarSign,
  Headphones,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Star,
  Users,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UzGoMap } from '../maps/UzGoMap';
import { RIDE_CATEGORY_ORDER } from '../utils/fare';
import { formatDateShort, formatUzs } from '../utils/format';
import { isActiveRideStatus } from '../utils/rideState';
import { FareRule, SupportRequest } from '../types';

type AdminTab = 'overview' | 'drivers' | 'users' | 'fares' | 'cities' | 'support';

export const AdminDashboardPage: React.FC = () => {
  const {
    passengers,
    drivers,
    rides,
    cities,
    cityId,
    fareRules,
    supportRequests,
    language,
    darkMode,
    toggleDriverApproved,
    updateFareRule,
    toggleCityActive,
    updateSupportStatus,
    t,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [fareDrafts, setFareDrafts] = useState<Record<string, Partial<FareRule>>>({});

  const currentCity = cities.find((c) => c.id === cityId) ?? cities[0];
  const onlineDrivers = useMemo(() => drivers.filter((d) => d.online), [drivers]);

  const stats = useMemo(() => {
    const active = rides.filter((r) => isActiveRideStatus(r.status)).length;
    const completed = rides.filter((r) => r.status === 'completed');
    const cancelled = rides.filter((r) => r.status === 'cancelled').length;
    const driverEarnings = drivers.reduce((acc, d) => acc + d.todayEarningsUzs, 0);
    const rideRevenue = completed.reduce((acc, r) => acc + r.fareUzs, 0);
    return {
      passengers: passengers.length,
      drivers: drivers.length,
      online: onlineDrivers.length,
      active,
      completed: completed.length,
      cancelled,
      revenue: driverEarnings + rideRevenue,
    };
  }, [drivers, onlineDrivers.length, passengers.length, rides]);

  const revenueByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    RIDE_CATEGORY_ORDER.forEach((cat) => {
      map[cat] = 0;
    });
    drivers.forEach((d) => {
      map[d.vehicle.category] = (map[d.vehicle.category] ?? 0) + d.todayEarningsUzs;
    });
    rides
      .filter((r) => r.status === 'completed')
      .forEach((r) => {
        map[r.category] = (map[r.category] ?? 0) + r.fareUzs;
      });
    const maxVal = Math.max(1, ...Object.values(map));
    return RIDE_CATEGORY_ORDER.map((cat) => ({
      category: cat,
      amount: map[cat],
      pct: Math.round((map[cat] / maxVal) * 100),
    }));
  }, [drivers, rides]);

  const cityFares = useMemo(
    () => fareRules.filter((r) => r.cityId === cityId),
    [fareRules, cityId]
  );

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: t('admin.tabOverview'), icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'drivers', label: t('admin.tabDrivers'), icon: <CarFront className="h-4 w-4" /> },
    { id: 'users', label: t('admin.tabUsers'), icon: <Users className="h-4 w-4" /> },
    { id: 'fares', label: t('admin.tabFares'), icon: <DollarSign className="h-4 w-4" /> },
    { id: 'cities', label: t('admin.tabCities'), icon: <MapPin className="h-4 w-4" /> },
    { id: 'support', label: t('admin.tabSupport'), icon: <Headphones className="h-4 w-4" /> },
  ];

  const handleFareField = (ruleId: string, field: keyof FareRule, value: number) => {
    setFareDrafts((prev) => ({
      ...prev,
      [ruleId]: { ...prev[ruleId], [field]: value },
    }));
  };

  const commitFare = (rule: FareRule) => {
    const patch = fareDrafts[rule.id];
    if (!patch) return;
    updateFareRule(rule.id, patch);
    setFareDrafts((prev) => {
      const next = { ...prev };
      delete next[rule.id];
      return next;
    });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 md:px-6 md:py-8">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#171717] px-3 py-1 text-[10px] font-extrabold tracking-wide text-[#FFD600]">
            <ShieldCheck className="h-3.5 w-3.5" />
            {t('admin.protectedBadge')}
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#171717] dark:text-white">
            {t('admin.title')}
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">{t('admin.subtitle')}</p>
        </div>
        <span className="rounded-2xl bg-[#F5F5F5] px-3.5 py-2 text-xs font-bold text-[#171717] dark:bg-neutral-800 dark:text-neutral-200">
          {t('admin.onlineDriversCount', { online: stats.online, total: stats.drivers })}
        </span>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        {[
          { label: t('admin.totalPassengers'), val: stats.passengers, icon: <Users className="h-4 w-4" />, tone: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300' },
          { label: t('admin.totalDrivers'), val: stats.drivers, icon: <CarFront className="h-4 w-4" />, tone: 'bg-[#FFD600]/25 text-[#171717] dark:text-[#FFD600]' },
          { label: t('admin.activeRides'), val: stats.active, icon: <Activity className="h-4 w-4" />, tone: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300' },
          { label: t('admin.completedOrders'), val: stats.completed, icon: <CheckCircle2 className="h-4 w-4" />, tone: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300' },
          { label: t('admin.cancelledOrders'), val: stats.cancelled, icon: <XCircle className="h-4 w-4" />, tone: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300' },
          { label: t('admin.totalRevenue'), val: formatUzs(stats.revenue, language), icon: <DollarSign className="h-4 w-4" />, tone: 'bg-[#171717] text-[#FFD600]' },
        ].map((kpi) => (
          <div key={kpi.label} className="uz-card p-4">
            <div className={`mb-2 inline-flex h-8 w-8 items-center justify-center rounded-xl ${kpi.tone}`}>
              {kpi.icon}
            </div>
            <p className="text-[11px] font-semibold text-neutral-500">{kpi.label}</p>
            <p className="mt-0.5 text-lg font-extrabold tracking-tight text-[#171717] dark:text-white">
              {kpi.val}
            </p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-all ${
              tab === item.id
                ? 'bg-[#FFD600] text-[#171717]'
                : 'bg-[#F5F5F5] text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700'
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <section className="uz-card overflow-hidden">
            <div className="border-b border-neutral-100 px-5 py-3.5 dark:border-neutral-800">
              <h2 className="text-sm font-extrabold text-[#171717] dark:text-white">
                {t('admin.fleetMap')}
              </h2>
              <p className="text-[11px] text-neutral-500">{t('admin.fleetHint')}</p>
            </div>
            <div className="h-[420px]">
              <UzGoMap
                center={currentCity.center}
                zoom={currentCity.zoom}
                darkMode={darkMode}
                drivers={onlineDrivers}
              />
            </div>
          </section>

          <section className="uz-card flex flex-col justify-between p-5">
            <div>
              <h2 className="text-sm font-extrabold text-[#171717] dark:text-white">
                {t('admin.revenueChart')}
              </h2>
              <div className="mt-5 space-y-4">
                {revenueByCategory.map((item) => (
                  <div key={item.category} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-[#171717] dark:text-neutral-200">
                        {t(`category.${item.category}`)}
                      </span>
                      <span className="font-mono text-neutral-500">
                        {formatUzs(item.amount, language)}
                      </span>
                    </div>
                    <div className="h-3 overflow-hidden rounded-full bg-[#F5F5F5] dark:bg-neutral-800">
                      <div
                        className="h-full rounded-full bg-[#FFD600] transition-all duration-500"
                        style={{ width: `${Math.max(4, item.pct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-6 rounded-xl bg-[#F5F5F5] px-3 py-2 text-[11px] text-neutral-500 dark:bg-neutral-800">
              {t('demo.banner')}
            </p>
          </section>
        </div>
      )}

      {tab === 'drivers' && (
        <section className="uz-card overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-xs">
            <thead className="border-b border-neutral-200 bg-[#F5F5F5] text-[11px] font-bold uppercase text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900">
              <tr>
                <th className="px-4 py-3">{t('admin.tableDriver')}</th>
                <th className="px-4 py-3">{t('admin.tableVehicle')}</th>
                <th className="px-4 py-3">{t('admin.tableRating')}</th>
                <th className="px-4 py-3">{t('admin.tableEarnings')}</th>
                <th className="px-4 py-3">{t('common.status')}</th>
                <th className="px-4 py-3 text-right">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {drivers.map((d) => (
                <tr key={d.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-900/50">
                  <td className="px-4 py-3">
                    <div className="font-bold text-[#171717] dark:text-white">{d.fullName}</div>
                    <div className="text-[11px] text-neutral-500">{d.phone}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold">{d.vehicle.make} {d.vehicle.model}</div>
                    <div className="font-mono text-[11px] text-neutral-500">{d.vehicle.plateNumber}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400">
                      <Star className="h-3.5 w-3.5 fill-current" />
                      {d.rating.toFixed(2)}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-bold">
                    {formatUzs(d.todayEarningsUzs, language)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          d.online
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                            : 'bg-neutral-200 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400'
                        }`}
                      >
                        {d.online ? t('common.online') : t('common.offline')}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          d.approved
                            ? 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                        }`}
                      >
                        {!d.approved && <ShieldAlert className="h-3 w-3" />}
                        {d.approved ? t('common.approved') : t('common.pending')}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleDriverApproved(d.id)}
                      className={
                        d.approved
                          ? 'uz-btn-secondary py-1.5 px-3 text-[11px] text-rose-600 dark:text-rose-400'
                          : 'uz-btn-primary py-1.5 px-3 text-[11px]'
                      }
                    >
                      {d.approved ? t('admin.suspend') : t('admin.approve')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {tab === 'users' && (
        <section className="uz-card overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead className="border-b border-neutral-200 bg-[#F5F5F5] text-[11px] font-bold uppercase text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900">
              <tr>
                <th className="px-4 py-3">{t('admin.tableUser')}</th>
                <th className="px-4 py-3">{t('admin.tableContact')}</th>
                <th className="px-4 py-3">{t('admin.tableRole')}</th>
                <th className="px-4 py-3">{t('admin.tableLang')}</th>
                <th className="px-4 py-3">{t('common.date')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {passengers.map((u) => (
                <tr key={u.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-900/50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFD600] text-[11px] font-extrabold text-[#171717]">
                        {u.initials}
                      </span>
                      <span className="font-bold text-[#171717] dark:text-white">{u.fullName}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div>{u.phone}</div>
                    <div className="text-[11px] text-neutral-500">{u.email}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-[#F5F5F5] px-2.5 py-0.5 text-[10px] font-bold uppercase dark:bg-neutral-800">
                      {t(`role.${u.role}`)}
                    </span>
                  </td>
                  <td className="px-4 py-3 uppercase font-semibold">{u.preferredLanguage}</td>
                  <td className="px-4 py-3 text-neutral-500">{formatDateShort(u.createdAt, language)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {tab === 'fares' && (
        <section className="uz-card overflow-x-auto p-4 space-y-3">
          <p className="text-xs font-semibold text-neutral-500">
            {t('nav.city')}: <strong className="text-[#171717] dark:text-white">{currentCity.names[language]}</strong>
          </p>
          <table className="w-full min-w-[700px] text-left text-xs">
            <thead className="border-b border-neutral-200 text-[11px] font-bold uppercase text-neutral-500 dark:border-neutral-800">
              <tr>
                <th className="py-2 pr-3">{t('driver.category')}</th>
                <th className="py-2 px-2">{t('admin.fareBase')}</th>
                <th className="py-2 px-2">{t('admin.farePerKm')}</th>
                <th className="py-2 px-2">{t('admin.farePerMin')}</th>
                <th className="py-2 px-2">{t('admin.fareMin')}</th>
                <th className="py-2 px-2">{t('admin.fareSurge')}</th>
                <th className="py-2 pl-2 text-right">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {cityFares.map((rule) => {
                const draft = fareDrafts[rule.id] ?? {};
                return (
                  <tr key={rule.id}>
                    <td className="py-3 pr-3 font-bold text-[#171717] dark:text-white">
                      {t(`category.${rule.category}`)}
                    </td>
                    {(['baseFareUzs', 'perKmUzs', 'perMinuteUzs', 'minFareUzs', 'surgeMultiplier'] as const).map(
                      (field) => (
                        <td key={field} className="py-3 px-2">
                          <input
                            type="number"
                            step={field === 'surgeMultiplier' ? '0.1' : '500'}
                            value={draft[field] ?? rule[field]}
                            onChange={(e) => handleFareField(rule.id, field, Number(e.target.value))}
                            className="w-24 rounded-xl bg-[#F5F5F5] px-2.5 py-1.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-[#FFD600] dark:bg-neutral-800"
                          />
                        </td>
                      )
                    )}
                    <td className="py-3 pl-2 text-right">
                      <button
                        type="button"
                        disabled={!fareDrafts[rule.id]}
                        onClick={() => commitFare(rule)}
                        className="uz-btn-primary py-1.5 px-3 text-[11px]"
                      >
                        {t('admin.saveFare')}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      {tab === 'cities' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cities.map((c) => (
            <div key={c.id} className="uz-card flex flex-col justify-between gap-4 p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-extrabold text-[#171717] dark:text-white">
                      {c.names[language]}
                    </h3>
                    <p className="text-xs text-neutral-500">{c.region[language]}</p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      c.active
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                        : 'bg-neutral-200 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400'
                    }`}
                  >
                    {c.active ? t('admin.cityActive') : t('admin.cityPaused')}
                  </span>
                </div>
                <p className="mt-3 text-xs text-neutral-500">
                  {c.landmarks.length} {t('admin.landmarks')} · {c.center.lat.toFixed(3)}, {c.center.lng.toFixed(3)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleCityActive(c.id)}
                className={c.active ? 'uz-btn-secondary py-2 text-xs' : 'uz-btn-primary py-2 text-xs'}
              >
                {c.active ? t('admin.cityPaused') : t('admin.cityActive')}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'support' && (
        <div className="space-y-3">
          {supportRequests.length === 0 ? (
            <p className="uz-card py-12 text-center text-sm text-neutral-400">
              {t('admin.noSupport')}
            </p>
          ) : (
            supportRequests.map((req) => (
              <div key={req.id} className="uz-card flex flex-wrap items-start justify-between gap-4 p-5">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold text-[#171717] dark:text-white">
                      {req.subject}
                    </span>
                    <span className="rounded-full bg-[#F5F5F5] px-2 py-0.5 text-[10px] font-bold uppercase dark:bg-neutral-800">
                      {t(`role.${req.userRole}`)}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-600 dark:text-neutral-300">{req.message}</p>
                  <p className="text-[11px] text-neutral-400">
                    {req.userName} · {formatDateShort(req.createdAt, language)}
                  </p>
                </div>
                <select
                  value={req.status}
                  onChange={(e) =>
                    updateSupportStatus(req.id, e.target.value as SupportRequest['status'])
                  }
                  className="rounded-xl bg-[#F5F5F5] px-3 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-[#FFD600] dark:bg-neutral-800"
                >
                  <option value="open">{t('admin.supportOpen')}</option>
                  <option value="in_review">{t('admin.supportReview')}</option>
                  <option value="resolved">{t('admin.supportResolved')}</option>
                </select>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
