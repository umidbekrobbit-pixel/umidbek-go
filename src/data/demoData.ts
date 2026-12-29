import {
  AppNotification,
  ChatMessage,
  CityId,
  Driver,
  FareRule,
  FavoriteAddress,
  RideCategory,
  RideOrder,
  SupportRequest,
  UserProfile,
} from '../types';
import { buildSimulatedRoute } from '../utils/geo';
import { getCityById } from './cities';

export const DEMO_PASSENGER: UserProfile = {
  id: 'user-pass-1',
  role: 'passenger',
  fullName: 'Dilshod Karimov',
  phone: '+998 91 422 18 09',
  email: 'dilshod.demo@uzgo.uz',
  initials: 'DK',
  preferredLanguage: 'uz',
  defaultPayment: 'cash',
  notificationsEnabled: true,
  arrivalAlerts: true,
  promoAlerts: true,
  isDemo: true,
  createdAt: '2026-09-12T08:00:00Z',
};

export const DEMO_DRIVER_PROFILE: UserProfile = {
  id: 'user-drv-1',
  role: 'driver',
  fullName: 'Jasur Raximov',
  phone: '+998 90 555 01 12',
  email: 'jasur.driver@uzgo.uz',
  initials: 'JR',
  preferredLanguage: 'uz',
  defaultPayment: 'cash',
  notificationsEnabled: true,
  arrivalAlerts: true,
  promoAlerts: false,
  isDemo: true,
  createdAt: '2026-05-03T10:15:00Z',
};

export const DEMO_ADMIN_PROFILE: UserProfile = {
  id: 'user-admin-1',
  role: 'admin',
  fullName: 'Malika Yusupova',
  phone: '+998 93 100 00 01',
  email: 'admin.demo@uzgo.uz',
  initials: 'MY',
  preferredLanguage: 'en',
  defaultPayment: 'demo_card',
  notificationsEnabled: true,
  arrivalAlerts: true,
  promoAlerts: false,
  isDemo: true,
  createdAt: '2026-01-10T09:00:00Z',
};

export const DEMO_PASSENGERS_LIST: UserProfile[] = [
  DEMO_PASSENGER,
  {
    id: 'user-pass-2',
    role: 'passenger',
    fullName: 'Sevara Matyoqubova',
    phone: '+998 99 771 42 15',
    email: 'sevara.demo@uzgo.uz',
    initials: 'SM',
    preferredLanguage: 'uz',
    defaultPayment: 'demo_card',
    notificationsEnabled: true,
    arrivalAlerts: true,
    promoAlerts: true,
    isDemo: true,
    createdAt: '2026-08-21T14:20:00Z',
  },
  {
    id: 'user-pass-3',
    role: 'passenger',
    fullName: 'Otabek Jumaniyozov',
    phone: '+998 97 308 11 29',
    email: 'otabek.demo@uzgo.uz',
    initials: 'OJ',
    preferredLanguage: 'ru',
    defaultPayment: 'cash',
    notificationsEnabled: true,
    arrivalAlerts: true,
    promoAlerts: false,
    isDemo: true,
    createdAt: '2026-10-02T11:45:00Z',
  },
  {
    id: 'user-pass-4',
    role: 'passenger',
    fullName: 'Nigora Sultanova',
    phone: '+998 93 644 09 30',
    email: 'nigora.demo@uzgo.uz',
    initials: 'NS',
    preferredLanguage: 'en',
    defaultPayment: 'demo_card',
    notificationsEnabled: false,
    arrivalAlerts: true,
    promoAlerts: false,
    isDemo: true,
    createdAt: '2026-11-11T09:30:00Z',
  },
];

