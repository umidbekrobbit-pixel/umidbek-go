import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Banknote,
  Clock,
  CreditCard,
  Heart,
  LocateFixed,
  MapPin,
  MessageSquare,
  Navigation,
  Phone,
  Search,
  Sparkles,
  Star,
  Users,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UzGoMap } from '../maps/UzGoMap';
import { CarIcon } from '../components/CarIcon';
import { StatusBadge } from '../components/StatusBadge';
import { RideCardSkeleton } from '../components/Skeleton';
import { calculateRoute, searchPlaces } from '../services/routing';
import { calculateAllCategoryFares } from '../utils/fare';
import { formatDistance, formatDuration, formatUzs } from '../utils/format';
import { nextDriverActionStatus } from '../utils/rideState';
import {
  LatLng,
  PaymentMethod,
  PlaceSuggestion,
  RideCategory,
  RouteResult,
} from '../types';

export const HomePage: React.FC = () => {
  const {
    cityId,
    cities,
    language,
    darkMode,
    drivers,
    fareRules,
    favorites,
    recentDestinations,
    passengerProfile,
    activePassengerRide,
    createRide,
    cancelRide,
    advanceRideStatus,
    rateRide,
    setRoute,
    setActiveChatRideId,
    pendingRebook,
    clearPendingRebook,
    showToast,
    t,
  } = useApp();

  const city = useMemo(() => cities.find((c) => c.id === cityId) ?? cities[0], [cities, cityId]);

  const [pickup, setPickup] = useState<PlaceSuggestion | null>(() => city.landmarks[4] ?? city.landmarks[0] ?? null);
  const [destination, setDestination] = useState<PlaceSuggestion | null>(null);
  const [pickupQuery, setPickupQuery] = useState<string>(city.landmarks[4]?.name ?? city.landmarks[0]?.name ?? '');
  const [destQuery, setDestQuery] = useState<string>('');
  const [focusedField, setFocusedField] = useState<'pickup' | 'dest' | null>(null);
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [isSearchingPlaces, setIsSearchingPlaces] = useState(false);

  const [routeResult, setRouteResult] = useState<RouteResult | null>(null);
  const [isRouting, setIsRouting] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<RideCategory>('economy');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(passengerProfile.defaultPayment);
  const [userLocation, setUserLocation] = useState<LatLng | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [panelCollapsed, setPanelCollapsed] = useState(false);

  // Completed ride rating state
  const [ratingRideId, setRatingRideId] = useState<string | null>(null);
  const [ratingScore, setRatingScore] = useState(5);
  const [ratingComment, setRatingComment] = useState('');

  // Keep city pickup synced when switching city (prefer city center square landmark if available)
  useEffect(() => {
    const defaultSpot = city.landmarks[4] ?? city.landmarks[0] ?? null;
    setPickup(defaultSpot);
    setPickupQuery(defaultSpot?.name ?? '');
    setDestination(null);
    setDestQuery('');
    setRouteResult(null);
    setFormError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city.id]);

  // Handle rebook request from Rides history page
  useEffect(() => {
    if (pendingRebook) {
      setPickup(pendingRebook.pickup);
      setPickupQuery(pendingRebook.pickup.name);
      setDestination(pendingRebook.destination);
      setDestQuery(pendingRebook.destination.name);
      setSelectedCategory(pendingRebook.category);
      clearPendingRebook();
    }
  }, [pendingRebook, clearPendingRebook]);

  // Fetch search suggestions
  useEffect(() => {
    if (!focusedField) return;
    let active = true;
    setIsSearchingPlaces(true);
    const q = focusedField === 'pickup' ? pickupQuery : destQuery;
    const timer = window.setTimeout(async () => {
      const results = await searchPlaces(q, cityId);
      if (active) {
        setSuggestions(results);
        setIsSearchingPlaces(false);
      }
    }, 140);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [focusedField, pickupQuery, destQuery, cityId]);

  // Calculate route when both pickup & destination are chosen
  useEffect(() => {
    if (!pickup || !destination) {
      setRouteResult(null);
      return;
    }
    if (pickup.name === destination.name && pickup.lat === destination.lat) {
      setRouteResult(null);
      setFormError(t('home.sameAddressError'));
      return;
    }
    setFormError(null);
    let cancelled = false;
    setIsRouting(true);
    calculateRoute(pickup, destination).then((res) => {
      if (!cancelled) {
        setRouteResult(res);
        setIsRouting(false);
        // Auto-select intercity if distance > 20 km
        if (res.distanceKm > 20) {
          setSelectedCategory('intercity');
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [pickup, destination, t]);

  const onlineDrivers = useMemo(() => drivers.filter((d) => d.online), [drivers]);

  const nearbyCountByCategory = useMemo(() => {
    const counts: Partial<Record<RideCategory, number>> = {};
    onlineDrivers.forEach((d) => {
      counts[d.vehicle.category] = (counts[d.vehicle.category] ?? 0) + 1;
    });
    return counts;
  }, [onlineDrivers]);

  const cityFareRules = useMemo(
    () => fareRules.filter((r) => r.cityId === cityId && r.active),
    [fareRules, cityId]
  );

  const fareEstimates = useMemo(() => {
    const dist = routeResult?.distanceKm ?? 4.2;
    const dur = routeResult?.durationMin ?? 11;
    return calculateAllCategoryFares(cityFareRules, dist, dur, nearbyCountByCategory);
  }, [cityFareRules, routeResult, nearbyCountByCategory]);

  const selectedFare =
    fareEstimates.find((f) => f.category === selectedCategory) ?? fareEstimates[0];

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      showToast(t('home.locationUnavailable'), 'warning');
      setUserLocation(city.center);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(coords);
        const currentPlace: PlaceSuggestion = {
          id: 'current-gps',
          cityId,
          name: t('home.useCurrentLocation'),
          address: `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`,
          lat: coords.lat,
          lng: coords.lng,
          kind: 'street',
        };
        setPickup(currentPlace);
        setPickupQuery(currentPlace.name);
        setFocusedField(null);
      },
      () => {
        showToast(t('home.locationPermissionDenied'), 'warning');
        setUserLocation(city.center);
      },
      { timeout: 6000 }
    );
  };

  const handleSelectSuggestion = (place: PlaceSuggestion) => {
    if (focusedField === 'pickup') {
      setPickup(place);
      setPickupQuery(place.name);
      if (!destination) {
        setFocusedField('dest');
        return;
      }
    } else {
      setDestination(place);
      setDestQuery(place.name);
    }
    setFocusedField(null);
    setFormError(null);
  };

  const handleSwap = () => {
    const prevPickup = pickup;
    const prevDest = destination;
    setPickup(prevDest);
    setPickupQuery(prevDest?.name ?? '');
    setDestination(prevPickup);
    setDestQuery(prevPickup?.name ?? '');
  };

  const handleOrder = () => {
    if (!pickup) {
      setFormError(t('home.selectPickupFirst'));
      return;
    }
    if (!destination) {
      setFormError(t('home.selectDestFirst'));
      return;
    }
    if (pickup.lat === destination.lat && pickup.lng === destination.lng) {
      setFormError(t('home.sameAddressError'));
      return;
    }
    if (!routeResult || !selectedFare) return;

    setFormError(null);
    createRide({
      pickup,
      destination,
      category: selectedFare.category,
      routePoints: routeResult.points,
      distanceKm: routeResult.distanceKm,
      durationMin: routeResult.durationMin,
      fareUzs: selectedFare.fareUzs,
      paymentMethod,
    });
  };

  const handleCompleteDemo = () => {
    if (!activePassengerRide) return;
    const id = activePassengerRide.id;
    const res = advanceRideStatus(id, 'completed', 'driver');
    if (res.ok) {
      setRatingRideId(id);
      setRatingScore(5);
      setRatingComment('');
    }
  };

  const handleAdvanceDemoStep = () => {
    if (!activePassengerRide) return;
    const next = nextDriverActionStatus(activePassengerRide.status);
    if (!next) return;
    const res = advanceRideStatus(activePassengerRide.id, next, 'driver');
    if (res.ok && next === 'completed') {
      setRatingRideId(activePassengerRide.id);
      setRatingScore(5);
      setRatingComment('');
    }
  };

  const handleSubmitRating = () => {
    if (!ratingRideId) return;
    rateRide(ratingRideId, ratingScore, ratingComment);
    setRatingRideId(null);
    setDestination(null);
    setDestQuery('');
    setRouteResult(null);
  };

  const assignedDriver = useMemo(() => {
    if (!activePassengerRide?.driverId) return null;
    return drivers.find((d) => d.id === activePassengerRide.driverId) ?? null;
  }, [activePassengerRide, drivers]);

  const mapPickup = activePassengerRide?.pickup ?? pickup;
  const mapDest = activePassengerRide?.destination ?? destination;
  const mapRoute = activePassengerRide?.routePoints ?? routeResult?.points ?? [];
  const mapDrivers = activePassengerRide?.driverId
    ? drivers.filter((d) => d.id === activePassengerRide.driverId && d.online)
    : onlineDrivers;

  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* Full-Screen Interactive Leaflet Map */}
      <UzGoMap
        center={city.center}
        zoom={city.zoom}
        darkMode={darkMode}
        drivers={mapDrivers}
        highlightedDriverId={activePassengerRide?.driverId ?? null}
        userLocation={userLocation}
        pickup={mapPickup}
        destination={mapDest}
        routePoints={mapRoute}
        recenterLabel={t('home.mapRecenter')}
        fitBoundsKey={activePassengerRide?.id ?? (destination?.id || 'idle')}
      />

      {/* Top-Left Live Fleet Pill */}
      <div className="pointer-events-none absolute left-4 top-4 z-[400] hidden items-center gap-2 rounded-full border border-neutral-200/80 bg-white/95 px-3.5 py-2 text-xs font-semibold text-[#171717] shadow-card backdrop-blur dark:border-neutral-700 dark:bg-[#1B1B1B]/95 dark:text-neutral-100 md:flex">
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
        </span>
        <span>{t('home.nearbyCars', { count: onlineDrivers.length })}</span>
        <span className="rounded bg-[#FFD600] px-1.5 py-0.5 text-[10px] font-extrabold text-[#171717]">
          {t('common.demoData')}
        </span>
      </div>

      {/* Floating Order / Active Ride Panel */}
      <section
        className={`absolute bottom-0 left-0 right-0 z-[450] flex max-h-[82vh] flex-col rounded-t-3xl border border-neutral-200/90 bg-white/98 shadow-float backdrop-blur transition-all duration-300 dark:border-neutral-800 dark:bg-[#171717]/98 md:bottom-auto md:left-4 md:right-auto md:top-16 md:max-h-[calc(100%-5.25rem)] md:w-[400px] md:rounded-3xl ${
          panelCollapsed ? 'max-h-[84px] overflow-hidden' : ''
        }`}
      >
        {/* Mobile Drag Handle */}
        <button
          type="button"
          onClick={() => setPanelCollapsed((v) => !v)}
          className="flex w-full items-center justify-center py-2.5 md:hidden"
          aria-label="Toggle order panel"
        >
          <span className="h-1.5 w-12 rounded-full bg-neutral-300 dark:bg-neutral-700" />
        </button>

        <div className="overflow-y-auto px-4 pb-5 pt-1 md:p-5">
          {/* Active Ride State */}
          {activePassengerRide ? (
            <div className="space-y-4 animate-fade-in">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                    {activePassengerRide.code} · {t('common.demoData')}
                  </span>
                  <h2 className="mt-0.5 text-lg font-extrabold text-[#171717] dark:text-white">
                    {t(`status.${activePassengerRide.status}`)}
                  </h2>
                </div>
                <StatusBadge status={activePassengerRide.status} />
              </div>

              {activePassengerRide.status === 'searching' ? (
                <div className="rounded-2xl bg-[#F5F5F5] p-4 dark:bg-neutral-800/80">
                  <div className="flex items-center gap-3">
                    <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FFD600]">
                      <span className="absolute inset-0 rounded-2xl bg-[#FFD600] animate-ping opacity-40" />
                      <Search className="relative h-5 w-5 text-[#171717]" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#171717] dark:text-white">
                        {t('status.searching')}
                      </p>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        {t('home.searchingSubtitle', { city: city.names[language] })}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-3.5 dark:border-neutral-700 dark:bg-neutral-800/60">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#171717] text-sm font-extrabold text-[#FFD600] dark:bg-[#FFD600] dark:text-[#171717]">
                      {assignedDriver?.initials ?? 'DR'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h3 className="truncate text-sm font-bold text-[#171717] dark:text-white">
                          {activePassengerRide.driverName ?? 'Driver'}
                        </h3>
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                          <Star className="h-2.5 w-2.5 fill-current" />
                          {assignedDriver?.rating.toFixed(2) ?? '4.9'}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-600 dark:text-neutral-300">
                        {activePassengerRide.vehicleColor} {activePassengerRide.vehicleLabel}
                      </p>
                      <span className="mt-1 inline-block rounded-md border border-neutral-300 bg-white px-2 py-0.5 font-mono text-xs font-bold tracking-wider text-[#171717] dark:border-neutral-600 dark:bg-neutral-900 dark:text-white">
                        {activePassengerRide.vehiclePlate}
                      </span>
                    </div>
                    <CarIcon category={activePassengerRide.category} className="hidden h-9 w-16 sm:block" />
                  </div>

                  {/* Contact Actions */}
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveChatRideId(activePassengerRide.id);
                        setRoute('messages');
                      }}
                      className="uz-btn-primary py-2.5 text-xs"
                    >
                      <MessageSquare className="h-4 w-4" />
                      {t('home.chatWithDriver')}
                    </button>
                    <a
                      href={`tel:${(activePassengerRide.driverPhone ?? '').replace(/\s/g, '')}`}
                      className="uz-btn-secondary py-2.5 text-xs"
                    >
                      <Phone className="h-4 w-4" />
                      {t('home.callDriver')}
                    </a>
                  </div>
                </div>
              )}

              {/* Route Mini Summary */}
              <div className="space-y-2 rounded-2xl bg-[#F5F5F5] p-3 text-xs dark:bg-neutral-800/70">
                <div className="flex items-start gap-2.5">
                  <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#FFD600] ring-2 ring-[#171717]/20" />
                  <div className="min-w-0">
                    <span className="text-[10px] font-semibold uppercase text-neutral-400">
                      {t('home.pickupLabel')}
                    </span>
                    <p className="truncate font-semibold text-[#171717] dark:text-white">
                      {activePassengerRide.pickup.name}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#171717] dark:bg-white" />
                  <div className="min-w-0">
                    <span className="text-[10px] font-semibold uppercase text-neutral-400">
                      {t('home.destLabel')}
                    </span>
                    <p className="truncate font-semibold text-[#171717] dark:text-white">
                      {activePassengerRide.destination.name}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-neutral-200 pt-2 dark:border-neutral-700">
                  <span className="text-neutral-500">
                    {formatDistance(activePassengerRide.distanceKm, language)} ·{' '}
                    {formatDuration(activePassengerRide.durationMin, language)}
                  </span>
                  <span className="text-sm font-extrabold text-[#171717] dark:text-[#FFD600]">
                    {formatUzs(activePassengerRide.fareUzs, language)}
                  </span>
                </div>
              </div>

              {/* Demo Trip Controls */}
              <div className="space-y-2">
                {activePassengerRide.status !== 'searching' &&
                  nextDriverActionStatus(activePassengerRide.status) && (
                    <button
                      type="button"
                      onClick={handleAdvanceDemoStep}
                      className="uz-btn-primary w-full text-xs"
                    >
                      <Sparkles className="h-4 w-4" />
                      {t('home.advanceStatusDemo')}:{' '}
                      {t(`status.${nextDriverActionStatus(activePassengerRide.status)}`)}
                    </button>
                  )}

                <div className="grid grid-cols-2 gap-2">
                  {activePassengerRide.status !== 'searching' && (
                    <button
                      type="button"
                      onClick={handleCompleteDemo}
                      className="uz-btn-secondary py-2 text-xs text-emerald-700 dark:text-emerald-400"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {t('home.completeRideDemo')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => cancelRide(activePassengerRide.id, 'passenger')}
                    className={`uz-btn-secondary py-2 text-xs text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40 ${
                      activePassengerRide.status === 'searching' ? 'col-span-2' : ''
                    }`}
                  >
                    {t('home.cancelRide')}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Booking Composer State */
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-lg font-extrabold tracking-tight text-[#171717] dark:text-white">
                    {t('home.whereTo')}
                  </h1>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    {city.names[language]} · {t('home.demoCarsDisclaimer')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleUseCurrentLocation}
                  title={t('home.useCurrentLocation')}
                  aria-label={t('home.useCurrentLocation')}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5F5F5] text-[#171717] hover:bg-[#FFD600] dark:bg-neutral-800 dark:text-neutral-100 dark:hover:bg-[#FFD600] dark:hover:text-[#171717] transition-colors"
                >
                  <LocateFixed className="h-4 w-4" />
                </button>
              </div>

              {/* Pickup & Destination Inputs */}
              <div className="relative space-y-2">
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-[#FFD600] ring-2 ring-[#171717]/20" />
                  <input
                    type="text"
                    value={pickupQuery}
                    onFocus={() => setFocusedField('pickup')}
                    onChange={(e) => {
                      setPickupQuery(e.target.value);
                      if (pickup) setPickup(null);
                    }}
                    placeholder={t('home.pickupPlaceholder')}
                    className="uz-input pl-9 pr-9 font-medium"
                    aria-label={t('home.pickupLabel')}
                  />
                  {pickupQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setPickupQuery('');
                        setPickup(null);
                        setFocusedField('pickup');
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-[#171717] dark:hover:text-white"
                      aria-label="Clear pickup"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-[#171717] dark:bg-white" />
                  <input
                    type="text"
                    value={destQuery}
                    onFocus={() => setFocusedField('dest')}
                    onChange={(e) => {
                      setDestQuery(e.target.value);
                      if (destination) setDestination(null);
                    }}
                    placeholder={t('home.destPlaceholder')}
                    className="uz-input pl-9 pr-9 font-medium"
                    aria-label={t('home.destLabel')}
                  />
                  {destQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setDestQuery('');
                        setDestination(null);
                        setFocusedField('dest');
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-[#171717] dark:hover:text-white"
                      aria-label="Clear destination"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* Swap Button */}
                <button
                  type="button"
                  onClick={handleSwap}
                  title={t('home.swap')}
                  aria-label={t('home.swap')}
                  className="absolute -right-1.5 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-neutral-200 bg-white text-[#171717] shadow-sm hover:bg-[#FFD600] dark:border-neutral-700 dark:bg-neutral-800 dark:text-white dark:hover:bg-[#FFD600] dark:hover:text-[#171717] transition-colors"
                >
                  <ArrowUpDown className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Validation Error */}
              {formError && (
                <div className="flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Autocomplete Suggestions */}
              {focusedField && (
                <div className="rounded-2xl border border-neutral-200 bg-white p-1.5 shadow-card dark:border-neutral-700 dark:bg-neutral-900">
                  <div className="flex items-center justify-between px-2 pb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-neutral-400">
                      {focusedField === 'pickup' ? t('home.pickupLabel') : t('home.destLabel')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setFocusedField(null)}
                      className="text-[11px] font-semibold text-neutral-400 hover:text-[#171717] dark:hover:text-white"
                    >
                      {t('common.close')}
                    </button>
                  </div>
                  {isSearchingPlaces ? (
                    <div className="space-y-1.5 p-2">
                      <RideCardSkeleton />
                    </div>
                  ) : suggestions.length === 0 ? (
                    <p className="px-3 py-4 text-center text-xs text-neutral-500">
                      {t('home.noSuggestions')}
                    </p>
                  ) : (
                    <div className="max-h-52 space-y-0.5 overflow-y-auto">
                      {suggestions.map((place) => (
                        <button
                          key={place.id}
                          type="button"
                          onClick={() => handleSelectSuggestion(place)}
                          className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left hover:bg-[#F5F5F5] dark:hover:bg-neutral-800 transition-colors"
                        >
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FFD600]/20 text-[#171717] dark:text-[#FFD600]">
                            <MapPin className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#171717] dark:text-white">
                              {place.name}
                            </p>
                            <p className="truncate text-[11px] text-neutral-500">{place.address}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Quick Favorites & Recent Chips */}
              {!focusedField && !destination && (
                <div className="space-y-3">
                  <div>
                    <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-neutral-400">
                      {t('home.favorites')}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {favorites.slice(0, 4).map((fav) => (
                        <button
                          key={fav.id}
                          type="button"
                          onClick={() => {
                            setDestination(fav.place);
                            setDestQuery(fav.place.name);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F5F5] px-3 py-1.5 text-xs font-semibold text-[#171717] hover:bg-[#FFD600] dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-[#FFD600] dark:hover:text-[#171717] transition-colors"
                        >
                          <Heart className="h-3 w-3" />
                          {fav.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {recentDestinations.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-neutral-400">
                        {t('home.recent')}
                      </p>
                      <div className="space-y-1">
                        {recentDestinations.slice(0, 3).map((rec) => (
                          <button
                            key={rec.id}
                            type="button"
                            onClick={() => {
                              setDestination(rec);
                              setDestQuery(rec.name);
                            }}
                            className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left hover:bg-[#F5F5F5] dark:hover:bg-neutral-800 transition-colors"
                          >
                            <Clock className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold text-[#171717] dark:text-white">
                                {rec.name}
                              </p>
                              <p className="truncate text-[11px] text-neutral-500">{rec.address}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Route Preview Summary */}
              {routeResult && (
                <div className="flex items-center justify-between rounded-2xl bg-[#171717] px-3.5 py-2.5 text-white dark:bg-neutral-800">
                  <div className="flex items-center gap-2 text-xs">
                    <Navigation className="h-4 w-4 text-[#FFD600]" />
                    <span className="font-bold">
                      {formatDistance(routeResult.distanceKm, language)}
                    </span>
                    <span className="text-neutral-400">·</span>
                    <span className="text-neutral-200">
                      {formatDuration(routeResult.durationMin, language)}
                    </span>
                  </div>
                  <span className="rounded-md bg-[#FFD600]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#FFD600]">
                    {routeResult.provider === 'simulated' ? t('common.demoData') : routeResult.provider.toUpperCase()}
                  </span>
                </div>
              )}

              {/* Ride Categories */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-neutral-400">
                    {t('home.chooseRide')}
                  </p>
                  {selectedFare && selectedFare.surgeMultiplier > 1 && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                      {t('home.surgeNote', { mult: selectedFare.surgeMultiplier.toFixed(1) })}
                    </span>
                  )}
                </div>

                {isRouting ? (
                  <div className="space-y-2">
                    <RideCardSkeleton />
                    <RideCardSkeleton />
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {fareEstimates.map((est) => {
                      const active = est.category === selectedCategory;
                      return (
                        <button
                          key={est.category}
                          type="button"
                          onClick={() => setSelectedCategory(est.category)}
                          className={`flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left transition-all ${
                            active
                              ? 'border-[#FFD600] bg-[#FFD600]/15 ring-2 ring-[#FFD600]/40 dark:bg-[#FFD600]/10'
                              : 'border-neutral-200/80 bg-white hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-900/60 dark:hover:border-neutral-700'
                          }`}
                        >
                          <CarIcon category={est.category} className="h-9 w-14 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-bold text-[#171717] dark:text-white">
                                {t(`category.${est.category}`)}
                              </span>
                              <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-neutral-500">
                                <Users className="h-3 w-3" />
                                {est.capacity}
                              </span>
                            </div>
                            <p className="truncate text-[11px] text-neutral-500 dark:text-neutral-400">
                              {est.etaMin} {t('common.min')} {t('common.away')} ·{' '}
                              {t(`category.${est.category}.desc`)}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-sm font-extrabold text-[#171717] dark:text-white">
                              {formatUzs(est.fareUzs, language)}
                            </p>
                            {!destination && (
                              <p className="text-[10px] text-neutral-400">~4.2 {t('common.km')}</p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Payment Method */}
              <div className="space-y-1.5">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cash')}
                    className={`flex items-center justify-center gap-2 rounded-2xl border px-3 py-2.5 text-xs font-bold transition-all ${
                      paymentMethod === 'cash'
                        ? 'border-[#171717] bg-[#171717] text-white dark:border-[#FFD600] dark:bg-[#FFD600] dark:text-[#171717]'
                        : 'border-neutral-200 bg-[#F5F5F5] text-neutral-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'
                    }`}
                  >
                    <Banknote className="h-4 w-4" />
                    {t('payment.cash')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('demo_card')}
                    className={`flex items-center justify-center gap-2 rounded-2xl border px-3 py-2.5 text-xs font-bold transition-all ${
                      paymentMethod === 'demo_card'
                        ? 'border-[#171717] bg-[#171717] text-white dark:border-[#FFD600] dark:bg-[#FFD600] dark:text-[#171717]'
                        : 'border-neutral-200 bg-[#F5F5F5] text-neutral-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'
                    }`}
                  >
                    <CreditCard className="h-4 w-4" />
                    {t('payment.demo_card')}
                  </button>
                </div>
                {paymentMethod === 'demo_card' && (
                  <p className="text-center text-[10px] text-neutral-500">
                    {t('payment.demoCardNote')}
                  </p>
                )}
              </div>

              {/* Order CTA */}
              <button
                type="button"
                onClick={handleOrder}
                disabled={isRouting}
                className="uz-btn-primary w-full py-3.5 text-sm font-extrabold shadow-sm"
              >
                {t('home.orderNow', { category: t(`category.${selectedCategory}`) })}
                {selectedFare && destination ? ` · ${formatUzs(selectedFare.fareUzs, language)}` : ''}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Rating Modal after Trip Completion */}
      {ratingRideId && (
        <div className="fixed inset-0 z-[900] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-float dark:bg-[#1B1B1B] animate-slide-up">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFD600]">
              <CheckCircle2 className="h-6 w-6 text-[#171717]" />
            </div>
            <h3 className="text-lg font-extrabold text-[#171717] dark:text-white">
              {t('home.tripCompleted')}
            </h3>
            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
              {t('home.rateYourDriver')}
            </p>

            <div className="my-4 flex items-center justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRatingScore(star)}
                  className="rounded-xl p-1 transition-transform hover:scale-110"
                  aria-label={`${star} stars`}
                >
                  <Star
                    className={`h-8 w-8 ${
                      star <= ratingScore
                        ? 'fill-[#FFD600] text-[#FFD600]'
                        : 'text-neutral-300 dark:text-neutral-600'
                    }`}
                  />
                </button>
              ))}
            </div>

            <textarea
              value={ratingComment}
              onChange={(e) => setRatingComment(e.target.value)}
              placeholder={t('home.ratePlaceholder')}
              rows={3}
              className="uz-input resize-none"
            />

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setRatingRideId(null)}
                className="uz-btn-secondary flex-1 text-sm"
              >
                {t('home.skipRating')}
              </button>
              <button
                type="button"
                onClick={handleSubmitRating}
                className="uz-btn-primary flex-1 text-sm"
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
