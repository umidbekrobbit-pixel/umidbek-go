import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppNotification,
  AppRoute,
  ChatMessage,
  CityId,
  CityInfo,
  Driver,
  FareRule,
  FavoriteAddress,
  Language,
  PaymentMethod,
  PlaceSuggestion,
  RideCategory,
  RideOrder,
  RideStatus,
  SupportRequest,
  ToastMessage,
  UserProfile,
  UserRole,
} from '../types';
import { CITIES as INITIAL_CITIES, getCityById } from '../data/cities';
import {
  createDemoDrivers,
  createInitialFavorites,
  createInitialFareRules,
  createInitialMessages,
  createInitialNotifications,
  createInitialRides,
  createInitialSupportRequests,
  DEMO_ADMIN_PROFILE,
  DEMO_DRIVER_PROFILE,
  DEMO_PASSENGER,
  DEMO_PASSENGERS_LIST,
} from '../data/demoData';
import { clearDemoStorage, loadFromStorage, saveToStorage } from '../services/storage';
import { translate } from '../i18n/translations';
import { generateId, generateOrderCode } from '../utils/format';
import { calculateBearing, interpolatePolyline } from '../utils/geo';
import {
  isActiveRideStatus,
  transitionRideStatus,
  tryAcceptRideAtomically,
} from '../utils/rideState';

interface CreateRideInput {
  pickup: PlaceSuggestion;
  destination: PlaceSuggestion;
  category: RideCategory;
  routePoints: { lat: number; lng: number }[];
  distanceKm: number;
  durationMin: number;
  fareUzs: number;
  paymentMethod: PaymentMethod;
}

interface RegisterDriverInput {
  fullName: string;
  phone: string;
  vehicleMake: string;
  vehicleModel: string;
  plateNumber: string;
  category: RideCategory;
}

