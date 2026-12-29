import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Crosshair, Minus, Plus } from 'lucide-react';
import { Driver, LatLng } from '../types';

interface UzGoMapProps {
  center: LatLng;
  zoom?: number;
  darkMode?: boolean;
  drivers?: Driver[];
  highlightedDriverId?: string | null;
  userLocation?: LatLng | null;
  pickup?: LatLng | null;
  destination?: LatLng | null;
  routePoints?: LatLng[];
  className?: string;
  onMapClick?: (latlng: LatLng) => void;
  showRecenter?: boolean;
  recenterLabel?: string;
  onRecenter?: () => void;
  fitBoundsKey?: string;
}

const LIGHT_TILE =
  (import.meta.env.VITE_MAP_TILE_URL as string) ||
  'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

const DARK_TILE = (import.meta.env.VITE_MAP_TILE_URL_DARK as string) || '';

function createCarIcon(heading: number, highlighted: boolean, category: string) {
  const fill = highlighted ? '#FFD600' : '#171717';
  const stroke = highlighted ? '#171717' : '#FFD600';
  const roof = highlighted ? '#171717' : '#FFFFFF';
  const size = highlighted ? 36 : 30;
  return L.divIcon({
    className: 'uz-car-icon-wrapper',
    html: `
      <div class="uz-car-marker" style="width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;transform:rotate(${Math.round(heading)}deg);filter:drop-shadow(0 3px 6px rgba(0,0,0,0.28));">
        <svg viewBox="0 0 28 38" width="${size - 2}" height="${size + 4}" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="2" width="20" height="34" rx="7" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
          <rect x="7" y="9" width="14" height="7" rx="2.5" fill="${roof}" opacity="0.88"/>
          <rect x="7.5" y="24" width="13" height="5" rx="2" fill="${roof}" opacity="0.72"/>
          <rect x="6.5" y="1" width="5" height="2" rx="1" fill="#FFFBEB"/>
          <rect x="16.5" y="1" width="5" height="2" rx="1" fill="#FFFBEB"/>
        </svg>
        ${category === 'xl' ? `<span style="position:absolute;bottom:-4px;font-size:8px;font-weight:800;background:#FFD600;color:#171717;padding:0 3px;border-radius:4px;">XL</span>` : ''}
      </div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function createPinIcon(color: string, label: string) {
  return L.divIcon({
    className: 'uz-pin-icon',
    html: `
      <div style="position:relative;display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
        <div style="width:28px;height:28px;border-radius:9999px;background:${color};border:3px solid #FFFFFF;box-shadow:0 6px 16px rgba(0,0,0,0.28);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:11px;color:${color === '#FFD600' ? '#171717' : '#FFFFFF'};">
          ${label}
        </div>
        <div style="width:3px;height:10px;background:${color};border-radius:2px;box-shadow:0 2px 4px rgba(0,0,0,0.2);"></div>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function createUserLocationIcon() {
  return L.divIcon({
    className: 'uz-user-icon',
    html: `
      <div style="position:relative;width:22px;height:22px;display:flex;align-items:center;justify-content:center;">
        <span style="position:absolute;inset:0;border-radius:9999px;background:rgba(59,130,246,0.35);animation:pulseRing 1.8s ease-out infinite;"></span>
        <span style="width:12px;height:12px;border-radius:9999px;background:#2563EB;border:2.5px solid #FFFFFF;box-shadow:0 2px 6px rgba(0,0,0,0.3);position:relative;z-index:2;"></span>
      </div>
    `,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

export const UzGoMap: React.FC<UzGoMapProps> = ({
  center,
  zoom = 13,
  darkMode = false,
  drivers = [],
  highlightedDriverId = null,
  userLocation = null,
  pickup = null,
  destination = null,
  routePoints = [],
  className = 'h-full w-full',
  onMapClick,
  showRecenter = true,
  recenterLabel = 'Recenter',
  onRecenter,
  fitBoundsKey,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const driverMarkersRef = useRef<Map<string, L.Marker>>(new Map());
  const pickupMarkerRef = useRef<L.Marker | null>(null);
  const destMarkerRef = useRef<L.Marker | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const routeLineRef = useRef<L.Polyline | null>(null);
  const routeOutlineRef = useRef<L.Polyline | null>(null);
  const clickHandlerRef = useRef(onMapClick);
  clickHandlerRef.current = onMapClick;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [center.lat, center.lng],
      zoom,
      zoomControl: false,
      attributionControl: true,
    });

    const useCustomDarkTile = darkMode && Boolean(DARK_TILE);
    tileRef.current = L.tileLayer(useCustomDarkTile ? DARK_TILE : LIGHT_TILE, {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
    }).addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      clickHandlerRef.current?.({ lat: e.latlng.lat, lng: e.latlng.lng });
    });

    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      driverMarkersRef.current.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Swap tile layer only when a dedicated dark tile URL is configured
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !DARK_TILE) return;
    if (tileRef.current) map.removeLayer(tileRef.current);
    tileRef.current = L.tileLayer(darkMode ? DARK_TILE : LIGHT_TILE, {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
    }).addTo(map);
  }, [darkMode]);

  // Smoothly pan when center city changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (routePoints.length < 2) {
      map.flyTo([center.lat, center.lng], zoom, { duration: 0.7 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center.lat, center.lng, zoom]);

  // Update online driver markers (never show offline drivers!)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const activeIds = new Set<string>();
    const visibleDrivers = drivers.filter((d) => d.online);

    for (const driver of visibleDrivers) {
      activeIds.add(driver.id);
      const isHi = driver.id === highlightedDriverId;
      const existing = driverMarkersRef.current.get(driver.id);
      if (existing) {
        existing.setLatLng([driver.location.lat, driver.location.lng]);
        existing.setIcon(createCarIcon(driver.heading, isHi, driver.vehicle.category));
        existing.setZIndexOffset(isHi ? 600 : 100);
      } else {
        const marker = L.marker([driver.location.lat, driver.location.lng], {
          icon: createCarIcon(driver.heading, isHi, driver.vehicle.category),
          zIndexOffset: isHi ? 600 : 100,
        })
          .bindTooltip(
            `<div style="font-family:inherit;font-size:11px;font-weight:600;">${driver.fullName} · ${driver.vehicle.model}<br/><span style="color:#737373;">${driver.vehicle.plateNumber} · DEMO</span></div>`,
            { direction: 'top', offset: [0, -14] }
          )
          .addTo(map);
        driverMarkersRef.current.set(driver.id, marker);
      }
    }

    // Remove markers for drivers who went offline
    driverMarkersRef.current.forEach((marker, id) => {
      if (!activeIds.has(id)) {
        map.removeLayer(marker);
        driverMarkersRef.current.delete(id);
      }
    });
  }, [drivers, highlightedDriverId]);

  // Update user location marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (userLocation) {
      if (userMarkerRef.current) {
        userMarkerRef.current.setLatLng([userLocation.lat, userLocation.lng]);
      } else {
        userMarkerRef.current = L.marker([userLocation.lat, userLocation.lng], {
          icon: createUserLocationIcon(),
          zIndexOffset: 400,
        }).addTo(map);
      }
    } else if (userMarkerRef.current) {
      map.removeLayer(userMarkerRef.current);
      userMarkerRef.current = null;
    }
  }, [userLocation]);

  // Pickup & Destination markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (pickup) {
      if (pickupMarkerRef.current) {
        pickupMarkerRef.current.setLatLng([pickup.lat, pickup.lng]);
      } else {
        pickupMarkerRef.current = L.marker([pickup.lat, pickup.lng], {
          icon: createPinIcon('#FFD600', 'A'),
          zIndexOffset: 700,
        }).addTo(map);
      }
    } else if (pickupMarkerRef.current) {
      map.removeLayer(pickupMarkerRef.current);
      pickupMarkerRef.current = null;
    }

    if (destination) {
      if (destMarkerRef.current) {
        destMarkerRef.current.setLatLng([destination.lat, destination.lng]);
      } else {
        destMarkerRef.current = L.marker([destination.lat, destination.lng], {
          icon: createPinIcon('#171717', 'B'),
          zIndexOffset: 700,
        }).addTo(map);
      }
    } else if (destMarkerRef.current) {
      map.removeLayer(destMarkerRef.current);
      destMarkerRef.current = null;
    }
  }, [pickup, destination]);

  // Route polyline & automatic bounds fit
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (routeLineRef.current) {
      map.removeLayer(routeLineRef.current);
      routeLineRef.current = null;
    }
    if (routeOutlineRef.current) {
      map.removeLayer(routeOutlineRef.current);
      routeOutlineRef.current = null;
    }

    if (routePoints.length >= 2) {
      const latlngs: L.LatLngExpression[] = routePoints.map((p) => [p.lat, p.lng]);
      routeOutlineRef.current = L.polyline(latlngs, {
        color: '#171717',
        weight: 8,
        opacity: 0.85,
        lineJoin: 'round',
        lineCap: 'round',
      }).addTo(map);

      routeLineRef.current = L.polyline(latlngs, {
        color: '#FFD600',
        weight: 4.5,
        opacity: 1,
        lineJoin: 'round',
        lineCap: 'round',
      }).addTo(map);

      const bounds = L.latLngBounds(latlngs);
      map.fitBounds(bounds, {
        paddingTopLeft: [48, 84],
        paddingBottomRight: [48, 84],
        maxZoom: 15,
      });
    }
  }, [routePoints, fitBoundsKey]);

  const handleZoomIn = () => mapRef.current?.zoomIn();
  const handleZoomOut = () => mapRef.current?.zoomOut();
  const handleRecenter = () => {
    if (onRecenter) {
      onRecenter();
    } else if (routePoints.length >= 2) {
      const bounds = L.latLngBounds(routePoints.map((p) => [p.lat, p.lng] as L.LatLngExpression));
      mapRef.current?.fitBounds(bounds, { padding: [56, 56], maxZoom: 15 });
    } else {
      mapRef.current?.flyTo([center.lat, center.lng], zoom, { duration: 0.6 });
    }
  };

  const useCssDarkFilter = darkMode && !DARK_TILE;

  return (
    <div className={`relative overflow-hidden ${useCssDarkFilter ? 'uz-map-dark' : ''} ${className}`}>
      <div ref={containerRef} className="h-full w-full" />

      {/* Custom Map Zoom & Recenter Controls */}
      <div className="pointer-events-auto absolute right-4 top-20 z-[400] flex flex-col gap-2 md:top-24">
        <div className="flex flex-col overflow-hidden rounded-2xl border border-neutral-200/80 bg-white/95 shadow-card backdrop-blur dark:border-neutral-700 dark:bg-[#1B1B1B]/95">
          <button
            type="button"
            onClick={handleZoomIn}
            className="flex h-10 w-10 items-center justify-center text-[#171717] hover:bg-neutral-100 dark:text-white dark:hover:bg-neutral-800 transition-colors"
            aria-label="Zoom in"
          >
            <Plus className="h-4 w-4" />
          </button>
          <div className="h-px bg-neutral-200 dark:bg-neutral-800" />
          <button
            type="button"
            onClick={handleZoomOut}
            className="flex h-10 w-10 items-center justify-center text-[#171717] hover:bg-neutral-100 dark:text-white dark:hover:bg-neutral-800 transition-colors"
            aria-label="Zoom out"
          >
            <Minus className="h-4 w-4" />
          </button>
        </div>

        {showRecenter && (
          <button
            type="button"
            onClick={handleRecenter}
            title={recenterLabel}
            aria-label={recenterLabel}
            className="flex h-10 w-10 items-center justify-center rounded-2xl border border-neutral-200/80 bg-white/95 text-[#171717] shadow-card backdrop-blur hover:bg-[#FFD600] dark:border-neutral-700 dark:bg-[#1B1B1B]/95 dark:text-white dark:hover:bg-[#FFD600] dark:hover:text-[#171717] transition-colors"
          >
            <Crosshair className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
};
