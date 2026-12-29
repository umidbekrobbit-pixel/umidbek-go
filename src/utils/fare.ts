import { FareEstimate, FareRule, RideCategory } from '../types';

export const RIDE_CATEGORY_ORDER: RideCategory[] = [
  'economy',
  'comfort',
  'business',
  'xl',
  'intercity',
];

export function roundToNearest500(value: number): number {
  return Math.max(0, Math.round(value / 500) * 500);
}

export function calculateFare(
  rule: FareRule,
  distanceKm: number,
  durationMin: number,
  nearbyDriverCount = 3
): FareEstimate {
  const safeDistance = Math.max(0.2, distanceKm);
  const safeDuration = Math.max(1, durationMin);
  const surge = Math.max(1, rule.surgeMultiplier || 1);

  const rawBase = rule.baseFareUzs;
  const rawDistance = safeDistance * rule.perKmUzs;
  const rawTime = safeDuration * rule.perMinuteUzs;
  const subtotal = (rawBase + rawDistance + rawTime) * surge;
  const minApplied = subtotal < rule.minFareUzs;
  const finalFare = roundToNearest500(minApplied ? rule.minFareUzs : subtotal);

  // Adjust ETA modestly based on nearby drivers
  const etaBonus = nearbyDriverCount >= 5 ? 0 : nearbyDriverCount >= 2 ? 1 : 3;
  const etaMin = Math.max(2, Math.round(rule.etaBaseMinutes + etaBonus));

  return {
    category: rule.category,
    distanceKm: Number(safeDistance.toFixed(1)),
    durationMin: Math.max(2, Math.round(safeDuration)),
    fareUzs: finalFare,
    etaMin,
    capacity: rule.capacity,
    surgeMultiplier: surge,
    breakdown: {
      baseFareUzs: roundToNearest500(rawBase),
      distanceChargeUzs: roundToNearest500(rawDistance),
      timeChargeUzs: roundToNearest500(rawTime),
      minApplied,
    },
  };
}

export function calculateAllCategoryFares(
  rules: FareRule[],
  distanceKm: number,
  durationMin: number,
  nearbyCountByCategory?: Partial<Record<RideCategory, number>>
): FareEstimate[] {
  return RIDE_CATEGORY_ORDER.map((category) => {
    const rule = rules.find((r) => r.category === category && r.active);
    if (!rule) return null;
    const nearby = nearbyCountByCategory?.[category] ?? 2;
    return calculateFare(rule, distanceKm, durationMin, nearby);
  }).filter((item): item is FareEstimate => item !== null);
}

export function estimateDurationMinutes(distanceKm: number, category: RideCategory = 'economy'): number {
  // Average urban speed ~28 km/h; intercity ~65 km/h
  const speedKmh = category === 'intercity' ? 65 : 28;
  return Math.max(3, Math.round((distanceKm / speedKmh) * 60) + (category === 'intercity' ? 4 : 2));
}