// 12 realistic demo cars positioned around Urganch
const DRIVER_SEEDS: Array<{
  id: string;
  name: string;
  initials: string;
  phone: string;
  make: string;
  model: string;
  year: number;
  color: string;
  plate: string;
  category: RideCategory;
  capacity: number;
  dLat: number;
  dLng: number;
  heading: number;
  rating: number;
  trips: number;
  earnings: number;
  approved: boolean;
  online: boolean;
}> = [
  { id: 'drv-1', name: 'Jasur Raximov', initials: 'JR', phone: '+998 90 555 01 12', make: 'Chevrolet', model: 'Cobalt', year: 2023, color: 'White', plate: '90 A 771 DA', category: 'economy', capacity: 4, dLat: 0.0048, dLng: 0.0032, heading: 45, rating: 4.92, trips: 1248, earnings: 315000, approved: true, online: true },
  { id: 'drv-2', name: 'Sanjar Bobojonov', initials: 'SB', phone: '+998 91 204 33 10', make: 'Chevrolet', model: 'Gentra', year: 2022, color: 'Silver', plate: '90 B 412 FA', category: 'comfort', capacity: 4, dLat: -0.0052, dLng: 0.0074, heading: 120, rating: 4.88, trips: 965, earnings: 280000, approved: true, online: true },
  { id: 'drv-3', name: 'Alisher Qurbonov', initials: 'AQ', phone: '+998 93 488 19 20', make: 'Chevrolet', model: 'Onix', year: 2024, color: 'Black', plate: '90 C 908 KA', category: 'comfort', capacity: 4, dLat: 0.0091, dLng: -0.0061, heading: 210, rating: 4.95, trips: 612, earnings: 392000, approved: true, online: true },
  { id: 'drv-4', name: 'Farrux Sobirov', initials: 'FS', phone: '+998 99 301 88 45', make: 'Chevrolet', model: 'Malibu 2', year: 2023, color: 'Black', plate: '90 Z 007 AA', category: 'business', capacity: 4, dLat: 0.0021, dLng: -0.0095, heading: 90, rating: 4.98, trips: 428, earnings: 540000, approved: true, online: true },
  { id: 'drv-5', name: 'Bekzod Xudoyberganov', initials: 'BX', phone: '+998 90 421 77 14', make: 'Chevrolet', model: 'Tracker', year: 2024, color: 'Gray', plate: '90 D 325 MA', category: 'xl', capacity: 6, dLat: -0.0085, dLng: -0.0044, heading: 330, rating: 4.84, trips: 531, earnings: 410000, approved: true, online: true },
  { id: 'drv-6', name: 'Rustam Matchanov', initials: 'RM', phone: '+998 97 512 60 09', make: 'Chevrolet', model: 'Nexia 3', year: 2021, color: 'White', plate: '90 E 519 NA', category: 'economy', capacity: 4, dLat: 0.0112, dLng: 0.0088, heading: 185, rating: 4.79, trips: 1502, earnings: 245000, approved: true, online: true },
  { id: 'drv-7', name: 'Doston Allaberganov', initials: 'DA', phone: '+998 91 992 14 02', make: 'Kia', model: 'K5', year: 2024, color: 'Pearl White', plate: '90 K 505 PA', category: 'business', capacity: 4, dLat: -0.0031, dLng: -0.0141, heading: 60, rating: 4.97, trips: 344, earnings: 495000, approved: true, online: true },
  { id: 'drv-8', name: 'Umidbek Ro\'zmetov', initials: 'UR', phone: '+998 93 778 21 56', make: 'Chevrolet', model: 'Spark', year: 2021, color: 'Yellow', plate: '90 H 214 QA', category: 'economy', capacity: 4, dLat: 0.0067, dLng: 0.0132, heading: 275, rating: 4.82, trips: 1120, earnings: 198000, approved: true, online: true },
  { id: 'drv-9', name: 'Sherzod Bekchanov', initials: 'SB', phone: '+998 94 603 44 18', make: 'Chevrolet', model: 'Captiva', year: 2023, color: 'White', plate: '90 M 640 SA', category: 'xl', capacity: 6, dLat: -0.0124, dLng: 0.0029, heading: 15, rating: 4.9, trips: 785, earnings: 465000, approved: true, online: true },
  { id: 'drv-10', name: 'Temur Iskandarov', initials: 'TI', phone: '+998 90 112 98 33', make: 'BYD', model: 'Song Plus', year: 2024, color: 'Blue', plate: '90 L 808 TA', category: 'intercity', capacity: 4, dLat: 0.0145, dLng: -0.0012, heading: 150, rating: 4.96, trips: 410, earnings: 620000, approved: true, online: true },
  { id: 'drv-11', name: 'Murodjon Safarov', initials: 'MS', phone: '+998 99 441 52 77', make: 'Chevrolet', model: 'Cobalt', year: 2022, color: 'Silver', plate: '90 N 183 UA', category: 'intercity', capacity: 4, dLat: -0.0096, dLng: 0.0149, heading: 300, rating: 4.87, trips: 890, earnings: 380000, approved: true, online: true },
  { id: 'drv-12', name: 'Zafar Normurodov', initials: 'ZN', phone: '+998 95 229 07 61', make: 'Chevrolet', model: 'Gentra', year: 2023, color: 'White', plate: '90 P 392 VA', category: 'comfort', capacity: 4, dLat: 0.0009, dLng: 0.0061, heading: 235, rating: 4.74, trips: 92, earnings: 112000, approved: false, online: false },
];