interface AppContextValue {
  // Navigation & UI
  route: AppRoute;
  setRoute: (route: AppRoute) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  cityId: CityId;
  setCityId: (id: CityId) => void;
  cities: CityInfo[];
  toggleCityActive: (id: CityId) => void;
  role: UserRole;
  switchRole: (role: UserRole) => void;
  isDemoMode: boolean;
  loggedOut: boolean;
  logoutDemo: () => void;
  loginDemoPassenger: () => void;
  activeChatRideId: string | null;
  setActiveChatRideId: (id: string | null) => void;
  toasts: ToastMessage[];
  showToast: (message: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;

  // Entities
  passengerProfile: UserProfile;
  updatePassengerProfile: (patch: Partial<UserProfile>) => void;
  passengers: UserProfile[];
  drivers: Driver[];
  currentDriverId: string | null;
  driverAuthenticated: boolean;
  loginAsDemoDriver: (driverId?: string) => void;
  registerDemoDriver: (input: RegisterDriverInput) => void;
  toggleDriverOnline: (driverId: string) => void;
  toggleDriverApproved: (driverId: string) => void;

  rides: RideOrder[];
  activePassengerRide: RideOrder | null;
  fareRules: FareRule[];
  updateFareRule: (id: string, patch: Partial<FareRule>) => void;
  favorites: FavoriteAddress[];
  addFavorite: (label: string, icon: FavoriteAddress['icon'], place: PlaceSuggestion) => void;
  removeFavorite: (id: string) => void;
  recentDestinations: PlaceSuggestion[];

  // Booking Actions
  createRide: (input: CreateRideInput) => RideOrder;
  cancelRide: (rideId: string, actorRole?: UserRole, note?: string) => void;
  advanceRideStatus: (rideId: string, nextStatus: RideStatus, actorRole: UserRole) => { ok: boolean; error?: string };
  acceptRideAsDriver: (rideId: string, driverId: string) => { ok: boolean; reason?: string };
  declineRideAsDriver: (rideId: string, driverId: string) => void;
  rateRide: (rideId: string, score: number, comment?: string) => void;
  pendingRebook: { pickup: PlaceSuggestion; destination: PlaceSuggestion; category: RideCategory } | null;
  requestRebook: (ride: RideOrder) => void;
  clearPendingRebook: () => void;

  // Messaging & Notifications
  messages: ChatMessage[];
  unreadMessagesCount: number;
  sendMessage: (rideId: string, text: string) => boolean;
  markRideMessagesRead: (rideId: string) => void;
  notifications: AppNotification[];
  unreadNotificationsCount: number;
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;

  // Support
  supportRequests: SupportRequest[];
  submitSupportRequest: (subject: string, message: string) => void;
  updateSupportStatus: (id: string, status: SupportRequest['status']) => void;

  // Utilities
  resetAllDemoData: () => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const defaultCity = (import.meta.env.VITE_DEFAULT_CITY as CityId) || 'urganch';
  const validDefaultCity: CityId = INITIAL_CITIES.some((c) => c.id === defaultCity) ? defaultCity : 'urganch';

  const [language, setLanguageState] = useState<Language>(() => loadFromStorage<Language>('lang', 'uz'));
  const [darkMode, setDarkMode] = useState<boolean>(() => loadFromStorage<boolean>('dark', false));
  const [cityId, setCityIdState] = useState<CityId>(() => loadFromStorage<CityId>('city', validDefaultCity));
  const [cities, setCities] = useState<CityInfo[]>(() =>
    INITIAL_CITIES.map((c) => {
      const savedActive = loadFromStorage<Record<string, boolean>>('cityActive', {});
      return savedActive[c.id] === undefined ? c : { ...c, active: savedActive[c.id] };
    })
  );
  const [role, setRole] = useState<UserRole>('passenger');
  const [route, setRoute] = useState<AppRoute>('home');
  const [loggedOut, setLoggedOut] = useState(false);

  const [passengerProfile, setPassengerProfile] = useState<UserProfile>(() =>
    loadFromStorage<UserProfile>('passenger', DEMO_PASSENGER)
  );
  const [passengers] = useState<UserProfile[]>(DEMO_PASSENGERS_LIST);

  const [drivers, setDrivers] = useState<Driver[]>(() =>
    loadFromStorage<Driver[]>('drivers', createDemoDrivers(validDefaultCity))
  );
  const [currentDriverId, setCurrentDriverId] = useState<string>('drv-1');
  const [driverAuthenticated, setDriverAuthenticated] = useState<boolean>(true);

  const [rides, setRides] = useState<RideOrder[]>(() =>
    loadFromStorage<RideOrder[]>('rides', createInitialRides())
  );
  const [fareRules, setFareRules] = useState<FareRule[]>(() =>
    loadFromStorage<FareRule[]>('fareRules', createInitialFareRules())
  );
  const [favorites, setFavorites] = useState<FavoriteAddress[]>(() =>
    loadFromStorage<FavoriteAddress[]>('favorites', createInitialFavorites())
  );
  const [recentDestinations, setRecentDestinations] = useState<PlaceSuggestion[]>(() =>
    loadFromStorage<PlaceSuggestion[]>('recents', [
      getCityById('urganch').landmarks[0],
      getCityById('urganch').landmarks[2],
      getCityById('urganch').landmarks[9],
    ])
  );
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    loadFromStorage<ChatMessage[]>('messages', createInitialMessages())
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    loadFromStorage<AppNotification[]>('notifications', createInitialNotifications())
  );
  const [supportRequests, setSupportRequests] = useState<SupportRequest[]>(() =>
    loadFromStorage<SupportRequest[]>('support', createInitialSupportRequests())
  );

