import { RideOrder, RideStatus, UserRole } from '../types';

export const ALLOWED_STATUS_TRANSITIONS: Record<RideStatus, RideStatus[]> = {
  searching: ['driver_assigned', 'cancelled'],
  driver_assigned: ['driver_arriving', 'cancelled'],
  driver_arriving: ['driver_arrived', 'cancelled'],
  driver_arrived: ['trip_in_progress', 'cancelled'],
  trip_in_progress: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

export function canTransitionStatus(from: RideStatus, to: RideStatus): boolean {
  return ALLOWED_STATUS_TRANSITIONS[from]?.includes(to) ?? false;
}

export function isActiveRideStatus(status: RideStatus): boolean {
  return status !== 'completed' && status !== 'cancelled';
}

export function nextDriverActionStatus(status: RideStatus): RideStatus | null {
  switch (status) {
    case 'driver_assigned':
      return 'driver_arriving';
    case 'driver_arriving':
      return 'driver_arrived';
    case 'driver_arrived':
      return 'trip_in_progress';
    case 'trip_in_progress':
      return 'completed';
    default:
      return null;
  }
}

/**
 * Simulates the server-side atomic ride acceptance guard (mirrors the PostgreSQL
 * RPC `accept_ride` with `FOR UPDATE` row lock) so two drivers can never accept
 * the same ride simultaneously.
 */
export function tryAcceptRideAtomically(
  rides: RideOrder[],
  rideId: string,
  driver: { id: string; fullName: string; phone: string; vehicleLabel: string; vehiclePlate: string; vehicleColor: string }
): { ok: true; rides: RideOrder[]; acceptedRide: RideOrder } | { ok: false; reason: 'not_found' | 'already_assigned' | 'invalid_status' } {
  const target = rides.find((r) => r.id === rideId);
  if (!target) return { ok: false, reason: 'not_found' };
  if (target.driverId !== null) return { ok: false, reason: 'already_assigned' };
  if (!canTransitionStatus(target.status, 'driver_assigned')) {
    return { ok: false, reason: 'invalid_status' };
  }

  const now = new Date().toISOString();
  const acceptedRide: RideOrder = {
    ...target,
    driverId: driver.id,
    driverName: driver.fullName,
    driverPhone: driver.phone,
    vehicleLabel: driver.vehicleLabel,
    vehiclePlate: driver.vehiclePlate,
    vehicleColor: driver.vehicleColor,
    status: 'driver_assigned',
    driverProgress: 0,
    updatedAt: now,
    statusHistory: [
      ...target.statusHistory,
      { status: 'driver_assigned', at: now, actorRole: 'driver' },
    ],
  };

  return {
    ok: true,
    acceptedRide,
    rides: rides.map((r) => (r.id === rideId ? acceptedRide : r)),
  };
}

export function transitionRideStatus(
  ride: RideOrder,
  nextStatus: RideStatus,
  actorRole: UserRole | 'system',
  note?: string
): { ok: true; ride: RideOrder } | { ok: false; error: string } {
  if (!canTransitionStatus(ride.status, nextStatus)) {
    return { ok: false, error: `Invalid transition from ${ride.status} to ${nextStatus}` };
  }
  const now = new Date().toISOString();
  return {
    ok: true,
    ride: {
      ...ride,
      status: nextStatus,
      updatedAt: now,
      statusHistory: [...ride.statusHistory, { status: nextStatus, at: now, actorRole, note }],
    },
  };
}

export function validatePhoneUz(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 9 && digits.length <= 13;
}
