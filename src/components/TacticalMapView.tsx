import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Crosshair,
  ExternalLink,
  Footprints,
  Landmark,
  Layers,
  LocateFixed,
  MapPin,
  Navigation,
  RotateCcw,
  Satellite,
  ShieldAlert,
  Target,
  X,
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { MapOnboardingTour } from './MapOnboardingTour';
import type { TourLandmark } from '../types/mystery';
import {
  formatCompassCardinal,
  formatDistance,
  haversineDistanceMeters,
} from '../utils/geo';
import {
  buildGoogleMapsWalkingUrl,
  getThemeAccentHex,
  loadGoogleMapsApiWithStatus,
  markGoogleMapsAuthFailure,
  type GoogleMapInstance,
  type GoogleMapsCircle,
  type GoogleMapsInfoWindow,
  type GoogleMapsLatLng,
  type GoogleMapsMarker,
  type GoogleMapsNamespace,
  type GoogleMapsPolyline,
} from '../utils/googleMapsLoader';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fitGoogleBoundsSafe(
  gmap: GoogleMapInstance,
  gmaps: GoogleMapsNamespace,
  points: GoogleMapsLatLng[],
  maxZoom = 18
) {
  if (points.length === 0) return;
  const bounds = new gmaps.maps.LatLngBounds();
  points.forEach((pt) => bounds.extend(pt));
  gmap.fitBounds(bounds, { top: 72, right: 64, bottom: 64, left: 48 });

  if (gmaps.maps.event?.addListenerOnce) {
    gmaps.maps.event.addListenerOnce(gmap, 'bounds_changed', () => {
      const currentZoom = gmap.getZoom();
      if (typeof currentZoom === 'number' && currentZoom > maxZoom) {
        gmap.setZoom(maxZoom);
      }
    });
  }
}

