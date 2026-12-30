import type { GeoPoint, TourLandmark, WaypointNode } from '../types/mystery';

export const DEFAULT_GEOFENCE_RADIUS_METERS = 15;
export const GPS_DRIFT_THRESHOLD_METERS = 12;
export const GPS_DRIFT_FALLBACK_BUFFER_METERS = 12;

const EARTH_RADIUS_METERS = 6371000;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

/**
 * Great-circle Haversine distance between two WGS84 coordinates in meters.
 */
export function haversineDistanceMeters(a: GeoPoint, b: GeoPoint): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);

  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
  return EARTH_RADIUS_METERS * c;
}

/**
 * Initial compass bearing (0-359 degrees clockwise from true north) from `from` to `to`.
 */
export function calculateBearingDegrees(from: GeoPoint, to: GeoPoint): number {
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);
  const dLng = toRad(to.lng - from.lng);

  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  const raw = toDeg(Math.atan2(y, x));
  return (raw + 360) % 360;
}

export function formatCompassCardinal(degrees: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round((((degrees % 360) + 360) % 360) / 45) % 8;
  return dirs[idx];
}

export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters)) return '---';
  if (meters < 1000) return `${Math.round(meters)}m`;
  return `${(meters / 1000).toFixed(2)}km`;
}

/**
 * Offset a coordinate by north/east meter deltas (flat-earth local tangent approximation, accurate < 5km).
 */
export function offsetGeoPoint(
  origin: GeoPoint,
  northMeters: number,
  eastMeters: number
): GeoPoint {
  const dLat = (northMeters / EARTH_RADIUS_METERS) * (180 / Math.PI);
  const dLng =
    (eastMeters / (EARTH_RADIUS_METERS * Math.cos(toRad(origin.lat)))) * (180 / Math.PI);
  return {
    lat: Number((origin.lat + dLat).toFixed(6)),
    lng: Number((origin.lng + dLng).toFixed(6)),
  };
}

/**
 * Re-anchors all trail waypoints around a new live GPS origin while preserving their exact
 * meter offsets and compass relationships.
 */
export function relocateWaypointsToOrigin(
  waypoints: WaypointNode[],
  originalOrigin: GeoPoint,
  newOrigin: GeoPoint,
  walkingRadiusMeters = 250
): WaypointNode[] {
  const latScale = EARTH_RADIUS_METERS * (Math.PI / 180);
  const origLngScale = latScale * Math.cos(toRad(originalOrigin.lat));
  const radiusScale = Math.max(1, walkingRadiusMeters / 250);

  return waypoints.map((wp) => {
    const northMeters = (wp.coordinates.lat - originalOrigin.lat) * latScale * radiusScale;
    const eastMeters = (wp.coordinates.lng - originalOrigin.lng) * origLngScale * radiusScale;
    return {
      ...wp,
      coordinates: offsetGeoPoint(newOrigin, northMeters, eastMeters),
    };
  });
}

/**
 * Re-anchors non-clue tour landmarks around a new live GPS origin using the same
 * local meter offsets as the trail waypoints.
 */
export function relocateTourLandmarksToOrigin(
  landmarks: TourLandmark[],
  originalOrigin: GeoPoint,
  newOrigin: GeoPoint,
  walkingRadiusMeters = 250
): TourLandmark[] {
  const latScale = EARTH_RADIUS_METERS * (Math.PI / 180);
  const origLngScale = latScale * Math.cos(toRad(originalOrigin.lat));
  const radiusScale = Math.max(1, walkingRadiusMeters / 250);

  return landmarks.map((lm) => {
    const northMeters = (lm.coordinates.lat - originalOrigin.lat) * latScale * radiusScale;
    const eastMeters = (lm.coordinates.lng - originalOrigin.lng) * origLngScale * radiusScale;
    return {
      ...lm,
      coordinates: offsetGeoPoint(newOrigin, northMeters, eastMeters),
    };
  });
}