const AVATAR_COLORS = ['#FFD600', '#171717', '#3B82F6', '#10B981', '#F59E0B', '#6366F1'];

export function createDemoDrivers(cityId: CityId = 'urganch'): Driver[] {
  const center = getCityById(cityId).center;
  return DRIVER_SEEDS.map((s, idx) => ({
    id: s.id,
    profileId: idx === 0 ? DEMO_DRIVER_PROFILE.id : `user-${s.id}`,
    fullName: s.name,
    phone: s.phone,
    initials: s.initials,
    avatarColor: AVATAR_COLORS[idx % AVATAR_COLORS.length],
    licenseNumber: `UZ-HR-${442010 + idx}`,
    approved: s.approved,
    online: s.online,
    rating: s.rating,
    totalTrips: s.trips,
    todayEarningsUzs: s.earnings,
    cityId,
    location: {
      lat: Number((center.lat + s.dLat).toFixed(6)),
      lng: Number((center.lng + s.dLng).toFixed(6)),
    },
    heading: s.heading,
    vehicle: {
      id: `veh-${idx + 1}`,
      driverId: s.id,
      make: s.make,
      model: s.model,
      year: s.year,
      color: s.color,
      plateNumber: s.plate,
      category: s.category,
      capacity: s.capacity,
    },
    isDemo: true,
    reviews: [
      {
        id: `rev-${idx}-1`,
        passengerName: 'Dilshod K.',
        rating: 5,
        comment: 'Very polite driver, clean car and smooth route.',
        createdAt: '2026-12-27T16:10:00Z',
      },
      {
        id: `rev-${idx}-2`,
        passengerName: 'Sevara M.',
        rating: idx % 3 === 0 ? 4 : 5,
        comment: 'Arrived quickly near central bazaar.',
        createdAt: '2026-12-25T11:30:00Z',
      },
    ],
  }));
}

export function createInitialFareRules(): FareRule[] {
  const baseConfigs: Array<{
    category: RideCategory;
    baseFareUzs: number;
    perKmUzs: number;
    perMinuteUzs: number;
    minFareUzs: number;
    capacity: number;
    etaBaseMinutes: number;
  }> = [
    { category: 'economy', baseFareUzs: 5000, perKmUzs: 2200, perMinuteUzs: 300, minFareUzs: 9000, capacity: 4, etaBaseMinutes: 3 },
    { category: 'comfort', baseFareUzs: 7500, perKmUzs: 2900, perMinuteUzs: 400, minFareUzs: 13000, capacity: 4, etaBaseMinutes: 4 },
    { category: 'business', baseFareUzs: 15000, perKmUzs: 4600, perMinuteUzs: 600, minFareUzs: 26000, capacity: 4, etaBaseMinutes: 6 },
    { category: 'xl', baseFareUzs: 11000, perKmUzs: 3600, perMinuteUzs: 500, minFareUzs: 18000, capacity: 6, etaBaseMinutes: 5 },
    { category: 'intercity', baseFareUzs: 20000, perKmUzs: 3200, perMinuteUzs: 250, minFareUzs: 45000, capacity: 4, etaBaseMinutes: 7 },
  ];

  const cityIds: CityId[] = ['urganch', 'khiva', 'tashkent', 'samarkand', 'bukhara'];
  const rules: FareRule[] = [];

  for (const cityId of cityIds) {
    const cityMult = cityId === 'tashkent' ? 1.25 : cityId === 'samarkand' ? 1.08 : 1.0;
    for (const cfg of baseConfigs) {
      rules.push({
        id: `fare-${cityId}-${cfg.category}`,
        cityId,
        category: cfg.category,
        baseFareUzs: Math.round((cfg.baseFareUzs * cityMult) / 500) * 500,
        perKmUzs: Math.round((cfg.perKmUzs * cityMult) / 100) * 100,
        perMinuteUzs: Math.round((cfg.perMinuteUzs * cityMult) / 50) * 50,
        minFareUzs: Math.round((cfg.minFareUzs * cityMult) / 500) * 500,
        capacity: cfg.capacity,
        etaBaseMinutes: cfg.etaBaseMinutes,
        surgeMultiplier: cityId === 'tashkent' ? 1.1 : 1.0,
        active: true,
      });
    }
  }

  return rules;
}

