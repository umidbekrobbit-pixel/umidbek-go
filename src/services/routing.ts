import { CityId, LatLng, PlaceSuggestion, RouteResult } from '../types';
import { CITIES, getCityById } from '../data/cities';
import { buildSimulatedRoute, estimateRoadDistanceKm } from '../utils/geo';
import { estimateDurationMinutes } from '../utils/fare';

const ROUTING_PROXY_URL = import.meta.env.VITE_ROUTING_PROXY_URL as string | undefined;
const GEOCODING_PROXY_URL = import.meta.env.VITE_GEOCODING_PROXY_URL as string | undefined;
const ENABLE_PUBLIC_OSRM = import.meta.env.VITE_ENABLE_PUBLIC_OSRM === 'true';
const ENABLE_PUBLIC_NOMINATIM = import.meta.env.VITE_ENABLE_PUBLIC_NOMINATIM === 'true';

/**
 * Configurable route provider:
 * 1) Server-side proxy (recommended for production to keep keys private & rate-limit)
 * 2) Optional public OSRM for light dev testing
 * 3) Immediate deterministic simulated route fallback (DEMO mode)
 */
export async function calculateRoute(pickup: LatLng, destination: LatLng): Promise<RouteResult> {
  // 1. Try configured server-side routing proxy
  if (ROUTING_PROXY_URL) {
    try {
      const res = await fetch(
        `${ROUTING_PROXY_URL}?from=${pickup.lat},${pickup.lng}&to=${destination.lat},${destination.lng}`
      );
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.points) && data.points.length >= 2) {
          return {
            points: data.points,
            distanceKm: Number(data.distanceKm),
            durationMin: Number(data.durationMin),
            provider: 'proxy',
          };
        }
      }
    } catch {
      // Fall back to simulated route gracefully
    }
  }

  // 2. Optional public OSRM (disabled by default to respect usage limits)
  if (ENABLE_PUBLIC_OSRM) {
    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${pickup.lng},${pickup.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const route = data?.routes?.[0];
        if (route?.geometry?.coordinates?.length) {
          const points: LatLng[] = route.geometry.coordinates.map(([lng, lat]: [number, number]) => ({
            lat,
            lng,
          }));
          return {
            points,
            distanceKm: Number((route.distance / 1000).toFixed(2)),
            durationMin: Math.max(2, Math.round(route.duration / 60)),
            provider: 'osrm',
          };
        }
      }
    } catch {
      // Fall back smoothly
    }
  }

  // 3. Deterministic urban demo route
  const points = buildSimulatedRoute(pickup, destination);
  const distanceKm = estimateRoadDistanceKm(points);
  const durationMin = estimateDurationMinutes(distanceKm);
  return {
    points,
    distanceKm,
    durationMin,
    provider: 'simulated',
  };
}

/**
 * Configurable geocoding search provider with immediate local Uzbekistan landmark suggestions.
 */
export async function searchPlaces(query: string, cityId: CityId): Promise<PlaceSuggestion[]> {
  const q = query.trim().toLowerCase();
  const city = getCityById(cityId);

  const cityMatches = city.landmarks.filter(
    (p) =>
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.address.toLowerCase().includes(q)
  );

  // Also include matching cross-city destinations for intercity rides
  const otherMatches = q
    ? CITIES.filter((c) => c.id !== cityId)
        .flatMap((c) => c.landmarks)
        .filter((p) => p.name.toLowerCase().includes(q) || p.address.toLowerCase().includes(q))
        .slice(0, 3)
    : [];

  const localResults = [...cityMatches, ...otherMatches];

  if (!q || (!GEOCODING_PROXY_URL && !ENABLE_PUBLIC_NOMINATIM)) {
    return localResults;
  }

  if (GEOCODING_PROXY_URL) {
    try {
      const res = await fetch(`${GEOCODING_PROXY_URL}?q=${encodeURIComponent(query)}&city=${cityId}`);
      if (res.ok) {
        const remote = (await res.json()) as PlaceSuggestion[];
        if (Array.isArray(remote) && remote.length > 0) {
          return [...localResults, ...remote].slice(0, 8);
        }
      }
    } catch {
      return localResults;
    }
  }

  if (ENABLE_PUBLIC_NOMINATIM) {
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=4&countrycodes=uz&q=${encodeURIComponent(query)}`;
      const res = await fetch(url, { headers: { 'Accept-Language': 'en' } });
      if (res.ok) {
        const items = await res.json();
        const remote: PlaceSuggestion[] = items.map((item: { place_id: number; display_name: string; lat: string; lon: string }) => {
          const [first, ...rest] = String(item.display_name).split(',');
          return {
            id: `osm-${item.place_id}`,
            cityId,
            name: first.trim(),
            address: rest.slice(0, 2).join(',').trim() || 'Uzbekistan',
            lat: Number(item.lat),
            lng: Number(item.lon),
            kind: 'street',
          };
        });
        return [...localResults, ...remote].slice(0, 8);
      }
    } catch {
      return localResults;
    }
  }

  return localResults;
}