  const [activeChatRideId, setActiveChatRideId] = useState<string | null>(null);
  const [pendingRebook, setPendingRebook] = useState<{
    pickup: PlaceSuggestion;
    destination: PlaceSuggestion;
    category: RideCategory;
  } | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) => translate(language, key, params),
    [language]
  );

  const showToast = useCallback((message: string, type: ToastMessage['type'] = 'info') => {
    const id = generateId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Apply dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    saveToStorage('dark', darkMode);
  }, [darkMode]);

  // Persist slices
  useEffect(() => saveToStorage('lang', language), [language]);
  useEffect(() => saveToStorage('city', cityId), [cityId]);
  useEffect(() => saveToStorage('passenger', passengerProfile), [passengerProfile]);
  useEffect(() => saveToStorage('drivers', drivers), [drivers]);
  useEffect(() => saveToStorage('rides', rides), [rides]);
  useEffect(() => saveToStorage('fareRules', fareRules), [fareRules]);
  useEffect(() => saveToStorage('favorites', favorites), [favorites]);
  useEffect(() => saveToStorage('recents', recentDestinations), [recentDestinations]);
  useEffect(() => saveToStorage('messages', messages), [messages]);
  useEffect(() => saveToStorage('notifications', notifications), [notifications]);
  useEffect(() => saveToStorage('support', supportRequests), [supportRequests]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    setPassengerProfile((prev) => ({ ...prev, preferredLanguage: lang }));
  }, []);

  const toggleDarkMode = useCallback(() => setDarkMode((prev) => !prev), []);

  // Reposition demo cars around the newly chosen city center
  const setCityId = useCallback((nextCityId: CityId) => {
    setCityIdState(nextCityId);
    const oldCityCenter = getCityById(cityId).center;
    const newCityCenter = getCityById(nextCityId).center;
    if (nextCityId !== cityId) {
      setDrivers((prev) =>
        prev.map((d) => ({
          ...d,
          cityId: nextCityId,
          location: {
            lat: Number((newCityCenter.lat + (d.location.lat - oldCityCenter.lat)).toFixed(6)),
            lng: Number((newCityCenter.lng + (d.location.lng - oldCityCenter.lng)).toFixed(6)),
          },
        }))
      );
    }
  }, [cityId]);

  const toggleCityActive = useCallback((id: CityId) => {
    setCities((prev) => {
      const updated = prev.map((c) => (c.id === id ? { ...c, active: !c.active } : c));
      const activeMap: Record<string, boolean> = {};
      updated.forEach((c) => { activeMap[c.id] = c.active; });
      saveToStorage('cityActive', activeMap);
      return updated;
    });
  }, []);

  const switchRole = useCallback((nextRole: UserRole) => {
    setRole(nextRole);
    if (nextRole === 'driver') {
      setRoute('driver');
    } else if (nextRole === 'admin') {
      setRoute('admin');
    } else {
      setRoute('home');
    }
  }, []);

  const pushNotification = useCallback(
    (notif: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => {
      setNotifications((prev) => [
        {
          ...notif,
          id: generateId('notif'),
          createdAt: new Date().toISOString(),
          read: false,
        },
        ...prev,
      ]);
    },
    []
  );

  // Subtle live movement simulation for online demo cars
  const ridesRef = useRef(rides);
  ridesRef.current = rides;
  const cityRef = useRef(cityId);
  cityRef.current = cityId;

  useEffect(() => {
    const timer = window.setInterval(() => {
      const center = getCityById(cityRef.current).center;
      const activeRides = ridesRef.current.filter(
        (r) => r.driverId && isActiveRideStatus(r.status)
      );
      const assignedMap = new Map<string, RideOrder>();
      activeRides.forEach((r) => {
        if (r.driverId) assignedMap.set(r.driverId, r);
      });

      setDrivers((prev) =>
        prev.map((d) => {
          if (!d.online) return d;
          const activeRide = assignedMap.get(d.id);
          if (activeRide) {
            // Move assigned driver smoothly along pickup or trip route
            if (activeRide.status === 'driver_arriving') {
              const stepLat = (activeRide.pickup.lat - d.location.lat) * 0.18;
              const stepLng = (activeRide.pickup.lng - d.location.lng) * 0.18;
              const nextLoc = {
                lat: d.location.lat + stepLat,
                lng: d.location.lng + stepLng,
              };
              return {
                ...d,
                location: nextLoc,
                heading: calculateBearing(d.location, activeRide.pickup),
              };
            }
            if (activeRide.status === 'trip_in_progress' && activeRide.routePoints.length > 1) {
              const progress = Math.min(1, (activeRide.driverProgress ?? 0) + 0.08);
              const { point, heading } = interpolatePolyline(activeRide.routePoints, progress);
              return { ...d, location: point, heading };
            }
            return d;
          }

          // Idle cruising drift around city center
          const driftLat = (Math.random() - 0.5) * 0.0014;
          const driftLng = (Math.random() - 0.5) * 0.0014;
          let nextLat = d.location.lat + driftLat;
          let nextLng = d.location.lng + driftLng;
          // Gently pull back if drifting too far (~3 km) from city center
          if (Math.abs(nextLat - center.lat) > 0.022) nextLat = center.lat + Math.sign(nextLat - center.lat) * 0.018;
          if (Math.abs(nextLng - center.lng) > 0.026) nextLng = center.lng + Math.sign(nextLng - center.lng) * 0.021;
          const heading = calculateBearing(d.location, { lat: nextLat, lng: nextLng });
          return {
            ...d,
            location: { lat: Number(nextLat.toFixed(6)), lng: Number(nextLng.toFixed(6)) },
            heading,
          };
        })
      );

      // Advance trip progress for in-progress rides
      setRides((prev) =>
        prev.map((r) => {
          if (r.status === 'trip_in_progress') {
            const nextProg = Math.min(1, (r.driverProgress ?? 0) + 0.08);
            return { ...r, driverProgress: nextProg };
          }
          return r;
        })
      );
    }, 2600);

    return () => window.clearInterval(timer);
  }, []);

  const activePassengerRide = useMemo(() => {
    return (
      rides.find(
        (r) => r.passengerId === passengerProfile.id && isActiveRideStatus(r.status)
      ) ?? null
    );
  }, [rides, passengerProfile.id]);

  // Create a ride order (Passenger)
  const createRide = useCallback(
    (input: CreateRideInput): RideOrder => {
      const now = new Date().toISOString();
      const newRide: RideOrder = {
        id: generateId('ride'),
        code: generateOrderCode(),
        passengerId: passengerProfile.id,
        passengerName: passengerProfile.fullName,
        passengerPhone: passengerProfile.phone,
        driverId: null,
        cityId,
        category: input.category,
        pickup: input.pickup,
        destination: input.destination,
        routePoints: input.routePoints,
        distanceKm: input.distanceKm,
        durationMin: input.durationMin,
        fareUzs: input.fareUzs,
        paymentMethod: input.paymentMethod,
        status: 'searching',
        statusHistory: [{ status: 'searching', at: now, actorRole: 'passenger' }],
        createdAt: now,
        updatedAt: now,
        isDemo: true,
        declinedByDriverIds: [],
        driverProgress: 0,
      };

      setRides((prev) => [newRide, ...prev]);
      setRecentDestinations((prev) => {
        const filtered = prev.filter((p) => p.name !== input.destination.name);
        return [input.destination, ...filtered].slice(0, 6);
      });

      pushNotification({
        userId: DEMO_DRIVER_PROFILE.id,
        role: 'driver',
        titleKey: 'notif.newOrderTitle',
        bodyKey: 'notif.newOrderBody',
        params: { category: t(`category.${input.category}`), code: newRide.code },
        kind: 'status',
        rideId: newRide.id,
      });

      showToast(t('home.orderCreated', { code: newRide.code }), 'success');

      // In demo mode, automatically simulate a nearby driver accepting after 3.2s
      // if the user is viewing Passenger mode and hasn't cancelled it.
      window.setTimeout(() => {
        setRides((currentRides) => {
          const stillSearching = currentRides.find(
            (r) => r.id === newRide.id && r.status === 'searching' && r.driverId === null
          );
          if (!stillSearching) return currentRides;

          // Pick closest online approved driver matching category or any online approved driver
          const candidate =
            drivers.find((d) => d.online && d.approved && d.vehicle.category === input.category) ??
            drivers.find((d) => d.online && d.approved);
          if (!candidate) return currentRides;

          const res = tryAcceptRideAtomically(currentRides, newRide.id, {
            id: candidate.id,
            fullName: candidate.fullName,
            phone: candidate.phone,
            vehicleLabel: `${candidate.vehicle.make} ${candidate.vehicle.model}`,
            vehiclePlate: candidate.vehicle.plateNumber,
            vehicleColor: candidate.vehicle.color,
          });
          if (!res.ok) return currentRides;

          // Also transition to driver_arriving immediately after assignment for lively UX
          const arriving = transitionRideStatus(res.acceptedRide, 'driver_arriving', 'driver');
          const finalRide = arriving.ok ? arriving.ride : res.acceptedRide;

          pushNotification({
            userId: passengerProfile.id,
            role: 'passenger',
            titleKey: 'notif.rideAssignedTitle',
            bodyKey: 'notif.rideAssignedBody',
            params: { driver: candidate.fullName, code: newRide.code },
            kind: 'status',
            rideId: newRide.id,
          });

          showToast(t('home.driverFound'), 'success');
          return res.rides.map((r) => (r.id === newRide.id ? finalRide : r));
        });
      }, 3200);

      return newRide;
    },
    [cityId, drivers, passengerProfile, pushNotification, showToast, t]
  );

  const acceptRideAsDriver = useCallback(
    (rideId: string, driverId: string) => {
      const driver = drivers.find((d) => d.id === driverId);
      if (!driver) return { ok: false, reason: 'driver_not_found' };

      let outcome: { ok: boolean; reason?: string } = { ok: false };
      setRides((prev) => {
        const res = tryAcceptRideAtomically(prev, rideId, {
          id: driver.id,
          fullName: driver.fullName,
          phone: driver.phone,
          vehicleLabel: `${driver.vehicle.make} ${driver.vehicle.model}`,
          vehiclePlate: driver.vehicle.plateNumber,
          vehicleColor: driver.vehicle.color,
        });
        if (!res.ok) {
          outcome = { ok: false, reason: res.reason };
          return prev;
        }
        outcome = { ok: true };
        pushNotification({
          userId: res.acceptedRide.passengerId,
          role: 'passenger',
          titleKey: 'notif.rideAssignedTitle',
          bodyKey: 'notif.rideAssignedBody',
          params: { driver: driver.fullName, code: res.acceptedRide.code },
          kind: 'status',
          rideId: res.acceptedRide.id,
        });
        return res.rides;
      });

      if (outcome.ok) {
        const accepted = rides.find((r) => r.id === rideId);
        showToast(t('driver.acceptedToast', { code: accepted?.code ?? '' }), 'success');
      } else {
        showToast(t('driver.alreadyAssigned'), 'warning');
      }
      return outcome;
    },
    [drivers, pushNotification, rides, showToast, t]
  );

  const declineRideAsDriver = useCallback(
    (rideId: string, driverId: string) => {
      setRides((prev) =>
        prev.map((r) =>
          r.id === rideId && !r.declinedByDriverIds.includes(driverId)
            ? { ...r, declinedByDriverIds: [...r.declinedByDriverIds, driverId] }
            : r
        )
      );
      showToast(t('driver.declinedToast'), 'info');
    },
    [showToast, t]
  );

  const advanceRideStatus = useCallback(
    (rideId: string, nextStatus: RideStatus, actorRole: UserRole) => {
      let result: { ok: boolean; error?: string } = { ok: false };
      let updatedRide: RideOrder | null = null;

      setRides((prev) =>
        prev.map((r) => {
          if (r.id !== rideId) return r;
          const res = transitionRideStatus(r, nextStatus, actorRole);
          if (!res.ok) {
            result = { ok: false, error: res.error };
            return r;
          }
          result = { ok: true };
          updatedRide = res.ride;
          if (nextStatus === 'trip_in_progress') {
            updatedRide = { ...updatedRide, driverProgress: 0 };
          }
          if (nextStatus === 'completed') {
            updatedRide = { ...updatedRide, driverProgress: 1 };
          }
          return updatedRide;
        })
      );

      if (updatedRide) {
        const ride = updatedRide as RideOrder;
        if (nextStatus === 'driver_arrived') {
          pushNotification({
            userId: ride.passengerId,
            role: 'passenger',
            titleKey: 'notif.driverArrivedTitle',
            bodyKey: 'notif.driverArrivedBody',
            params: { code: ride.code },
            kind: 'arrival',
            rideId: ride.id,
          });
        } else if (nextStatus === 'completed') {
          // Credit driver earnings in demo state
          if (ride.driverId) {
            setDrivers((prev) =>
              prev.map((d) =>
                d.id === ride.driverId
                  ? {
                      ...d,
                      totalTrips: d.totalTrips + 1,
                      todayEarningsUzs: d.todayEarningsUzs + ride.fareUzs,
                    }
                  : d
              )
            );
          }
          pushNotification({
            userId: ride.passengerId,
            role: 'passenger',
            titleKey: 'notif.rideCompletedTitle',
            bodyKey: 'notif.rideCompletedBody',
            params: { code: ride.code },
            kind: 'completed',
            rideId: ride.id,
          });
        }
      }

      return result;
    },
    [pushNotification]
  );

  const cancelRide = useCallback(
    (rideId: string, actorRole: UserRole = 'passenger', note?: string) => {
      const ride = rides.find((r) => r.id === rideId);
      if (!ride) return;
      const res = transitionRideStatus(ride, 'cancelled', actorRole, note);
      if (!res.ok) return;
      setRides((prev) => prev.map((r) => (r.id === rideId ? res.ride : r)));
      pushNotification({
        userId: ride.passengerId,
        role: 'passenger',
        titleKey: 'notif.rideCancelledTitle',
        bodyKey: 'notif.rideCancelledBody',
        params: { code: ride.code },
        kind: 'status',
        rideId: ride.id,
      });
      showToast(t('home.orderCancelled', { code: ride.code }), 'warning');
    },
    [pushNotification, rides, showToast, t]
  );

  const rateRide = useCallback(
    (rideId: string, score: number, comment?: string) => {
      const ride = rides.find((r) => r.id === rideId);
      if (!ride) return;
      setRides((prev) =>
        prev.map((r) =>
          r.id === rideId ? { ...r, rating: score, reviewComment: comment?.trim() || undefined } : r
        )
      );
      if (ride.driverId) {
        setDrivers((prev) =>
          prev.map((d) => {
            if (d.id !== ride.driverId) return d;
            const nextRating = Number(((d.rating * 19 + score) / 20).toFixed(2));
            return {
              ...d,
              rating: nextRating,
              reviews: comment?.trim()
                ? [
                    {
                      id: generateId('rev'),
                      passengerName: passengerProfile.fullName,
                      rating: score,
                      comment: comment.trim(),
                      createdAt: new Date().toISOString(),
                    },
                    ...d.reviews,
                  ]
                : d.reviews,
            };
          })
        );
      }
      showToast(t('home.ratingThanks'), 'success');
    },
    [passengerProfile.fullName, rides, showToast, t]
  );

  const requestRebook = useCallback((ride: RideOrder) => {
    setPendingRebook({
      pickup: ride.pickup,
      destination: ride.destination,
      category: ride.category,
    });
    setRole('passenger');
    setRoute('home');
  }, []);

  const clearPendingRebook = useCallback(() => setPendingRebook(null), []);

  // Driver controls
  const loginAsDemoDriver = useCallback((driverId?: string) => {
    if (driverId) setCurrentDriverId(driverId);
    setDriverAuthenticated(true);
    setRole('driver');
    setRoute('driver');
  }, []);

  const registerDemoDriver = useCallback(
    (input: RegisterDriverInput) => {
      const id = generateId('drv');
      const center = getCityById(cityId).center;
      const initials = input.fullName
        .split(' ')
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
      const newDriver: Driver = {
        id,
        profileId: `user-${id}`,
        fullName: input.fullName,
        phone: input.phone,
        initials: initials || 'DR',
        avatarColor: '#FFD600',
        licenseNumber: `UZ-DEMO-${Math.floor(100000 + Math.random() * 899999)}`,
        approved: false,
        online: false,
        rating: 5.0,
        totalTrips: 0,
        todayEarningsUzs: 0,
        cityId,
        location: { lat: center.lat + 0.003, lng: center.lng - 0.002 },
        heading: 0,
        vehicle: {
          id: generateId('veh'),
          driverId: id,
          make: input.vehicleMake,
          model: input.vehicleModel,
          year: 2024,
          color: 'White',
          plateNumber: input.plateNumber.toUpperCase(),
          category: input.category,
          capacity: input.category === 'xl' ? 6 : 4,
        },
        isDemo: true,
        reviews: [],
      };
      setDrivers((prev) => [newDriver, ...prev]);
      setCurrentDriverId(id);
      setDriverAuthenticated(true);
      showToast(t('driver.registerSuccess'), 'success');
    },
    [cityId, showToast, t]
  );

  const toggleDriverOnline = useCallback((driverId: string) => {
    setDrivers((prev) =>
      prev.map((d) => (d.id === driverId ? { ...d, online: !d.online } : d))
    );
  }, []);

  const toggleDriverApproved = useCallback(
    (driverId: string) => {
      setDrivers((prev) =>
        prev.map((d) =>
          d.id === driverId
            ? { ...d, approved: !d.approved, online: d.approved ? false : d.online }
            : d
        )
      );
      showToast(t('admin.driverApprovedToast'), 'success');
    },
    [showToast, t]
  );

  // Profile & Favorites
  const updatePassengerProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      setPassengerProfile((prev) => {
        const nextName = patch.fullName ?? prev.fullName;
        const initials = nextName
          .split(' ')
          .filter(Boolean)
          .map((w) => w[0])
          .join('')
          .slice(0, 2)
          .toUpperCase();
        return { ...prev, ...patch, initials: initials || prev.initials };
      });
      showToast(t('profile.saved'), 'success');
    },
    [showToast, t]
  );

  const addFavorite = useCallback(
    (label: string, icon: FavoriteAddress['icon'], place: PlaceSuggestion) => {
      setFavorites((prev) => [
        { id: generateId('fav'), userId: passengerProfile.id, label, icon, place },
        ...prev,
      ]);
      showToast(t('profile.favAdded'), 'success');
    },
    [passengerProfile.id, showToast, t]
  );

  const removeFavorite = useCallback(
    (id: string) => {
      setFavorites((prev) => prev.filter((f) => f.id !== id));
      showToast(t('profile.favRemoved'), 'info');
    },
    [showToast, t]
  );

  // Messaging (strictly scoped to ride participants)
  const currentUserProfile = useMemo(() => {
    if (role === 'admin') return DEMO_ADMIN_PROFILE;
    if (role === 'driver') {
      const drv = drivers.find((d) => d.id === currentDriverId);
      return {
        ...DEMO_DRIVER_PROFILE,
        id: drv?.profileId ?? DEMO_DRIVER_PROFILE.id,
        fullName: drv?.fullName ?? DEMO_DRIVER_PROFILE.fullName,
      };
    }
    return passengerProfile;
  }, [currentDriverId, drivers, passengerProfile, role]);

  const sendMessage = useCallback(
    (rideId: string, rawText: string): boolean => {
      const text = rawText.trim();
      if (!text) return false;
      const ride = rides.find((r) => r.id === rideId);
      if (!ride || !ride.driverId) return false;

      const driverObj = drivers.find((d) => d.id === ride.driverId);
      const isPassengerSending = role === 'passenger';
      const senderId = isPassengerSending ? passengerProfile.id : (driverObj?.profileId ?? DEMO_DRIVER_PROFILE.id);
      const recipientId = isPassengerSending ? (driverObj?.profileId ?? DEMO_DRIVER_PROFILE.id) : ride.passengerId;

      const msg: ChatMessage = {
        id: generateId('msg'),
        rideId,
        senderId,
        senderRole: role,
        senderName: isPassengerSending ? passengerProfile.fullName : (driverObj?.fullName ?? 'Driver'),
        recipientId,
        text,
        createdAt: new Date().toISOString(),
        read: false,
      };
      setMessages((prev) => [...prev, msg]);

      pushNotification({
        userId: recipientId,
        role: isPassengerSending ? 'driver' : 'passenger',
        titleKey: 'notif.newMessageTitle',
        bodyKey: 'notif.newMessageBody',
        params: { sender: msg.senderName, preview: text.slice(0, 40) },
        kind: 'message',
        rideId,
      });
      return true;
    },
    [drivers, passengerProfile, pushNotification, rides, role]
  );

  const markRideMessagesRead = useCallback(
    (rideId: string) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.rideId === rideId && m.senderRole !== role && !m.read ? { ...m, read: true } : m
        )
      );
    },
    [role]
  );

  const unreadMessagesCount = useMemo(
    () => messages.filter((m) => !m.read && m.senderRole !== role).length,
    [messages, role]
  );

  const unreadNotificationsCount = useMemo(
    () =>
      notifications.filter((n) => !n.read && (n.role === role || role === 'admin')).length,
    [notifications, role]
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  // Fare Rules
  const updateFareRule = useCallback(
    (id: string, patch: Partial<FareRule>) => {
      setFareRules((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
      showToast(t('admin.fareUpdated'), 'success');
    },
    [showToast, t]
  );

  // Support Requests
  const submitSupportRequest = useCallback(
    (subject: string, message: string) => {
      setSupportRequests((prev) => [
        {
          id: generateId('sup'),
          userId: currentUserProfile.id,
          userName: currentUserProfile.fullName,
          userRole: role,
          subject: subject.trim(),
          message: message.trim(),
          status: 'open',
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      showToast(t('profile.supportSent'), 'success');
    },
    [currentUserProfile, role, showToast, t]
  );

  const updateSupportStatus = useCallback(
    (id: string, status: SupportRequest['status']) => {
      setSupportRequests((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
      showToast(t('admin.supportUpdated'), 'success');
    },
    [showToast, t]
  );

  const logoutDemo = useCallback(() => {
    setLoggedOut(true);
    setRole('passenger');
    setRoute('profile');
  }, []);

  const loginDemoPassenger = useCallback(() => {
    setLoggedOut(false);
    setRole('passenger');
    setRoute('home');
  }, []);

  const resetAllDemoData = useCallback(() => {
    clearDemoStorage();
    setCityIdState('urganch');
    setDrivers(createDemoDrivers('urganch'));
    setRides(createInitialRides());
    setFareRules(createInitialFareRules());
    setFavorites(createInitialFavorites());
    setMessages(createInitialMessages());
    setNotifications(createInitialNotifications());
    setSupportRequests(createInitialSupportRequests());
    setPassengerProfile(DEMO_PASSENGER);
    setLoggedOut(false);
    showToast('Demo data reset', 'info');
  }, [showToast]);

  const value: AppContextValue = {
    route,
    setRoute,
    language,
    setLanguage,
    darkMode,
    toggleDarkMode,
    cityId,
    setCityId,
    cities,
    toggleCityActive,
    role,
    switchRole,
    isDemoMode: true,
    loggedOut,
    logoutDemo,
    loginDemoPassenger,
    activeChatRideId,
    setActiveChatRideId,
    toasts,
    showToast,
    dismissToast,
    passengerProfile,
    updatePassengerProfile,
    passengers,
    drivers,
    currentDriverId,
    driverAuthenticated,
    loginAsDemoDriver,
    registerDemoDriver,
    toggleDriverOnline,
    toggleDriverApproved,
    rides,
    activePassengerRide,
    fareRules,
    updateFareRule,
    favorites,
    addFavorite,
    removeFavorite,
    recentDestinations,
    createRide,
    cancelRide,
    advanceRideStatus,
    acceptRideAsDriver,
    declineRideAsDriver,
    rateRide,
    pendingRebook,
    requestRebook,
    clearPendingRebook,
    messages,
    unreadMessagesCount,
    sendMessage,
    markRideMessagesRead,
    notifications,
    unreadNotificationsCount,
    markAllNotificationsRead,
    markNotificationRead,
    supportRequests,
    submitSupportRequest,
    updateSupportStatus,
    resetAllDemoData,
    t,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