export function createInitialFavorites(): FavoriteAddress[] {
  const urganch = getCityById('urganch');
  return [
    {
      id: 'fav-home',
      userId: DEMO_PASSENGER.id,
      label: 'Home',
      icon: 'home',
      place: urganch.landmarks[6], // Avesto Bog'i area
    },
    {
      id: 'fav-work',
      userId: DEMO_PASSENGER.id,
      label: 'Work',
      icon: 'work',
      place: urganch.landmarks[4], // Jaloliddin Manguberdi Maydoni
    },
    {
      id: 'fav-airport',
      userId: DEMO_PASSENGER.id,
      label: 'Airport',
      icon: 'pin',
      place: urganch.landmarks[0], // Urganch Airport
    },
  ];
}

export function createInitialRides(): RideOrder[] {
  const urganch = getCityById('urganch');
  const p1 = urganch.landmarks[4];
  const d1 = urganch.landmarks[0];
  const p2 = urganch.landmarks[3];
  const d2 = urganch.landmarks[2];
  const p3 = urganch.landmarks[1];
  const d3 = urganch.landmarks[5];
  const p4 = urganch.landmarks[2];
  const d4 = urganch.landmarks[7];

  return [
    {
      id: 'ride-demo-101',
      code: 'UZ-4821',
      passengerId: DEMO_PASSENGER.id,
      passengerName: DEMO_PASSENGER.fullName,
      passengerPhone: DEMO_PASSENGER.phone,
      driverId: 'drv-1',
      driverName: 'Jasur Raximov',
      driverPhone: '+998 90 555 01 12',
      vehicleLabel: 'Chevrolet Cobalt',
      vehiclePlate: '90 A 771 DA',
      vehicleColor: 'White',
      cityId: 'urganch',
      category: 'economy',
      pickup: p1,
      destination: d1,
      routePoints: buildSimulatedRoute(p1, d1),
      distanceKm: 4.3,
      durationMin: 11,
      fareUzs: 18000,
      paymentMethod: 'cash',
      status: 'completed',
      rating: 5,
      reviewComment: 'Fast airport pickup!',
      statusHistory: [
        { status: 'searching', at: '2026-12-28T07:40:00Z', actorRole: 'passenger' },
        { status: 'driver_assigned', at: '2026-12-28T07:41:00Z', actorRole: 'driver' },
        { status: 'driver_arriving', at: '2026-12-28T07:42:00Z', actorRole: 'driver' },
        { status: 'driver_arrived', at: '2026-12-28T07:45:00Z', actorRole: 'driver' },
        { status: 'trip_in_progress', at: '2026-12-28T07:46:00Z', actorRole: 'driver' },
        { status: 'completed', at: '2026-12-28T07:57:00Z', actorRole: 'driver' },
      ],
      createdAt: '2026-12-28T07:40:00Z',
      updatedAt: '2026-12-28T07:57:00Z',
      isDemo: true,
      declinedByDriverIds: [],
    },
    {
      id: 'ride-demo-102',
      code: 'UZ-4755',
      passengerId: DEMO_PASSENGER.id,
      passengerName: DEMO_PASSENGER.fullName,
      passengerPhone: DEMO_PASSENGER.phone,
      driverId: 'drv-2',
      driverName: 'Sanjar Bobojonov',
      driverPhone: '+998 91 204 33 10',
      vehicleLabel: 'Chevrolet Gentra',
      vehiclePlate: '90 B 412 FA',
      vehicleColor: 'Silver',
      cityId: 'urganch',
      category: 'comfort',
      pickup: p2,
      destination: d2,
      routePoints: buildSimulatedRoute(p2, d2),
      distanceKm: 2.1,
      durationMin: 7,
      fareUzs: 16500,
      paymentMethod: 'demo_card',
      status: 'completed',
      rating: 4,
      statusHistory: [
        { status: 'searching', at: '2026-12-26T15:10:00Z', actorRole: 'passenger' },
        { status: 'driver_assigned', at: '2026-12-26T15:11:00Z', actorRole: 'driver' },
        { status: 'trip_in_progress', at: '2026-12-26T15:16:00Z', actorRole: 'driver' },
        { status: 'completed', at: '2026-12-26T15:23:00Z', actorRole: 'driver' },
      ],
      createdAt: '2026-12-26T15:10:00Z',
      updatedAt: '2026-12-26T15:23:00Z',
      isDemo: true,
      declinedByDriverIds: [],
    },
    {
      id: 'ride-demo-103',
      code: 'UZ-4690',
      passengerId: 'user-pass-2',
      passengerName: 'Sevara Matyoqubova',
      passengerPhone: '+998 99 771 42 15',
      driverId: 'drv-3',
      driverName: 'Alisher Qurbonov',
      driverPhone: '+998 93 488 19 20',
      vehicleLabel: 'Chevrolet Onix',
      vehiclePlate: '90 C 908 KA',
      vehicleColor: 'Black',
      cityId: 'urganch',
      category: 'comfort',
      pickup: p3,
      destination: d3,
      routePoints: buildSimulatedRoute(p3, d3),
      distanceKm: 4.5,
      durationMin: 12,
      fareUzs: 25500,
      paymentMethod: 'demo_card',
      status: 'cancelled',
      statusHistory: [
        { status: 'searching', at: '2026-12-25T12:00:00Z', actorRole: 'passenger' },
        { status: 'cancelled', at: '2026-12-25T12:02:00Z', actorRole: 'passenger', note: 'Plans changed' },
      ],
      createdAt: '2026-12-25T12:00:00Z',
      updatedAt: '2026-12-25T12:02:00Z',
      isDemo: true,
      declinedByDriverIds: [],
    },
    {
      id: 'ride-demo-req-1',
      code: 'UZ-5104',
      passengerId: 'user-pass-3',
      passengerName: 'Otabek Jumaniyozov',
      passengerPhone: '+998 97 308 11 29',
      driverId: null,
      cityId: 'urganch',
      category: 'economy',
      pickup: p4,
      destination: d4,
      routePoints: buildSimulatedRoute(p4, d4),
      distanceKm: 1.9,
      durationMin: 6,
      fareUzs: 11000,
      paymentMethod: 'cash',
      status: 'searching',
      statusHistory: [
        { status: 'searching', at: new Date(Date.now() - 45000).toISOString(), actorRole: 'passenger' },
      ],
      createdAt: new Date(Date.now() - 45000).toISOString(),
      updatedAt: new Date(Date.now() - 45000).toISOString(),
      isDemo: true,
      declinedByDriverIds: [],
    },
  ];
}