export const TacticalMapView: React.FC = () => {
  const session = useGameStore((s) => s.session);
  const appTheme = useGameStore((s) => s.appTheme);
  const daylightBoost = useGameStore((s) => s.daylightBoost);
  const hasSeenMapTour = useGameStore((s) => s.hasSeenMapTour);
  const setHasSeenMapTour = useGameStore((s) => s.setHasSeenMapTour);
  const gps = useGameStore((s) => s.gps);
  const customOrigin = useGameStore((s) => s.customOrigin);
  const simulateDriftEnabled = useGameStore((s) => s.simulateDriftEnabled);
  const manualCheckInUnlockedIds = useGameStore((s) => s.manualCheckInUnlockedIds);
  const showTourLandmarks = useGameStore((s) => s.showTourLandmarks);
  const visitedLandmarkIds = useGameStore((s) => s.visitedLandmarkIds);

  const getActiveWaypoints = useGameStore((s) => s.getActiveWaypoints);
  const getActiveTourLandmarks = useGameStore((s) => s.getActiveTourLandmarks);
  const getActiveWaypoint = useGameStore((s) => s.getActiveWaypoint);
  const getActiveFieldIntel = useGameStore((s) => s.getActiveFieldIntel);
  const setGpsSourceMode = useGameStore((s) => s.setGpsSourceMode);
  const stepTowardActiveWaypoint = useGameStore((s) => s.stepTowardActiveWaypoint);
  const teleportToActiveWaypoint = useGameStore((s) => s.teleportToActiveWaypoint);
  const toggleSimulateDrift = useGameStore((s) => s.toggleSimulateDrift);
  const relocateTrailToCurrentPosition = useGameStore(
    (s) => s.relocateTrailToCurrentPosition
  );
  const resetTrailLocation = useGameStore((s) => s.resetTrailLocation);
  const triggerManualDriftCheckIn = useGameStore((s) => s.triggerManualDriftCheckIn);
  const toggleShowTourLandmarks = useGameStore((s) => s.toggleShowTourLandmarks);
  const toggleLandmarkVisited = useGameStore((s) => s.toggleLandmarkVisited);
  const selectWaypointIndex = useGameStore((s) => s.selectWaypointIndex);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  const [controlsExpanded, setControlsExpanded] = useState(false);
  const [targetExpanded, setTargetExpanded] = useState(false);
  const [selectedLandmark, setSelectedLandmark] = useState<TourLandmark | null>(null);
  const [mapEngine, setMapEngine] = useState<'loading' | 'google' | 'leaflet'>('loading');
  const [googleMapType, setGoogleMapType] = useState<'roadmap' | 'hybrid'>('roadmap');
  const [googleFallbackReason, setGoogleFallbackReason] = useState<string | null>(null);
  const [streetRoutePath, setStreetRoutePath] = useState<GoogleMapsLatLng[] | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const overlayLayerRef = useRef<L.LayerGroup | null>(null);
  const playerLayerRef = useRef<L.LayerGroup | null>(null);

  // Google Maps persistent refs
  const gmapsNsRef = useRef<GoogleMapsNamespace | null>(null);
  const gmapRef = useRef<GoogleMapInstance | null>(null);
  const gmapOverlaysRef = useRef<Array<{ setMap: (m: GoogleMapInstance | null) => void }>>([]);
  const gmapInfoWindowRef = useRef<GoogleMapsInfoWindow | null>(null);
  const gmapAccCircleRef = useRef<GoogleMapsCircle | null>(null);
  const gmapVectorLineRef = useRef<GoogleMapsPolyline | null>(null);
  const gmapPlayerMarkerRef = useRef<GoogleMapsMarker | null>(null);
  const directionsCacheRef = useRef<Record<string, GoogleMapsLatLng[] | null>>({});

  const accentHex = useMemo(() => getThemeAccentHex(appTheme), [appTheme]);

  const waypoints = useMemo(
    () => getActiveWaypoints(),
    [
      getActiveWaypoints,
      session?.narrativeMode,
      session?.manchesterZone,
      session?.walkingRadiusMeters,
      session?.durationMinutes,
      session?.targetClueCount,
      session?.difficulty,
      customOrigin,
    ]
  );
  const tourLandmarks = useMemo(
    () => getActiveTourLandmarks(),
    [
      getActiveTourLandmarks,
      session?.narrativeMode,
      session?.manchesterZone,
      session?.walkingRadiusMeters,
      session?.durationMinutes,
      session?.targetClueCount,
      session?.difficulty,
      customOrigin,
    ]
  );
  const activeWaypoint = getActiveWaypoint();
  const activeFieldIntel = activeWaypoint ? getActiveFieldIntel(activeWaypoint.id) : null;

  const isActiveClueUnlocked = Boolean(
    activeWaypoint && session?.unlockedClues.includes(activeWaypoint.clueId)
  );
  const isManualOverrideReady = Boolean(
    activeWaypoint && manualCheckInUnlockedIds.includes(activeWaypoint.id)
  );
  const canLaunchVerifier =
    Boolean(activeWaypoint) &&
    (gps.isWithinGeofence || isManualOverrideReady || isActiveClueUnlocked);

  const clearGooglePlayerOverlays = useCallback(() => {
    gmapAccCircleRef.current?.setMap(null);
    gmapAccCircleRef.current = null;
    gmapVectorLineRef.current?.setMap(null);
    gmapVectorLineRef.current = null;
    gmapPlayerMarkerRef.current?.setMap(null);
    gmapPlayerMarkerRef.current = null;
  }, []);

  const teardownGoogleMap = useCallback(() => {
    gmapInfoWindowRef.current?.close();
    gmapInfoWindowRef.current = null;
    gmapOverlaysRef.current.forEach((o) => o.setMap(null));
    gmapOverlaysRef.current = [];
    clearGooglePlayerOverlays();
    if (gmapRef.current && gmapsNsRef.current?.maps.event?.clearInstanceListeners) {
      gmapsNsRef.current.maps.event.clearInstanceListeners(gmapRef.current);
    }
    gmapRef.current = null;
  }, [clearGooglePlayerOverlays]);

  // Initialize Google Maps (when VITE_GOOGLE_MAPS_API_KEY is set) or Leaflet fallback
  useEffect(() => {
    let cancelled = false;
    if (!mapContainerRef.current) return;

    const prevAuthFailure = (window as unknown as { gm_authFailure?: () => void })
      .gm_authFailure;

    function initLeafletFallback() {
      if (cancelled || !mapContainerRef.current || mapRef.current) return;
      mapContainerRef.current.innerHTML = '';
      const map = L.map(mapContainerRef.current, {
        center: [gps.position.lat, gps.position.lng],
        zoom: 17,
        minZoom: 13,
        maxZoom: 19,
        zoomControl: false,
        attributionControl: true,
      });

      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map);

      overlayLayerRef.current = L.layerGroup().addTo(map);
      playerLayerRef.current = L.layerGroup().addTo(map);

      map.on('click', (ev: L.LeafletMouseEvent) => {
        const currentState = useGameStore.getState();
        if (currentState.gps.source === 'simulated') {
          currentState.setSimulatedPosition({
            lat: Number(ev.latlng.lat.toFixed(6)),
            lng: Number(ev.latlng.lng.toFixed(6)),
          });
        }
      });

      mapRef.current = map;

      const pts: L.LatLngExpression[] = waypoints.map((w) => [
        w.coordinates.lat,
        w.coordinates.lng,
      ]);
      pts.push([gps.position.lat, gps.position.lng]);
      map.fitBounds(L.latLngBounds(pts), { padding: [55, 55], maxZoom: 17 });
      setMapEngine('leaflet');
    }

    async function initMap() {
      // Hook Google Maps auth/billing failure callback so we never show a broken grey error box
      (window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
        markGoogleMapsAuthFailure();
        if (cancelled) return;
        teardownGoogleMap();
        setGoogleFallbackReason(
          'Google Maps billing/API not active yet — using dark Leaflet radar'
        );
        initLeafletFallback();
      };

      const loadResult = await loadGoogleMapsApiWithStatus();
      if (cancelled || !mapContainerRef.current) return;

      if (loadResult.status === 'ready') {
        const gmaps = loadResult.google;
        gmapsNsRef.current = gmaps;
        const gmap = new gmaps.maps.Map(mapContainerRef.current, {
          center: { lat: gps.position.lat, lng: gps.position.lng },
          zoom: 17,
          minZoom: 12,
          maxZoom: 20,
          mapTypeId: googleMapType,
          styles: [],
          disableDefaultUI: true,
          gestureHandling: 'greedy',
          clickableIcons: false,
          backgroundColor: '#0B1117',
        });

        gmapInfoWindowRef.current = new gmaps.maps.InfoWindow({
          maxWidth: 260,
        });

        gmap.addListener('click', (ev) => {
          gmapInfoWindowRef.current?.close();
          if (!ev.latLng) return;
          const currentState = useGameStore.getState();
          if (currentState.gps.source === 'simulated') {
            currentState.setSimulatedPosition({
              lat: Number(ev.latLng.lat().toFixed(6)),
              lng: Number(ev.latLng.lng().toFixed(6)),
            });
          }
        });

        const pts: GoogleMapsLatLng[] = [
          ...waypoints.map((w) => w.coordinates),
          gps.position,
        ];
        fitGoogleBoundsSafe(gmap, gmaps, pts, 17);

        gmapRef.current = gmap;
        setGoogleFallbackReason(null);
        setMapEngine('google');
        return;
      }

      if (loadResult.status !== 'missing_key') {
        setGoogleFallbackReason(loadResult.reason);
      }
      initLeafletFallback();
    }

    initMap();

    return () => {
      cancelled = true;
      (window as unknown as { gm_authFailure?: () => void }).gm_authFailure =
        prevAuthFailure;
      teardownGoogleMap();
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync Google Maps visual style & map type (Tactical Dark vs Satellite Hybrid)
  useEffect(() => {
    if (mapEngine !== 'google' || !gmapRef.current) return;
    gmapRef.current.setMapTypeId(googleMapType);
    gmapRef.current.setOptions({
      styles: [],
    });
  }, [mapEngine, googleMapType, appTheme, daylightBoost]);

  // Re-fit viewport automatically when trail is anchored to current location or reset
  useEffect(() => {
    if (waypoints.length === 0) return;
    if (mapEngine === 'google' && gmapRef.current && gmapsNsRef.current) {
      const pts: GoogleMapsLatLng[] = [
        ...waypoints.map((w) => w.coordinates),
        gps.position,
      ];
      fitGoogleBoundsSafe(gmapRef.current, gmapsNsRef.current, pts, 17);
      return;
    }
    if (mapEngine === 'leaflet' && mapRef.current) {
      const pts: L.LatLngExpression[] = waypoints.map((w) => [
        w.coordinates.lat,
        w.coordinates.lng,
      ]);
      pts.push([gps.position.lat, gps.position.lng]);
      mapRef.current.fitBounds(L.latLngBounds(pts), { padding: [55, 55], maxZoom: 17 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customOrigin, session?.manchesterZone, session?.walkingRadiusMeters]);

  // Fetch optional street-level walking route via Google DirectionsService (graceful fallback)
  useEffect(() => {
    if (
      mapEngine !== 'google' ||
      !gmapsNsRef.current?.maps.DirectionsService ||
      waypoints.length < 2
    ) {
      setStreetRoutePath(null);
      return;
    }

    const cacheKey = waypoints
      .map((w) => `${w.coordinates.lat.toFixed(5)},${w.coordinates.lng.toFixed(5)}`)
      .join('|');

    if (cacheKey in directionsCacheRef.current) {
      setStreetRoutePath(directionsCacheRef.current[cacheKey]);
      return;
    }

    let cancelled = false;
    try {
      const service = new gmapsNsRef.current.maps.DirectionsService();
      const origin = waypoints[0].coordinates;
      const destination = waypoints[waypoints.length - 1].coordinates;
      const intermediate = waypoints.slice(1, -1).map((w) => ({
        location: w.coordinates,
        stopover: true,
      }));

      service.route(
        {
          origin,
          destination,
          waypoints: intermediate,
          travelMode: 'WALKING',
        },
        (result, status) => {
          if (cancelled) return;
          const overview = result?.routes?.[0]?.overview_path;
          if (status === 'OK' && overview && overview.length > 1) {
            const path = overview.map((pt) => ({ lat: pt.lat(), lng: pt.lng() }));
            directionsCacheRef.current[cacheKey] = path;
            setStreetRoutePath(path);
          } else {
            directionsCacheRef.current[cacheKey] = null;
            setStreetRoutePath(null);
          }
        }
      );
    } catch {
      directionsCacheRef.current[cacheKey] = null;
      setStreetRoutePath(null);
    }

    return () => {
      cancelled = true;
    };
  }, [mapEngine, waypoints]);

  // Re-render waypoints, trail polyline, and geofence rings when session/waypoints/drift/theme change
  useEffect(() => {
    if (!session) return;

    // Google Maps overlay rendering
    if (mapEngine === 'google' && gmapRef.current && gmapsNsRef.current) {
      const gm = gmapsNsRef.current.maps;
      const gmap = gmapRef.current;
      gmapOverlaysRef.current.forEach((o) => o.setMap(null));
      gmapOverlaysRef.current = [];

      const routePath =
        streetRoutePath && streetRoutePath.length > 1
          ? streetRoutePath
          : waypoints.map((w) => w.coordinates);

      const routeLine = new gm.Polyline({
        path: routePath,
        strokeColor: accentHex,
        strokeOpacity: streetRoutePath ? 0.8 : 0,
        strokeWeight: streetRoutePath ? 4 : 3,
        icons: streetRoutePath
          ? undefined
          : [
              {
                icon: {
                  path: 'M 0,-1 0,1',
                  strokeOpacity: 0.7,
                  strokeColor: accentHex,
                  scale: 3,
                },
                offset: '0',
                repeat: '14px',
              },
            ],
        clickable: false,
        map: gmap,
      });
      gmapOverlaysRef.current.push(routeLine);

      waypoints.forEach((wp, idx) => {
        const unlocked = session.unlockedClues.includes(wp.clueId);
        const isActive = idx === session.currentWaypointIndex;
        const color = unlocked ? '#34D399' : isActive ? accentHex : '#64748B';

        const fence = new gm.Circle({
          center: wp.coordinates,
          radius: wp.geofenceRadiusMeters,
          strokeColor: color,
          strokeOpacity: 0.9,
          strokeWeight: isActive ? 2.5 : 1.5,
          fillColor: color,
          fillOpacity: isActive ? 0.22 : 0.08,
          clickable: false,
          map: gmap,
        });
        gmapOverlaysRef.current.push(fence);

        if (isActive && gps.isDriftFallbackActive) {
          const driftRing = new gm.Circle({
            center: wp.coordinates,
            radius: gps.effectiveGeofenceRadius,
            strokeColor: '#FBBF24',
            strokeOpacity: 0.9,
            strokeWeight: 2,
            fillColor: '#FBBF24',
            fillOpacity: 0.09,
            clickable: false,
            map: gmap,
          });
          gmapOverlaysRef.current.push(driftRing);
        }

        const marker = new gm.Marker({
          position: wp.coordinates,
          map: gmap,
          title: `${idx + 1}. ${wp.name}`,
          zIndex: isActive ? 300 : unlocked ? 200 : 100,
          label: {
            text: unlocked ? '✓' : `${idx + 1}`,
            color: unlocked ? '#064E3B' : '#0F161D',
            fontWeight: 'bold',
            fontSize: isActive ? '13px' : '12px',
          },
          icon: {
            path: gm.SymbolPath.CIRCLE,
            scale: isActive ? 15 : 12,
            fillColor: color,
            fillOpacity: 1,
            strokeColor: isActive ? '#F8FAFC' : '#0F161D',
            strokeWeight: isActive ? 3 : 2.5,
          },
        });

        marker.addListener('click', () => {
          selectWaypointIndex(idx);
          const walkUrl = buildGoogleMapsWalkingUrl(wp.coordinates);
          const statusLabel = unlocked
            ? 'CLEARED'
            : isActive
            ? 'ACTIVE TARGET'
            : `NODE ${String(idx + 1).padStart(2, '0')}`;
          const statusColor = unlocked ? '#34D399' : accentHex;
          if (gmapInfoWindowRef.current) {
            gmapInfoWindowRef.current.setContent(`
              <div style="font-family:'Space Grotesk',system-ui,sans-serif;color:#F8FAFC;padding:2px 4px;min-width:170px;">
                <div style="font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:800;letter-spacing:0.06em;color:${statusColor};margin-bottom:3px;">
                  ${statusLabel} · ${wp.geofenceRadiusMeters}M GEOFENCE
                </div>
                <div style="font-size:13px;font-weight:700;line-height:1.25;margin-bottom:6px;">
                  ${escapeHtml(wp.name)}
                </div>
                <a
                  href="${walkUrl}"
                  target="_blank"
                  rel="noopener noreferrer"
                  style="display:inline-flex;align-items:center;gap:4px;font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:700;color:${accentHex};text-decoration:none;"
                >
                  Open Walking Directions ↗
                </a>
              </div>
            `);
            gmapInfoWindowRef.current.open({ map: gmap, anchor: marker });
          }
        });

        gmapOverlaysRef.current.push(marker);
      });

      // Render non-clue scenic Tour Landmarks along the route corridor
      if (showTourLandmarks) {
        tourLandmarks.forEach((lm) => {
          const isVisited = visitedLandmarkIds.includes(lm.id);
          const lmColor = isVisited ? '#34D399' : '#F59E0B';
          const lmMarker = new gm.Marker({
            position: lm.coordinates,
            map: gmap,
            title: `Tour Landmark: ${lm.name}`,
            zIndex: 60,
            label: {
              text: isVisited ? '✓' : '★',
              color: '#0F161D',
              fontWeight: 'bold',
              fontSize: '10px',
            },
            icon: {
              path: 'M 0,-11 L 10,0 L 0,11 L -10,0 Z',
              scale: 1.05,
              fillColor: lmColor,
              fillOpacity: 0.95,
              strokeColor: '#0F161D',
              strokeWeight: 2,
            },
          });

          lmMarker.addListener('click', () => {
            gmapInfoWindowRef.current?.close();
            setSelectedLandmark(lm);
          });

          gmapOverlaysRef.current.push(lmMarker);
        });
      }
      return;
    }

    const layer = overlayLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    // Trail connector line
    const routeCoords: L.LatLngExpression[] = waypoints.map((w) => [
      w.coordinates.lat,
      w.coordinates.lng,
    ]);
    L.polyline(routeCoords, {
      color: accentHex,
      weight: 3,
      opacity: 0.55,
      dashArray: '8 8',
    }).addTo(layer);

    waypoints.forEach((wp, idx) => {
      const unlocked = session.unlockedClues.includes(wp.clueId);
      const isActive = idx === session.currentWaypointIndex;

      // Nominal 15m geofence circle
      L.circle([wp.coordinates.lat, wp.coordinates.lng], {
        radius: wp.geofenceRadiusMeters,
        color: unlocked ? '#34D399' : isActive ? accentHex : '#64748B',
        fillColor: unlocked ? '#34D399' : isActive ? accentHex : '#334155',
        fillOpacity: isActive ? 0.2 : 0.08,
        weight: isActive ? 2.5 : 1.5,
      }).addTo(layer);

      // Expanded +12m GPS drift fallback ring on active waypoint when drift fallback activates
      if (isActive && gps.isDriftFallbackActive) {
        L.circle([wp.coordinates.lat, wp.coordinates.lng], {
          radius: gps.effectiveGeofenceRadius,
          color: '#FBBF24',
          fillColor: '#FBBF24',
          fillOpacity: 0.09,
          weight: 2,
          dashArray: '6 6',
        }).addTo(layer);
      }

      // Custom tactical waypoint marker icon
      const borderColor = unlocked ? '#34D399' : isActive ? accentHex : '#64748B';
      const bgColor = unlocked ? '#064E3B' : isActive ? '#0F161D' : '#16202A';
      const label = unlocked ? '✓' : `0${idx + 1}`;

      const icon = L.divIcon({
        className: 'custom-wp-marker',
        html: `
          <div style="
            position: relative;
            width: 36px;
            height: 36px;
            border-radius: 9999px;
            background: ${bgColor};
            border: 3px solid ${borderColor};
            color: ${unlocked ? '#A7F3D0' : isActive ? accentHex : '#CBD5E1'};
            display: flex;
            align-items: center;
            justify-content: center;
            font-family: 'JetBrains Mono', monospace;
            font-weight: 800;
            font-size: 13px;
            box-shadow: 0 0 ${isActive ? '18px rgba(45,212,191,0.65)' : '8px rgba(0,0,0,0.6)'};
          ">
            ${label}
          </div>
        `,
        iconSize: [36, 36],
        iconAnchor: [18, 18],
      });

      const marker = L.marker([wp.coordinates.lat, wp.coordinates.lng], { icon }).addTo(
        layer
      );

      marker.on('click', () => {
        setSelectedLandmark(null);
        selectWaypointIndex(idx);
      });

      marker.bindTooltip(`${idx + 1}. ${wp.name}`, {
        direction: 'top',
        offset: [0, -18],
        opacity: 0.95,
      });
    });

    // Render non-clue scenic Tour Landmarks along the route corridor
    if (showTourLandmarks) {
      tourLandmarks.forEach((lm) => {
        const isVisited = visitedLandmarkIds.includes(lm.id);
        const borderColor = isVisited ? '#34D399' : '#F59E0B';
        const bgColor = isVisited ? '#064E3B' : '#291D0B';
        const textColor = isVisited ? '#A7F3D0' : '#FDE68A';

        const lmIcon = L.divIcon({
          className: 'custom-tour-landmark-marker',
          html: `
            <div style="
              width: 24px;
              height: 24px;
              transform: rotate(45deg);
              border-radius: 5px;
              background: ${bgColor};
              border: 2px solid ${borderColor};
              box-shadow: 0 0 10px rgba(245, 158, 11, 0.45);
              display: flex;
              align-items: center;
              justify-content: center;
            ">
              <span style="
                transform: rotate(-45deg);
                color: ${textColor};
                font-size: 11px;
                font-weight: 800;
                line-height: 1;
              ">${isVisited ? '✓' : '★'}</span>
            </div>
          `,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });

        const lmMarker = L.marker([lm.coordinates.lat, lm.coordinates.lng], {
          icon: lmIcon,
          zIndexOffset: -50,
        }).addTo(layer);

        lmMarker.on('click', () => {
          setSelectedLandmark(lm);
        });

        lmMarker.bindTooltip(`★ ${lm.name} (Tour Stop)`, {
          direction: 'top',
          offset: [0, -14],
          opacity: 0.95,
        });
      });
    }
  }, [
    mapEngine,
    waypoints,
    tourLandmarks,
    showTourLandmarks,
    visitedLandmarkIds,
    streetRoutePath,
    session,
    accentHex,
    gps.isDriftFallbackActive,
    gps.effectiveGeofenceRadius,
    selectWaypointIndex,
  ]);

  // Update player marker, accuracy halo, and bearing line smoothly (in-place on Google Maps)
  useEffect(() => {
    if (mapEngine === 'google' && gmapRef.current && gmapsNsRef.current) {
      const gm = gmapsNsRef.current.maps;
      const gmap = gmapRef.current;

      const accColor = gps.isDriftFallbackActive ? '#FBBF24' : '#38BDF8';
      const accRadius = Math.max(4, gps.rawAccuracyMeters);
      if (!gmapAccCircleRef.current) {
        gmapAccCircleRef.current = new gm.Circle({
          center: gps.position,
          radius: accRadius,
          strokeColor: accColor,
          strokeOpacity: 0.75,
          strokeWeight: 1.5,
          fillColor: accColor,
          fillOpacity: 0.14,
          clickable: false,
          map: gmap,
        });
      } else {
        gmapAccCircleRef.current.setCenter(gps.position);
        gmapAccCircleRef.current.setRadius(accRadius);
        gmapAccCircleRef.current.setOptions({
          strokeColor: accColor,
          fillColor: accColor,
        });
      }

      const vectorColor = gps.isWithinGeofence ? '#34D399' : accentHex;
      if (activeWaypoint) {
        const vectorIcons = [
          {
            icon: {
              path: 'M 0,-1 0,1',
              strokeOpacity: 0.9,
              strokeColor: vectorColor,
              scale: 2.5,
            },
            offset: '0',
            repeat: '11px',
          },
        ];
        if (!gmapVectorLineRef.current) {
          gmapVectorLineRef.current = new gm.Polyline({
            path: [gps.position, activeWaypoint.coordinates],
            strokeColor: vectorColor,
            strokeOpacity: 0,
            strokeWeight: 2,
            icons: vectorIcons,
            clickable: false,
            map: gmap,
          });
        } else {
          gmapVectorLineRef.current.setPath([gps.position, activeWaypoint.coordinates]);
          gmapVectorLineRef.current.setOptions({
            strokeColor: vectorColor,
            icons: vectorIcons,
          });
        }
      } else if (gmapVectorLineRef.current) {
        gmapVectorLineRef.current.setMap(null);
        gmapVectorLineRef.current = null;
      }

      const playerIcon = {
        path: gm.SymbolPath.FORWARD_CLOSED_ARROW,
        scale: 6.5,
        rotation: Math.round(gps.headingDegrees ?? gps.bearingToActiveWaypoint),
        fillColor: gps.isWithinGeofence ? '#34D399' : accentHex,
        fillOpacity: 1,
        strokeColor: '#0F161D',
        strokeWeight: 2,
      };
      if (!gmapPlayerMarkerRef.current) {
        gmapPlayerMarkerRef.current = new gm.Marker({
          position: gps.position,
          map: gmap,
          zIndex: 1000,
          icon: playerIcon,
          title: 'Your Squad Position',
        });
      } else {
        gmapPlayerMarkerRef.current.setPosition(gps.position);
        gmapPlayerMarkerRef.current.setIcon(playerIcon);
      }
      return;
    }

    const layer = playerLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    // GPS horizontal accuracy halo
    L.circle([gps.position.lat, gps.position.lng], {
      radius: Math.max(4, gps.rawAccuracyMeters),
      color: gps.isDriftFallbackActive ? '#FBBF24' : '#38BDF8',
      fillColor: gps.isDriftFallbackActive ? '#FBBF24' : '#38BDF8',
      fillOpacity: 0.14,
      weight: 1.5,
      dashArray: gps.isDriftFallbackActive ? '4 4' : undefined,
    }).addTo(layer);

    // Line of sight from player to active waypoint
    if (activeWaypoint) {
      L.polyline(
        [
          [gps.position.lat, gps.position.lng],
          [activeWaypoint.coordinates.lat, activeWaypoint.coordinates.lng],
        ],
        {
          color: gps.isWithinGeofence ? '#34D399' : accentHex,
          weight: 2,
          opacity: 0.85,
          dashArray: '4 6',
        }
      ).addTo(layer);
    }

    const heading = gps.headingDegrees ?? gps.bearingToActiveWaypoint;
    const playerIcon = L.divIcon({
      className: 'player-gps-marker',
      html: `
        <div style="position:relative;width:30px;height:30px;display:flex;align-items:center;justify-content:center;">
          <div style="
            position:absolute;
            inset:-4px;
            border-radius:9999px;
            border:2px solid ${gps.isWithinGeofence ? '#34D399' : accentHex};
            opacity:0.55;
          "></div>
          <div style="
            width:18px;
            height:18px;
            border-radius:9999px;
            background:${gps.isWithinGeofence ? '#34D399' : accentHex};
            border:3px solid #0F161D;
            box-shadow:0 0 14px rgba(45,212,191,0.9);
            transform:rotate(${Math.round(heading)}deg);
          ">
            <div style="
              width:0;
              height:0;
              border-left:5px solid transparent;
              border-right:5px solid transparent;
              border-bottom:9px solid #F8FAFC;
              position:absolute;
              top:-11px;
              left:1px;
            "></div>
          </div>
        </div>
      `,
      iconSize: [30, 30],
      iconAnchor: [15, 15],
    });

    L.marker([gps.position.lat, gps.position.lng], {
      icon: playerIcon,
      zIndexOffset: 500,
    }).addTo(layer);
  }, [mapEngine, gps, activeWaypoint, accentHex]);

  const handleRecenter = () => {
    if (mapEngine === 'google' && gmapRef.current) {
      gmapRef.current.panTo(gps.position);
      gmapRef.current.setZoom(18);
      return;
    }
    if (!mapRef.current) return;
    mapRef.current.flyTo([gps.position.lat, gps.position.lng], 18, {
      duration: 0.55,
    });
  };

  const handleFitTrail = () => {
    if (mapEngine === 'google' && gmapRef.current && gmapsNsRef.current) {
      const pts: GoogleMapsLatLng[] = [
        ...waypoints.map((w) => w.coordinates),
        gps.position,
      ];
      fitGoogleBoundsSafe(gmapRef.current, gmapsNsRef.current, pts, 18);
      return;
    }
    if (!mapRef.current) return;
    const pts: L.LatLngExpression[] = waypoints.map((w) => [
      w.coordinates.lat,
      w.coordinates.lng,
    ]);
    pts.push([gps.position.lat, gps.position.lng]);
    mapRef.current.fitBounds(L.latLngBounds(pts), { padding: [55, 55], maxZoom: 18 });
  };

  const handleToggleGoogleMapType = () => {
    setGoogleMapType((prev) => (prev === 'roadmap' ? 'hybrid' : 'roadmap'));
  };

  if (!session || !activeWaypoint) return null;

  const walkingDirectionsUrl = buildGoogleMapsWalkingUrl(
    activeWaypoint.coordinates,
    gps.source === 'live' ? gps.position : undefined
  );

  return (
    <div className="relative flex flex-col h-full w-full overflow-hidden bg-[#E8F0F8]">
      {/* Map Viewport */}
      <div className="relative flex-1 min-h-0">
        <div
          ref={mapContainerRef}
          className="h-full w-full z-0"
          aria-label="Interactive Mystery Trail Geofence Map"
        />

        {/* Tactical Map Loading Overlay */}
        {mapEngine === 'loading' && (
          <div className="absolute inset-0 z-[350] flex flex-col items-center justify-center bg-[#0B1117]/95 text-slate-300">
            <div className="w-10 h-10 rounded-full border-2 border-[#2DD4BF]/30 border-t-[#2DD4BF] animate-spin" />
            <p className="mt-3 font-mono text-xs font-bold uppercase tracking-widest text-[#2DD4BF]">
              Initializing Tactical Map...
            </p>
          </div>
        )}

        {/* TOP-CENTER: Playful Bright Floating Target Pill (High-Contrast Over Daytime Map) */}
        <div className="pointer-events-none absolute top-2.5 inset-x-2.5 z-[400] flex justify-center">
          <div
            data-tour-target="map-target-pill"
            className={`pointer-events-auto w-full max-w-md rounded-2xl bg-white/95 backdrop-blur-md transition-all ${
              canLaunchVerifier
                ? 'border-2 border-[#22C55E] shadow-[0_4px_0_0_#15803D]'
                : gps.isDriftFallbackActive
                ? 'border-2 border-[#F59E0B] shadow-[0_4px_0_0_#B45309]'
                : 'border-2 border-[#14213D] shadow-[0_4px_0_0_#14213D]'
            }`}
          >
            <button
              type="button"
              onClick={() => setTargetExpanded((v) => !v)}
              aria-expanded={targetExpanded}
              className="w-full min-h-[46px] px-3 py-2 flex items-center justify-between gap-2 text-left"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="shrink-0 font-mono text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#0EA5E9] text-white">
                  {String(session.currentWaypointIndex + 1).padStart(2, '0')}/
                  {String(waypoints.length).padStart(2, '0')}
                </span>
                <span className="font-display text-sm sm:text-base font-bold text-[#14213D] truncate">
                  {activeWaypoint.name}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="flex items-center gap-1 font-mono text-xs sm:text-sm font-extrabold text-[#15803D]">
                  <Navigation
                    className="w-3.5 h-3.5 shrink-0 transition-transform text-[#0EA5E9]"
                    style={{
                      transform: `rotate(${Math.round(gps.bearingToActiveWaypoint)}deg)`,
                    }}
                  />
                  <span>{formatDistance(gps.distanceToActiveWaypoint)}</span>
                </div>
                {targetExpanded ? (
                  <ChevronUp className="w-4 h-4 text-[#4A5D7A] shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#4A5D7A] shrink-0" />
                )}
              </div>
            </button>

            {targetExpanded && (
              <div className="px-3 pb-3 pt-2 border-t border-[#E2E8F0] flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                  <div className="flex items-center gap-2">
                    {isActiveClueUnlocked ? (
                      <span className="inline-flex items-center gap-1 font-bold text-[#15803D]">
                        <CheckCircle2 className="w-3.5 h-3.5" /> CLEARED
                      </span>
                    ) : canLaunchVerifier ? (
                      <span className="inline-flex items-center gap-1 font-bold text-[#16A34A] animate-pulse">
                        <Target className="w-3.5 h-3.5" /> YOU’RE HERE!
                      </span>
                    ) : (
                      <span className="font-bold text-[#4A5D7A]">
                        GET WITHIN {gps.effectiveGeofenceRadius}m
                      </span>
                    )}
                    <span className="text-[#64748B]">
                      · {Math.round(gps.bearingToActiveWaypoint)}°{' '}
                      {formatCompassCardinal(gps.bearingToActiveWaypoint)}
                    </span>
                  </div>
                </div>

                {session.selectedRole === 'Archivist' && activeFieldIntel && (
                  <p className="text-xs font-semibold text-[#334155] leading-relaxed">
                    <span className="text-[#0284C7] font-extrabold">Clue Note: </span>
                    {activeWaypoint.targetDescription}
                  </p>
                )}

                <div className="flex items-center gap-2 pt-0.5">
                  <a
                    href={walkingDirectionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-h-[38px] px-3 rounded-xl bg-[#0EA5E9] hover:bg-[#0284C7] text-white font-display font-bold text-xs flex items-center justify-center gap-1.5 transition shadow-sm"
                  >
                    <span>Google Maps Walk</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setTargetExpanded(false);
                      handleFitTrail();
                    }}
                    className="min-h-[38px] px-3 rounded-xl bg-[#F4F7FB] border-2 border-[#DCE6F2] hover:border-[#0EA5E9] text-[#14213D] font-bold text-xs flex items-center gap-1.5 transition"
                  >
                    <Compass className="w-3.5 h-3.5 text-[#0EA5E9]" />
                    <span>Full Trail</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* BOTTOM-CENTER EDGE: Tour Landmark Stop Card OR Contextual Drift/Breach CTA (Hidden at rest for 80%+ map canvas) */}
        {(selectedLandmark || gps.isDriftFallbackActive || canLaunchVerifier) && (
          <div className="pointer-events-none absolute bottom-3 left-2.5 right-16 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 z-[405] flex flex-col items-center gap-1.5 sm:w-full max-w-md">
            {selectedLandmark && (() => {
              const isVisited = visitedLandmarkIds.includes(selectedLandmark.id);
              const distMeters = Math.round(
                haversineDistanceMeters(gps.position, selectedLandmark.coordinates)
              );
              const lmWalkUrl = buildGoogleMapsWalkingUrl(
                selectedLandmark.coordinates,
                gps.source === 'live' ? gps.position : undefined
              );
              return (
                <div className="pointer-events-auto w-full rounded-2xl bg-[#0F161D]/95 border-2 border-amber-400/90 p-3 shadow-2xl backdrop-blur-md">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-400/15 text-amber-300 border border-amber-400/40">
                          <Landmark className="w-3 h-3" /> TOUR LANDMARK · NOT A CLUE
                        </span>
                        {isVisited && (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-emerald-300">
                            <CheckCircle2 className="w-3 h-3" /> VISITED
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 text-sm font-bold text-white leading-snug">
                        {selectedLandmark.name}
                      </h3>
                      <p className="text-[11px] font-mono text-slate-400 truncate">
                        {selectedLandmark.address} · {formatDistance(distMeters)} away
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedLandmark(null)}
                      aria-label="Close Landmark Details"
                      className="shrink-0 w-8 h-8 rounded-lg bg-[#16202A] border border-[#2D4255] text-slate-300 hover:text-white hover:border-amber-400 flex items-center justify-center transition"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="mt-1.5 text-xs text-slate-200 leading-relaxed line-clamp-3">
                    {selectedLandmark.highlight}
                  </p>

                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        toggleLandmarkVisited(selectedLandmark.id, selectedLandmark.name)
                      }
                      className={`flex-1 min-h-[40px] px-3 rounded-xl font-mono text-xs font-extrabold uppercase tracking-wide flex items-center justify-center gap-1.5 transition active:scale-95 ${
                        isVisited
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/60'
                          : 'bg-amber-400 text-[#0F161D] hover:bg-amber-300'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isVisited ? 'Visited Stop' : 'Mark Stop Visited'}</span>
                    </button>
                    <a
                      href={lmWalkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] px-3 rounded-xl bg-[#16202A] border border-[#2D4255] hover:border-amber-400 text-amber-300 font-mono text-xs font-bold flex items-center gap-1 transition"
                    >
                      <span>Walk</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              );
            })()}

            {gps.isDriftFallbackActive && (
              <div className="pointer-events-auto w-full rounded-xl bg-[#0F161D]/95 border-2 border-amber-400 px-3 py-1.5 shadow-2xl backdrop-blur-md flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-amber-200 text-[11px] font-semibold min-w-0">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="truncate">
                    12m Drift Fallback (±{Math.round(gps.rawAccuracyMeters)}m ·{' '}
                    {gps.effectiveGeofenceRadius}m halo)
                  </span>
                </div>
                {!canLaunchVerifier && gps.distanceToActiveWaypoint <= 65 && (
                  <button
                    type="button"
                    onClick={() => triggerManualDriftCheckIn(activeWaypoint.id)}
                    className="shrink-0 px-2.5 py-1.5 rounded-lg bg-amber-400 text-[#0F161D] font-extrabold text-[11px] uppercase tracking-wide hover:bg-amber-300 active:scale-95 transition"
                  >
                    Check-In
                  </button>
                )}
              </div>
            )}

            {canLaunchVerifier && (
              <button
                type="button"
                onClick={() => setActiveTab('verify')}
                className="pointer-events-auto w-full touch-target px-4 py-2.5 flex items-center justify-center gap-2 rounded-2xl bg-[#2DD4BF] text-[#0F161D] font-extrabold text-xs sm:text-sm uppercase tracking-wider shadow-2xl shadow-[#2DD4BF]/35 hover:bg-[#5EEAD4] active:scale-[0.99] transition"
              >
                <Crosshair className="w-4 h-4" />
                {isActiveClueUnlocked
                  ? 'Re-Inspect Dead Drop Verifier'
                  : 'Breach Confirmed — Open Verifier'}
              </button>
            )}
          </div>
        )}

        {/* RIGHT EDGE: Minimal Playful Floating Action Rail (Crisp White Buttons Over Daytime Map) */}
        <div className="absolute right-2.5 bottom-3 z-[400] flex flex-col gap-2">
          <button
            type="button"
            data-tour-target="map-recenter"
            onClick={handleRecenter}
            title="Center on My GPS"
            aria-label="Center on My GPS"
            style={
              {
                '--ug-lip': '#14213D',
                boxShadow: '0 3px 0 0 #14213D',
              } as React.CSSProperties
            }
            className="ug-btn-3d touch-target w-11 h-11 rounded-full bg-white border-2 border-[#14213D] text-[#0EA5E9] flex items-center justify-center"
          >
            <LocateFixed className="w-5 h-5" />
          </button>
          <button
            type="button"
            data-tour-target="map-layers"
            onClick={() => setControlsExpanded((v) => !v)}
            title="Map Layers, Landmarks & GPS Tools"
            aria-label="Map Layers, Landmarks and GPS Tools"
            style={
              {
                '--ug-lip': '#14213D',
                boxShadow: '0 3px 0 0 #14213D',
              } as React.CSSProperties
            }
            className={`ug-btn-3d relative touch-target w-11 h-11 rounded-full border-2 border-[#14213D] flex items-center justify-center ${
              controlsExpanded
                ? 'bg-[#0EA5E9] text-white'
                : 'bg-white text-[#14213D]'
            }`}
          >
            <Layers className="w-5 h-5" />
            {!controlsExpanded && (showTourLandmarks || gps.source === 'simulated') && (
              <span className="absolute top-0 right-0 w-3 h-3 rounded-full bg-[#FACC15] border-2 border-[#14213D]" />
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Map Layers, Telemetry & Field GPS Sheet (Closed by default for 80%+ pure map) */}
      {controlsExpanded && (
        <div className="shrink-0 bg-[#16202A] border-t-2 border-[#2D4255] px-3 py-3 z-20 max-h-[52dvh] overflow-y-auto">
          <div className="max-w-3xl mx-auto flex flex-col gap-3">
            {/* Sheet Header + Compact GPS Telemetry Strip */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-slate-200 font-bold">
                  <Satellite
                    className={`w-3.5 h-3.5 ${
                      gps.isDriftFallbackActive ? 'text-amber-400' : 'text-[#2DD4BF]'
                    }`}
                  />
                  ±{Math.round(gps.rawAccuracyMeters)}m
                  {gps.source === 'simulated' ? ' SIM' : ' LIVE'}
                </span>
                {mapEngine !== 'loading' && (
                  <span className="px-1.5 py-0.5 rounded bg-[#0F161D] border border-[#2D4255] text-[10px] font-bold uppercase text-slate-300">
                    {mapEngine === 'google'
                      ? googleMapType === 'hybrid'
                        ? 'GOOGLE SAT'
                        : 'GOOGLE'
                      : 'LEAFLET'}
                  </span>
                )}
                {session.selectedRole === 'Navigator' && (
                  <span className="hidden sm:inline text-slate-400">
                    {gps.position.lat.toFixed(4)}, {gps.position.lng.toFixed(4)} · Δ
                    {gps.driftDeltaMeters.toFixed(1)}m
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setControlsExpanded(false);
                    setHasSeenMapTour(false);
                  }}
                  className="px-2.5 h-8 rounded-lg bg-[#0F161D] border border-[#2D4255] hover:border-[#FACC15] font-mono text-[10px] font-extrabold text-[#FACC15] uppercase"
                >
                  Replay Guide
                </button>
                <button
                  type="button"
                  onClick={() => setControlsExpanded(false)}
                  aria-label="Close Map Layers and Controls"
                  className="w-8 h-8 rounded-lg bg-[#0F161D] border border-[#2D4255] text-slate-300 hover:text-white flex items-center justify-center shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {googleFallbackReason && (
              <div className="rounded-lg bg-[#0F161D] border border-[#2D4255] px-2.5 py-1.5 font-mono text-[10px] text-slate-300">
                {googleFallbackReason}
              </div>
            )}

            {/* Quick Map View Toggles: Landmarks, Satellite/Dark, Fit Trail */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  if (showTourLandmarks) setSelectedLandmark(null);
                  toggleShowTourLandmarks();
                }}
                className={`min-h-[42px] px-2.5 py-2 rounded-xl border-2 font-mono text-[11px] font-extrabold flex items-center justify-center gap-1.5 transition ${
                  showTourLandmarks
                    ? 'bg-amber-400/20 text-amber-300 border-amber-400'
                    : 'bg-[#0F161D] text-slate-300 border-[#2D4255] hover:border-amber-400'
                }`}
              >
                <Landmark className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  Landmarks{tourLandmarks.length > 0 ? ` (${tourLandmarks.length})` : ''}
                </span>
              </button>

              {mapEngine === 'google' ? (
                <button
                  type="button"
                  onClick={handleToggleGoogleMapType}
                  className={`min-h-[42px] px-2.5 py-2 rounded-xl border-2 font-mono text-[11px] font-extrabold flex items-center justify-center gap-1.5 transition ${
                    googleMapType === 'hybrid'
                      ? 'bg-[#2DD4BF] text-[#0F161D] border-[#2DD4BF]'
                      : 'bg-[#0F161D] text-slate-200 border-[#2D4255] hover:border-[#2DD4BF]'
                  }`}
                >
                  <Layers className="w-4 h-4 shrink-0" />
                  <span>{googleMapType === 'hybrid' ? 'Satellite' : 'Dark Map'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleRecenter}
                  className="min-h-[42px] px-2.5 py-2 rounded-xl bg-[#0F161D] border-2 border-[#2D4255] hover:border-[#2DD4BF] text-slate-200 font-mono text-[11px] font-extrabold flex items-center justify-center gap-1.5 transition"
                >
                  <LocateFixed className="w-4 h-4 text-[#2DD4BF] shrink-0" />
                  <span>My GPS</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  handleFitTrail();
                  setControlsExpanded(false);
                }}
                className="min-h-[42px] px-2.5 py-2 rounded-xl bg-[#0F161D] border-2 border-[#2D4255] hover:border-[#2DD4BF] text-slate-200 font-mono text-[11px] font-extrabold flex items-center justify-center gap-1.5 transition"
              >
                <Compass className="w-4 h-4 text-[#2DD4BF] shrink-0" />
                <span>Full Trail</span>
              </button>
            </div>
            {/* Row 1: Waypoint Quick-Select + GPS Mode Switch */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {waypoints.map((wp, idx) => {
                  const unlocked = session.unlockedClues.includes(wp.clueId);
                  const active = idx === session.currentWaypointIndex;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => selectWaypointIndex(idx)}
                      className={`min-h-[40px] px-3 rounded-lg font-mono text-xs font-extrabold border-2 transition whitespace-nowrap ${
                        active
                          ? 'bg-[#2DD4BF] text-[#0F161D] border-[#2DD4BF]'
                          : unlocked
                          ? 'bg-emerald-950/70 text-emerald-300 border-emerald-500/60'
                          : 'bg-[#0F161D] text-slate-300 border-[#2D4255] hover:border-slate-400'
                      }`}
                    >
                      {unlocked ? `✓ WP${idx + 1}` : `WP${idx + 1}`}
                    </button>
                  );
                })}
              </div>

              <div className="inline-flex rounded-lg bg-[#0F161D] p-1 border border-[#2D4255]">
                <button
                  type="button"
                  onClick={() => setGpsSourceMode('live')}
                  className={`min-h-[38px] px-3 rounded-md font-mono text-xs font-bold transition ${
                    gps.source === 'live'
                      ? 'bg-[#2DD4BF] text-[#0F161D]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  LIVE GPS
                </button>
                <button
                  type="button"
                  onClick={() => setGpsSourceMode('simulated')}
                  className={`min-h-[38px] px-3 rounded-md font-mono text-xs font-bold transition ${
                    gps.source === 'simulated'
                      ? 'bg-[#2DD4BF] text-[#0F161D]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  DEMO SIM
                </button>
              </div>
            </div>

            {/* Row 2: Tactical Field Actions (48px Touch Targets) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {gps.source === 'simulated' ? (
                <>
                  <button
                    type="button"
                    onClick={() => stepTowardActiveWaypoint(15)}
                    className="touch-target px-3 py-2 rounded-xl bg-[#0F161D] border-2 border-[#2D4255] hover:border-[#2DD4BF] text-slate-100 font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition"
                  >
                    <Footprints className="w-4 h-4 text-[#2DD4BF]" />
                    <span>Walk +15m</span>
                  </button>
                  <button
                    type="button"
                    onClick={teleportToActiveWaypoint}
                    className="touch-target px-3 py-2 rounded-xl bg-[#2DD4BF]/15 border-2 border-[#2DD4BF] text-[#2DD4BF] font-extrabold text-xs flex items-center justify-center gap-1.5 hover:bg-[#2DD4BF]/25 active:scale-95 transition"
                  >
                    <Target className="w-4 h-4" />
                    <span>Enter 15m Zone</span>
                  </button>
                </>
              ) : (
                <div className="col-span-2 touch-target px-3 py-2 rounded-xl bg-[#0F161D] border border-[#2D4255] flex items-center gap-2 text-xs text-slate-200">
                  <Satellite className="w-4 h-4 text-[#2DD4BF] shrink-0" />
                  <span className="truncate">{gps.statusMessage}</span>
                </div>
              )}

              <button
                type="button"
                onClick={toggleSimulateDrift}
                className={`touch-target px-3 py-2 rounded-xl border-2 font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition ${
                  simulateDriftEnabled
                    ? 'bg-amber-400 text-[#0F161D] border-amber-300'
                    : 'bg-[#0F161D] text-amber-300 border-amber-500/50 hover:border-amber-400'
                }`}
              >
                <ShieldAlert className="w-4 h-4" />
                <span>{simulateDriftEnabled ? 'Drift: ON (±19m)' : 'Test 12m Drift'}</span>
              </button>

              {customOrigin ? (
                <button
                  type="button"
                  onClick={resetTrailLocation}
                  className="touch-target px-3 py-2 rounded-xl bg-[#0F161D] border-2 border-[#2D4255] text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 hover:border-[#2DD4BF] active:scale-95 transition"
                >
                  <RotateCcw className="w-4 h-4 text-[#2DD4BF]" />
                  <span>Reset Trail</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={relocateTrailToCurrentPosition}
                  className="touch-target px-3 py-2 rounded-xl bg-[#0F161D] border-2 border-[#2D4255] text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 hover:border-[#2DD4BF] active:scale-95 transition"
                >
                  <MapPin className="w-4 h-4 text-[#2DD4BF]" />
                  <span>Anchor Here</span>
                </button>
              )}
            </div>

            {gps.source === 'simulated' && (
              <p className="text-[11px] font-mono text-slate-400 text-center">
                TIP: Tap anywhere on the map to move your squad GPS marker · Switch to LIVE
                GPS outdoors to use watchPosition
              </p>
            )}
          </div>
        </div>
      )}
      {/* First-Time Interactive 7s Merge-and-Flash Map Guide */}
      {!hasSeenMapTour && (
        <MapOnboardingTour onComplete={() => setHasSeenMapTour(true)} />
      )}
    </div>
  );
};