/**
 * Moves a simulated player point toward a target coordinate by up to `stepMeters`.
 */
export function movePointToward(
  current: GeoPoint,
  target: GeoPoint,
  stepMeters: number
): GeoPoint {
  const distance = haversineDistanceMeters(current, target);
  if (distance <= stepMeters || distance < 0.5) {
    return { ...target };
  }
  const ratio = stepMeters / distance;
  return {
    lat: Number((current.lat + (target.lat - current.lat) * ratio).toFixed(6)),
    lng: Number((current.lng + (target.lng - current.lng) * ratio).toFixed(6)),
  };
}

export interface GpsSample {
  point: GeoPoint;
  accuracyMeters: number;
  timestamp: number;
}

export interface StabilizedReading {
  smoothedPosition: GeoPoint;
  driftDeltaMeters: number;
  isDriftFallbackActive: boolean;
}

/**
 * Inverse-variance rolling GPS stabilizer with automatic 12-meter urban-canyon drift detection.
 */
export class GpsDriftStabilizer {
  private samples: GpsSample[] = [];
  private readonly maxSamples: number;

  constructor(maxSamples = 5) {
    this.maxSamples = maxSamples;
  }

  reset(): void {
    this.samples = [];
  }

  ingest(sample: GpsSample): StabilizedReading {
    this.samples.push(sample);
    if (this.samples.length > this.maxSamples) {
      this.samples.shift();
    }

    let sumWeight = 0;
    let sumLat = 0;
    let sumLng = 0;

    for (const s of this.samples) {
      const clampedAcc = Math.max(s.accuracyMeters, 3);
      const weight = 1 / (clampedAcc * clampedAcc);
      sumWeight += weight;
      sumLat += s.point.lat * weight;
      sumLng += s.point.lng * weight;
    }

    const smoothedPosition: GeoPoint = {
      lat: sumLat / sumWeight,
      lng: sumLng / sumWeight,
    };

    const driftDeltaMeters = haversineDistanceMeters(sample.point, smoothedPosition);
    const isDriftFallbackActive =
      sample.accuracyMeters > GPS_DRIFT_THRESHOLD_METERS ||
      driftDeltaMeters > GPS_DRIFT_THRESHOLD_METERS;

    return {
      smoothedPosition,
      driftDeltaMeters,
      isDriftFallbackActive,
    };
  }
}

export interface ProximityEvaluation {
  distanceMeters: number;
  bearingDegrees: number;
  effectiveGeofenceRadius: number;
  isWithinGeofence: boolean;
  isWithinNominalGeofence: boolean;
  isDriftFallbackActive: boolean;
}

/**
 * Computes waypoint proximity using standard 15m geofence + automatic 12m GPS drift fallback expansion.
 */
export function evaluateWaypointProximity(
  playerPosition: GeoPoint,
  waypoint: WaypointNode,
  rawAccuracyMeters: number,
  driftDeltaMeters = 0
): ProximityEvaluation {
  const nominalRadius = waypoint.geofenceRadiusMeters || DEFAULT_GEOFENCE_RADIUS_METERS;
  const isDriftFallbackActive =
    rawAccuracyMeters > GPS_DRIFT_THRESHOLD_METERS ||
    driftDeltaMeters > GPS_DRIFT_THRESHOLD_METERS;

  const effectiveGeofenceRadius = isDriftFallbackActive
    ? nominalRadius + GPS_DRIFT_FALLBACK_BUFFER_METERS
    : nominalRadius;

  const distanceMeters = haversineDistanceMeters(playerPosition, waypoint.coordinates);
  const bearingDegrees = calculateBearingDegrees(playerPosition, waypoint.coordinates);

  return {
    distanceMeters,
    bearingDegrees,
    effectiveGeofenceRadius,
    isWithinGeofence: distanceMeters <= effectiveGeofenceRadius,
    isWithinNominalGeofence: distanceMeters <= nominalRadius,
    isDriftFallbackActive,
  };
}