export function createInitialMessages(): ChatMessage[] {
  return [
    {
      id: 'msg-1',
      rideId: 'ride-demo-101',
      senderId: 'user-drv-1',
      senderRole: 'driver',
      senderName: 'Jasur Raximov',
      recipientId: DEMO_PASSENGER.id,
      text: 'Assalomu alaykum! Men maydonning shimoliy kirishida kutib turibman.',
      createdAt: '2026-12-28T07:44:00Z',
      read: true,
    },
    {
      id: 'msg-2',
      rideId: 'ride-demo-101',
      senderId: DEMO_PASSENGER.id,
      senderRole: 'passenger',
      senderName: DEMO_PASSENGER.fullName,
      recipientId: 'user-drv-1',
      text: 'Rahmat, 1 daqiqada chiqaman.',
      createdAt: '2026-12-28T07:44:30Z',
      read: true,
    },
  ];
}

export function createInitialNotifications(): AppNotification[] {
  return [
    {
      id: 'notif-1',
      userId: DEMO_PASSENGER.id,
      role: 'passenger',
      titleKey: 'notif.rideCompletedTitle',
      bodyKey: 'notif.rideCompletedBody',
      params: { code: 'UZ-4821' },
      kind: 'completed',
      createdAt: '2026-12-28T07:57:00Z',
      read: false,
      rideId: 'ride-demo-101',
    },
    {
      id: 'notif-2',
      userId: DEMO_PASSENGER.id,
      role: 'passenger',
      titleKey: 'notif.demoWelcomeTitle',
      bodyKey: 'notif.demoWelcomeBody',
      kind: 'system',
      createdAt: '2026-12-29T06:00:00Z',
      read: true,
    },
  ];
}

export function createInitialSupportRequests(): SupportRequest[] {
  return [
    {
      id: 'sup-1',
      userId: 'user-pass-2',
      userName: 'Sevara Matyoqubova',
      userRole: 'passenger',
      subject: 'Left umbrella in car',
      message: 'I completed ride UZ-4755 near Central Bazaar and think I left a black umbrella in the back seat.',
      status: 'open',
      createdAt: '2026-12-28T13:20:00Z',
    },
    {
      id: 'sup-2',
      userId: 'user-drv-1',
      userName: 'Jasur Raximov',
      userRole: 'driver',
      subject: 'Updated vehicle insurance document',
      message: 'Uploaded renewed insurance policy for Chevrolet Cobalt 90 A 771 DA.',
      status: 'in_review',
      createdAt: '2026-12-27T09:10:00Z',
    },
    {
      id: 'sup-3',
      userId: 'user-pass-3',
      userName: 'Otabek Jumaniyozov',
      userRole: 'passenger',
      subject: 'Intercity Khiva pickup point',
      message: 'Please add Ota Darvoza east parking as a preset pickup spot.',
      status: 'resolved',
      createdAt: '2026-12-24T17:45:00Z',
    },
  ];
}
