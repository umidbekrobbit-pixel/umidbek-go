import { describe, expect, it } from 'vitest';
import { calculateAllCategoryFares, calculateFare, estimateDurationMinutes, roundToNearest500 } from '../utils/fare';
import {
  canTransitionStatus,
  nextDriverActionStatus,
  transitionRideStatus,
  tryAcceptRideAtomically,
  validatePhoneUz,
} from '../utils/rideState';
import { buildSimulatedRoute, estimateRoadDistanceKm, haversineDistanceKm } from '../utils/geo';
import { createInitialFareRules, createInitialRides } from '../data/demoData';
import { getCityById } from '../data/cities';
import { translate } from '../i18n/translations';

describe('Fare calculation logic', () => {
  const urganchRules = createInitialFareRules().filter((r) => r.cityId === 'urganch');
  const economyRule = urganchRules.find((r) => r.category === 'economy')!;

  it('rounds fares to nearest 500 UZS', () => {
    expect(roundToNearest500(12240)).toBe(12000);
    expect(roundToNearest500(12260)).toBe(12500);
  });

  it('applies minimum fare on very short rides', () => {
    const est = calculateFare(economyRule, 0.4, 2, 5);
    expect(est.breakdown.minApplied).toBe(true);
    expect(est.fareUzs).toBe(economyRule.minFareUzs);
  });

  it('scales fare proportionally with distance and surge multiplier', () => {
    const normal = calculateFare(economyRule, 8, 18, 3);
    const surged = calculateFare({ ...economyRule, surgeMultiplier: 1.5 }, 8, 18, 3);
    expect(normal.fareUzs).toBeGreaterThan(economyRule.minFareUzs);
    expect(surged.fareUzs).toBeGreaterThan(normal.fareUzs);
  });

  it('returns ordered estimates across all 5 ride categories', () => {
    const list = calculateAllCategoryFares(urganchRules, 5, 14);
    expect(list.map((i) => i.category)).toEqual([
      'economy',
      'comfort',
      'business',
      'xl',
      'intercity',
    ]);
    expect(list.every((i) => i.fareUzs > 0)).toBe(true);
  });

  it('estimates faster speeds for intercity routes', () => {
    expect(estimateDurationMinutes(35, 'intercity')).toBeLessThan(
      estimateDurationMinutes(35, 'economy')
    );
  });
});

describe('Booking state machine & double-accept concurrency guard', () => {
  it('allows valid forward lifecycle transitions', () => {
    expect(canTransitionStatus('searching', 'driver_assigned')).toBe(true);
    expect(canTransitionStatus('driver_assigned', 'driver_arriving')).toBe(true);
    expect(canTransitionStatus('driver_arriving', 'driver_arrived')).toBe(true);
    expect(canTransitionStatus('driver_arrived', 'trip_in_progress')).toBe(true);
    expect(canTransitionStatus('trip_in_progress', 'completed')).toBe(true);
  });

  it('blocks illegal jumps and transitions out of terminal states', () => {
    expect(canTransitionStatus('searching', 'completed')).toBe(false);
    expect(canTransitionStatus('completed', 'cancelled')).toBe(false);
    expect(canTransitionStatus('cancelled', 'driver_assigned')).toBe(false);
  });

  it('prevents two drivers from accepting the same ride', () => {
    const rides = createInitialRides();
    const openRide = rides.find((r) => r.status === 'searching' && r.driverId === null)!;
    expect(openRide).toBeDefined();

    const first = tryAcceptRideAtomically(rides, openRide.id, {
      id: 'drv-1',
      fullName: 'Driver One',
      phone: '+998901112233',
      vehicleLabel: 'Chevrolet Cobalt',
      vehiclePlate: '90 A 111 AA',
      vehicleColor: 'White',
    });
    expect(first.ok).toBe(true);

    if (first.ok) {
      const second = tryAcceptRideAtomically(first.rides, openRide.id, {
        id: 'drv-2',
        fullName: 'Driver Two',
        phone: '+998904445566',
        vehicleLabel: 'Chevrolet Gentra',
        vehiclePlate: '90 B 222 BB',
        vehicleColor: 'Silver',
      });
      expect(second.ok).toBe(false);
      if (!second.ok) {
        expect(second.reason).toBe('already_assigned');
      }
    }
  });

  it('appends status history on valid transition', () => {
    const rides = createInitialRides();
    const openRide = rides.find((r) => r.status === 'searching')!;
    const res = transitionRideStatus(openRide, 'cancelled', 'passenger', 'Test cancel');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.ride.status).toBe('cancelled');
      expect(res.ride.statusHistory.length).toBe(openRide.statusHistory.length + 1);
    }
  });

  it('returns proper next driver action statuses', () => {
    expect(nextDriverActionStatus('driver_assigned')).toBe('driver_arriving');
    expect(nextDriverActionStatus('driver_arriving')).toBe('driver_arrived');
    expect(nextDriverActionStatus('driver_arrived')).toBe('trip_in_progress');
    expect(nextDriverActionStatus('trip_in_progress')).toBe('completed');
    expect(nextDriverActionStatus('completed')).toBeNull();
  });

  it('validates Uzbekistan phone numbers', () => {
    expect(validatePhoneUz('+998 91 422 18 09')).toBe(true);
    expect(validatePhoneUz('12345')).toBe(false);
  });
});

describe('Geo routing & i18n sanity', () => {
  it('builds a deterministic route between Urganch Square and Airport', () => {
    const urganch = getCityById('urganch');
    const square = urganch.landmarks[4];
    const airport = urganch.landmarks[0];
    const points = buildSimulatedRoute(square, airport);
    expect(points.length).toBeGreaterThan(5);
    expect(points[0]).toEqual(square);
    const roadKm = estimateRoadDistanceKm(points);
    const directKm = haversineDistanceKm(square, airport);
    expect(roadKm).toBeGreaterThanOrEqual(directKm);
  });

  it('translates core UI strings across uz, ru, and en', () => {
    expect(translate('en', 'category.economy')).toBe('Economy');
    expect(translate('uz', 'category.economy')).toBe('Ekonom');
    expect(translate('ru', 'category.economy')).toBe('Эконом');
    expect(translate('en', 'home.nearbyCars', { count: 12 })).toBe('12 demo cars nearby');
  });
});
