import { LatLng } from '../types';

const EARTH_RADIUS_KM = 6371;

export function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineDistanceKm(a: LatLng, b: LatLng): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function calculateBearing(from: LatLng, to: LatLng): number {
  const lat1 = toRadians(from.lat);
  const lat2 = toRadians(to.lat);
  const dLng = toRadians(to.lng - from.lng);

  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  const deg = (Math.atan2(y, x) * 180) / Math.PI;
  return (deg + 360) % 360;
}

/**
 * Generates a realistic curved urban route polyline between two coordinates
 * for immediate offline/demo operation without external routing API keys.
 */
export function buildSimulatedRoute(pickup: LatLng, destination: LatLng, steps = 26): LatLng[] {
  const directKm = haversineDistanceKm(pickup, destination);
  if (directKm < 0.05) {
    return [pickup, destination];
  }

  const dLat = destination.lat - pickup.lat;
  const dLng = destination.lng - pickup.lng;
  const perpLat = -dLng;
  const perpLng = dLat;

  // Mild urban detour curve (deterministic from coordinates so route does not jitter)
  const seed = Math.sin((pickup.lat + destination.lng) * 1000);
  const bend = (seed > 0 ? 1 : -1) * Math.min(0.18, Math.max(0.06, directKm * 0.015));

  const points: LatLng[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const envelope = Math.sin(Math.PI * t);
    const streetWave = Math.sin(Math.PI * 3 * t) * 0.018 * envelope;
    points.push({
      lat: Number((pickup.lat + dLat * t + perpLat * (bend * envelope + streetWave)).toFixed(6)),
      lng: Number((pickup.lng + dLng * t + perpLng * (bend * envelope + streetWave)).toFixed(6)),
    });
  }
  points[0] = pickup;
  points[points.length - 1] = destination;
  return points;
}

export function estimateRoadDistanceKm(points: LatLng[]): number {
  if (points.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += haversineDistanceKm(points[i - 1], points[i]);
  }
  return Number(total.toFixed(2));
}

export function interpolatePolyline(points: LatLng[], progress: number): { point: LatLng; heading: number } {
  if (points.length === 0) return { point: { lat: 41.55, lng: 60.63 }, heading: 0 };
  if (points.length === 1) return { point: points[0], heading: 0 };

  const clamped = Math.max(0, Math.min(1, progress));
  const scaled = clamped * (points.length - 1);
  const idx = Math.min(points.length - 2, Math.floor(scaled));
  const localT = scaled - idx;

  const a = points[idx];
  const b = points[idx + 1];
  const point: LatLng = {
    lat: a.lat + (b.lat - a.lat) * localT,
    lng: a.lng + (b.lng - a.lng) * localT,
  };
  return { point, heading: calculateBearing(a, b) };
}
