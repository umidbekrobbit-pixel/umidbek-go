export type Language = 'uz' | 'ru' | 'en';

export type UserRole = 'passenger' | 'driver' | 'admin';

export type RideCategory = 'economy' | 'comfort' | 'business' | 'xl' | 'intercity';

export type RideStatus =
  | 'searching'
  | 'driver_assigned'
  | 'driver_arriving'
  | 'driver_arrived'
  | 'trip_in_progress'
  | 'completed'
  | 'cancelled';

export type PaymentMethod = 'cash' | 'demo_card';

export type CityId = 'urganch' | 'khiva' | 'tashkent' | 'samarkand' | 'bukhara';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface PlaceSuggestion {
  id: string;
  cityId: CityId;
  name: string;
  address: string;
  lat: number;
  lng: number;
  kind?: 'landmark' | 'airport' | 'station' | 'market' | 'hospital' | 'university' | 'favorite' | 'recent' | 'street';
}

export interface CityInfo {
  id: CityId;
  names: Record<Language, string>;
  region: Record<Language, string>;
  center: LatLng;
  zoom: number;
  active: boolean;
  surgeMultiplier: number;
  landmarks: PlaceSuggestion[];
}

export interface UserProfile {
  id: string;
  role: UserRole;
  fullName: string;
  phone: string;
  email: string;
  avatarUrl?: string;
  initials: string;
  preferredLanguage: Language;
  defaultPayment: PaymentMethod;
  notificationsEnabled: boolean;
  arrivalAlerts: boolean;
  promoAlerts: boolean;
  isDemo: boolean;
  createdAt: string;
}

export interface Vehicle {
  id: string;
  driverId: string;
  make: string;
  model: string;
  year: number;
  color: string;
  plateNumber: string;
  category: RideCategory;
  capacity: number;
}

export interface Driver {
  id: string;
  profileId: string;
  fullName: string;
  phone: string;
  initials: string;
  avatarColor: string;
  licenseNumber: string;
  approved: boolean;
  online: boolean;
  rating: number;
  totalTrips: number;
  todayEarningsUzs: number;
  cityId: CityId;
  location: LatLng;
  heading: number;
  vehicle: Vehicle;
  isDemo: boolean;
  reviews: DriverReview[];
}

export interface DriverReview {
  id: string;
  passengerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface FareRule {
  id: string;
  cityId: CityId;
  category: RideCategory;
  baseFareUzs: number;
  perKmUzs: number;
  perMinuteUzs: number;
  minFareUzs: number;
  capacity: number;
  etaBaseMinutes: number;
  surgeMultiplier: number;
  active: boolean;
}

export interface FareEstimate {
  category: RideCategory;
  distanceKm: number;
  durationMin: number;
  fareUzs: number;
  etaMin: number;
  capacity: number;
  surgeMultiplier: number;
  breakdown: {
    baseFareUzs: number;
    distanceChargeUzs: number;
    timeChargeUzs: number;
    minApplied: boolean;
  };
}

export interface RouteResult {
  points: LatLng[];
  distanceKm: number;
  durationMin: number;
  provider: 'simulated' | 'osrm' | 'proxy';
}

export interface RideStatusEvent {
  status: RideStatus;
  at: string;
  actorRole: UserRole | 'system';
  note?: string;
}

export interface RideOrder {
  id: string;
  code: string;
  passengerId: string;
  passengerName: string;
  passengerPhone: string;
  driverId: string | null;
  driverName?: string;
  driverPhone?: string;
  vehicleLabel?: string;
  vehiclePlate?: string;
  vehicleColor?: string;
  cityId: CityId;
  category: RideCategory;
  pickup: PlaceSuggestion;
  destination: PlaceSuggestion;
  routePoints: LatLng[];
  distanceKm: number;
  durationMin: number;
  fareUzs: number;
  paymentMethod: PaymentMethod;
  status: RideStatus;
  statusHistory: RideStatusEvent[];
  rating?: number;
  reviewComment?: string;
  createdAt: string;
  updatedAt: string;
  isDemo: boolean;
  declinedByDriverIds: string[];
  driverProgress?: number; // 0..1 simulation progress
}

export interface ChatMessage {
  id: string;
  rideId: string;
  senderId: string;
  senderRole: UserRole;
  senderName: string;
  recipientId: string;
  text: string;
  createdAt: string;
  read: boolean;
}

export interface AppNotification {
  id: string;
  userId: string;
  role: UserRole;
  titleKey: string;
  bodyKey: string;
  params?: Record<string, string | number>;
  kind: 'status' | 'arrival' | 'completed' | 'message' | 'system';
  createdAt: string;
  read: boolean;
  rideId?: string;
}

export interface FavoriteAddress {
  id: string;
  userId: string;
  label: string;
  icon: 'home' | 'work' | 'heart' | 'pin';
  place: PlaceSuggestion;
}

export interface SupportRequest {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  subject: string;
  message: string;
  status: 'open' | 'in_review' | 'resolved';
  createdAt: string;
}

export type AppRoute =
  | 'home'
  | 'rides'
  | 'messages'
  | 'profile'
  | 'driver'
  | 'admin';

export interface ToastMessage {
  id: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
}
