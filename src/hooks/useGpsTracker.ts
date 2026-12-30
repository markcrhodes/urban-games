import { useEffect } from 'react';
import { useGameStore } from '../store/useGameStore';

/**
 * Continuous HTML5 Geolocation watchPosition hook when GPS source is set to 'live'.
 * Feeds raw coordinates and horizontal accuracy into the Zustand store's
 * 15m geofence + 12m GPS drift stabilization engine.
 */
export function useGpsTracker(): void {
  const source = useGameStore((s) => s.gps.source);
  const sessionId = useGameStore((s) => s.session?.sessionId);
  const ingestGpsFix = useGameStore((s) => s.ingestGpsFix);
  const setGpsPermissionState = useGameStore((s) => s.setGpsPermissionState);

  useEffect(() => {
    if (!sessionId || source !== 'live') return;

    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGpsPermissionState(
        'unavailable',
        'Geolocation API unavailable on this device — switch to Demo Sim'
      );
      return;
    }

    setGpsPermissionState('prompt', 'Acquiring high-accuracy GPS fix...');

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, accuracy, heading, speed } = position.coords;
        ingestGpsFix({
          lat: latitude,
          lng: longitude,
          accuracy: Number.isFinite(accuracy) ? accuracy : 15,
          heading: Number.isFinite(heading ?? NaN) ? heading : null,
          speed: Number.isFinite(speed ?? NaN) ? speed : null,
          source: 'live',
          permissionState: 'granted',
        });
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          setGpsPermissionState(
            'denied',
            'Location permission denied — enable GPS or switch to Demo Sim'
          );
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          setGpsPermissionState(
            'unavailable',
            'GPS satellites obstructed — 12m drift fallback or Demo Sim ready'
          );
        } else {
          setGpsPermissionState(
            'prompt',
            'GPS fix timed out — retrying high-accuracy satellite lock...'
          );
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 2500,
        timeout: 12000,
      }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [source, sessionId, ingestGpsFix, setGpsPermissionState]);
}
