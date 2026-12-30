import type { AppTheme } from '../types/mystery';

export interface GoogleMapsLatLng {
  lat: number;
  lng: number;
}

export interface GoogleMapsEventListener {
  remove: () => void;
}

export interface GoogleMapsLatLngBounds {
  extend: (pt: GoogleMapsLatLng) => void;
}

export interface GoogleMapInstance {
  panTo: (pos: GoogleMapsLatLng) => void;
  setZoom: (zoom: number) => void;
  getZoom: () => number | undefined;
  setMapTypeId: (mapTypeId: string) => void;
  setOptions: (opts: Record<string, unknown>) => void;
  fitBounds: (
    bounds: GoogleMapsLatLngBounds,
    padding?: number | { top?: number; right?: number; bottom?: number; left?: number }
  ) => void;
  addListener: (
    event: string,
    cb: (ev: { latLng?: { lat: () => number; lng: () => number } }) => void
  ) => GoogleMapsEventListener;
}

export interface GoogleMapsMarker {
  setMap: (map: GoogleMapInstance | null) => void;
  setPosition: (pos: GoogleMapsLatLng) => void;
  setIcon: (icon: Record<string, unknown>) => void;
  setLabel: (label: Record<string, unknown> | string | null) => void;
  setZIndex: (zIndex: number) => void;
  addListener: (event: string, cb: () => void) => GoogleMapsEventListener;
}

export interface GoogleMapsCircle {
  setMap: (map: GoogleMapInstance | null) => void;
  setCenter: (center: GoogleMapsLatLng) => void;
  setRadius: (radius: number) => void;
  setOptions: (opts: Record<string, unknown>) => void;
}

export interface GoogleMapsPolyline {
  setMap: (map: GoogleMapInstance | null) => void;
  setPath: (path: GoogleMapsLatLng[]) => void;
  setOptions: (opts: Record<string, unknown>) => void;
}

export interface GoogleMapsInfoWindow {
  setContent: (content: string | HTMLElement) => void;
  open: (opts: { map: GoogleMapInstance; anchor?: GoogleMapsMarker }) => void;
  close: () => void;
}

export interface GoogleMapsDirectionsResult {
  routes?: Array<{
    overview_path?: Array<{ lat: () => number; lng: () => number }>;
  }>;
}

export interface GoogleMapsDirectionsService {
  route: (
    request: {
      origin: GoogleMapsLatLng;
      destination: GoogleMapsLatLng;
      waypoints?: Array<{ location: GoogleMapsLatLng; stopover: boolean }>;
      travelMode: string;
    },
    callback: (result: GoogleMapsDirectionsResult | null, status: string) => void
  ) => void;
}

export interface GoogleMapsNamespace {
  maps: {
    Map: new (el: HTMLElement, opts: Record<string, unknown>) => GoogleMapInstance;
    LatLngBounds: new () => GoogleMapsLatLngBounds;
    Marker: new (opts: Record<string, unknown>) => GoogleMapsMarker;
    Circle: new (opts: Record<string, unknown>) => GoogleMapsCircle;
    Polyline: new (opts: Record<string, unknown>) => GoogleMapsPolyline;
    InfoWindow: new (opts?: Record<string, unknown>) => GoogleMapsInfoWindow;
    DirectionsService?: new () => GoogleMapsDirectionsService;
    event?: {
      addListenerOnce: (
        instance: unknown,
        eventName: string,
        handler: () => void
      ) => GoogleMapsEventListener;
      clearInstanceListeners: (instance: unknown) => void;
    };
    SymbolPath: {
      CIRCLE: unknown;
      FORWARD_CLOSED_ARROW: unknown;
    };
  };
}

export type GoogleMapsLoadResult =
  | { status: 'ready'; google: GoogleMapsNamespace }
  | { status: 'missing_key'; reason: string }
  | { status: 'offline'; reason: string }
  | { status: 'auth_failed'; reason: string }
  | { status: 'error'; reason: string };

const SCRIPT_ID = 'dmt-google-maps-sdk';
const CALLBACK_NAME = '__dmtGoogleMapsInit';
const LOAD_TIMEOUT_MS = 8000;

let loadPromise: Promise<GoogleMapsLoadResult> | null = null;
let authFailed = false;

export function getGoogleMapsApiKey(): string {
  return (import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '').trim();
}

export function hasGoogleMapsAuthFailed(): boolean {
  return authFailed;
}

export function markGoogleMapsAuthFailure(): void {
  authFailed = true;
}

export function resetGoogleMapsLoader(): void {
  authFailed = false;
  loadPromise = null;
}

export function getThemeAccentHex(theme: AppTheme = 'Tactical Cyan'): string {
  switch (theme) {
    case 'Amber Noir':
      return '#FBBF24';
    case 'Emerald Recon':
      return '#34D399';
    case 'Crimson Pulse':
      return '#FB7185';
    case 'Tactical Cyan':
    default:
      return '#2DD4BF';
  }
}

export function buildGoogleMapsWalkingUrl(
  point: GoogleMapsLatLng,
  origin?: GoogleMapsLatLng
): string {
  const params = new URLSearchParams({
    api: '1',
    destination: `${point.lat.toFixed(6)},${point.lng.toFixed(6)}`,
    travelmode: 'walking',
  });
  if (origin) {
    params.set('origin', `${origin.lat.toFixed(6)},${origin.lng.toFixed(6)}`);
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function loadGoogleMapsApiWithStatus(): Promise<GoogleMapsLoadResult> {
  if (typeof window === 'undefined') {
    return Promise.resolve({
      status: 'error',
      reason: 'Google Maps unavailable in non-browser environment',
    });
  }

  if (authFailed) {
    return Promise.resolve({
      status: 'auth_failed',
      reason: 'Google Maps billing/API key not active — using dark Leaflet radar',
    });
  }

  const apiKey = getGoogleMapsApiKey();
  if (!apiKey) {
    return Promise.resolve({
      status: 'missing_key',
      reason: 'No Google Maps API key configured — using dark Leaflet radar',
    });
  }

  const existing = (window as unknown as { google?: GoogleMapsNamespace }).google;
  if (existing?.maps?.Map) {
    return Promise.resolve({ status: 'ready', google: existing });
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return Promise.resolve({
      status: 'offline',
      reason: 'Offline mode detected — using cached Leaflet radar',
    });
  }

  if (loadPromise) return loadPromise;

  loadPromise = new Promise<GoogleMapsLoadResult>((resolve) => {
    let settled = false;
    const win = window as unknown as Record<string, unknown>;

    const cleanup = () => {
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
      }
      delete win[CALLBACK_NAME];
    };

    const finish = (result: GoogleMapsLoadResult, allowRetry = false) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (allowRetry) {
        loadPromise = null;
      }
      resolve(result);
    };

    const timeoutId = window.setTimeout(() => {
      const staleScript = document.getElementById(SCRIPT_ID);
      if (staleScript) staleScript.remove();
      finish(
        {
          status: 'error',
          reason: 'Google Maps timed out on slow connection — using dark Leaflet radar',
        },
        true
      );
    }, LOAD_TIMEOUT_MS);

    win[CALLBACK_NAME] = () => {
      if (authFailed) {
        finish({
          status: 'auth_failed',
          reason: 'Google Maps billing/API key not active — using dark Leaflet radar',
        });
        return;
      }
      const g = (window as unknown as { google?: GoogleMapsNamespace }).google;
      if (g?.maps?.Map) {
        finish({ status: 'ready', google: g });
      } else {
        finish(
          {
            status: 'error',
            reason: 'Google Maps SDK loaded without Map constructor — using dark Leaflet radar',
          },
          true
        );
      }
    };

    // Remove any previously failed script element before injecting a fresh one
    const prevScript = document.getElementById(SCRIPT_ID);
    if (prevScript) prevScript.remove();

    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey
    )}&v=weekly&loading=async&callback=${CALLBACK_NAME}`;
    script.async = true;
    script.defer = true;
    script.onerror = () => {
      script.remove();
      finish(
        {
          status: 'error',
          reason: 'Could not reach Google Maps servers — using dark Leaflet radar',
        },
        true
      );
    };
    document.head.appendChild(script);
  });

  return loadPromise;
}

export async function loadGoogleMapsApi(): Promise<GoogleMapsNamespace | null> {
  const result = await loadGoogleMapsApiWithStatus();
  return result.status === 'ready' ? result.google : null;
}

export const DARK_TACTICAL_MAP_STYLES = [
  { elementType: 'geometry', stylers: [{ color: '#0b1117' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0b1117' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#94a3b8' }] },
  {
    featureType: 'administrative.locality',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#cbd5e1' }],
  },
  {
    featureType: 'poi.business',
    stylers: [{ visibility: 'off' }],
  },
  {
    featureType: 'poi.park',
    elementType: 'geometry',
    stylers: [{ color: '#102026' }],
  },
  {
    featureType: 'poi.park',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#64748b' }],
  },
  {
    featureType: 'road',
    elementType: 'geometry',
    stylers: [{ color: '#1c2936' }],
  },
  {
    featureType: 'road',
    elementType: 'geometry.stroke',
    stylers: [{ color: '#0f172a' }],
  },
  {
    featureType: 'road',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#94a3b8' }],
  },
  {
    featureType: 'road.arterial',
    elementType: 'geometry',
    stylers: [{ color: '#243547' }],
  },
  {
    featureType: 'road.highway',
    elementType: 'geometry',
    stylers: [{ color: '#2c4257' }],
  },
  {
    featureType: 'transit.station',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#94a3b8' }],
  },
  {
    featureType: 'water',
    elementType: 'geometry',
    stylers: [{ color: '#07131d' }],
  },
  {
    featureType: 'water',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#475569' }],
  },
];

export function getTacticalMapStyles(theme: AppTheme = 'Tactical Cyan') {
  const accent = getThemeAccentHex(theme);
  return [
    ...DARK_TACTICAL_MAP_STYLES,
    {
      featureType: 'transit.station',
      elementType: 'labels.icon',
      stylers: [{ saturation: -40 }],
    },
    {
      featureType: 'road.highway',
      elementType: 'geometry.stroke',
      stylers: [{ color: accent }, { lightness: -65 }],
    },
  ];
}
