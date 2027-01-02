import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { DEFAULT_NARRATIVE_MODE, getTrailForMode } from '../data/trails';
import { MODE_CAPABILITIES } from '../data/extendedModes';
import {
  getRiddleForClue,
  isRiddleAnswerCorrect,
} from '../data/mysteryRiddles';
import {
  MANCHESTER_ALL_ZONES,
  buildDynamicManchesterJourney,
} from '../data/manchesterRouteEngine';
import {
  TIER_SCORE_POINTS,
  computeEffectiveSolveTier,
} from '../utils/tierTimerEngine';
import {
  clearDirectorMediaBlobs,
  deleteDirectorMediaBlob,
  saveDirectorMediaBlob,
} from '../services/directorMediaDb';
import {
  SquadSyncTransport,
  loadSharedSessionSnapshot,
  saveSharedSessionSnapshot,
  type SquadSyncMessage,
  type SyncedSquadPayload,
} from '../services/squadSync';
import type {
  AccusationResult,
  AppTab,
  AppTheme,
  ClueItem,
  ClueSolveTier,
  Difficulty,
  DirectorClipMeta,
  DirectorMediaType,
  GameSession,
  GeoPoint,
  GpsSourceMode,
  GpsTelemetry,
  NarrativeMode,
  Role,
  SquadPeer,
  Suspect,
  SyncEventLog,
  TourLandmark,
  TrailDuration,
  VerificationEngineMode,
  WalkingRadiusMeters,
  WaypointNode,
} from '../types/mystery';
import {
  DEFAULT_GEOFENCE_RADIUS_METERS,
  GpsDriftStabilizer,
  evaluateWaypointProximity,
  movePointToward,
  offsetGeoPoint,
  relocateTourLandmarksToOrigin,
  relocateWaypointsToOrigin,
} from '../utils/geo';
import {
  playCipherError,
  playCipherSuccess,
  playGeofenceLock,
  setTactileSoundEnabled,
} from '../utils/tactileFeedback';

function generateSessionCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'MT-';
  for (let i = 0; i < 4; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function generatePeerId(): string {
  return `peer-${Math.random().toString(36).slice(2, 9)}`;
}

const PEER_ID = generatePeerId();
const gpsStabilizer = new GpsDriftStabilizer(5);

export interface DeadDropVerificationResult {
  ok: boolean;
  message: string;
  clue?: ClueItem;
  alreadyUnlocked?: boolean;
  requiresRiddle?: boolean;
  solvedTier?: ClueSolveTier;
}

export type IntroStage = 'story' | 'suspects' | 'complete';

export interface PendingArEncounter {
  clueId: string;
  waypointId: string;
  waypointIndex: number;
  solvedTier: ClueSolveTier;
  eliminatedSuspectId?: string;
}

export interface GameStoreState {
  isAuthenticated: boolean;
  isInGame: boolean;
  hasPickedGameType: boolean;
  introStage: IntroStage;
  appTheme: AppTheme;
  preferredNarrativeMode: NarrativeMode | null;
  session: GameSession | null;
  activeTab: AppTab;
  verificationMode: VerificationEngineMode;
  customOrigin: GeoPoint | null;
  gps: GpsTelemetry;
  simulateDriftEnabled: boolean;
  manualCheckInUnlockedIds: string[];
  showTourLandmarks: boolean;
  visitedLandmarkIds: string[];
  peers: Record<string, SquadPeer>;
  activityLog: SyncEventLog[];
  accusation: AccusationResult | null;
  suspectNotes: Record<string, string>;
  soundEnabled: boolean;
  daylightBoost: boolean;
  hasSeenMapTour: boolean;
  newlyUnlockedClueId: string | null;
  lastSyncedAt: number | null;
  directorModeEnabled: boolean;
  directorClips: DirectorClipMeta[];
  dismissedCueIds: string[];
  waypointEnteredAt: Record<string, number>;
  waypointManualStepDowns: Record<string, number>;
  codeVerifiedWaypointIds: string[];
  clueSolveTiers: Record<string, ClueSolveTier>;
  pendingEliminationStage: PendingArEncounter | null;
  pendingArEncounter: PendingArEncounter | null;

  // Derived helpers
  getActiveWaypoints: () => WaypointNode[];
  getActiveTourLandmarks: () => TourLandmark[];
  getActiveWaypoint: () => WaypointNode | null;
  getActiveClues: () => ClueItem[];
  getActiveFieldIntel: (waypointId: string) => import('../types/mystery').WaypointFieldIntel | null;
  getHydratedSuspects: () => Suspect[];

  // Auth / Landing & Home Navigation (credential-free MVP entry)
  login: (mode?: NarrativeMode) => void;
  selectGameType: (mode: NarrativeMode) => void;
  openGameTypePicker: () => void;
  logout: () => void;
  goHome: () => void;
  resumeSession: () => void;
  setIntroStage: (stage: IntroStage) => void;

  // Session lifecycle
  startSession: (config: {
    sessionId?: string;
    squadName: string;
    selectedRole: Role;
    difficulty: Difficulty;
    narrativeMode: NarrativeMode;
    durationMinutes?: TrailDuration;
    walkingRadiusMeters?: WalkingRadiusMeters;
    targetClueCount?: number;
    directorModeEnabled?: boolean;
    manchesterZone?: string;
    theme?: AppTheme;
  }) => void;
  resetSession: () => void;
  setActiveTab: (tab: AppTab) => void;
  setVerificationMode: (mode: VerificationEngineMode) => void;
  setRole: (role: Role) => void;
  setAppTheme: (theme: AppTheme) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setDaylightBoost: (enabled: boolean) => void;
  setHasSeenMapTour: (seen: boolean) => void;
  dismissNewlyUnlockedClue: () => void;
  launchArFromEliminationStage: (eliminatedSuspectId?: string) => void;
  dismissEliminationStage: () => void;
  dismissArEncounter: () => void;

  // Director Mode & Journey Montage
  setDirectorModeEnabled: (enabled: boolean) => void;
  addDirectorClip: (params: {
    blob: Blob;
    mediaType: DirectorMediaType;
    locationName: string;
    caption: string;
    cueId?: string;
    waypointId?: string;
    durationSec?: number;
  }) => Promise<DirectorClipMeta | null>;
  removeDirectorClip: (clipId: string) => Promise<void>;
  dismissDirectorCue: (cueId: string) => void;

  // Geospatial & GPS drift controls
  setGpsSourceMode: (mode: GpsSourceMode) => void;
  ingestGpsFix: (params: {
    lat: number;
    lng: number;
    accuracy: number;
    heading?: number | null;
    speed?: number | null;
    source: GpsSourceMode;
    permissionState?: GpsTelemetry['permissionState'];
  }) => void;
  setGpsPermissionState: (
    state: GpsTelemetry['permissionState'],
    statusMessage?: string
  ) => void;
  stepTowardActiveWaypoint: (meters?: number) => void;
  teleportToActiveWaypoint: () => void;
  setSimulatedPosition: (point: GeoPoint) => void;
  toggleSimulateDrift: () => void;
  relocateTrailToCurrentPosition: () => void;
  resetTrailLocation: () => void;
  triggerManualDriftCheckIn: (waypointId: string) => void;
  toggleShowTourLandmarks: () => void;
  toggleLandmarkVisited: (landmarkId: string, landmarkName?: string) => void;

  // Dead drop verification, riddles & dynamic tier timer
  submitDeadDropCode: (
    waypointId: string,
    enteredCode: string
  ) => DeadDropVerificationResult;
  submitRiddleAnswer: (
    waypointId: string,
    answerText: string
  ) => DeadDropVerificationResult;
  bypassRiddleOnNoviceCascade: (waypointId: string) => DeadDropVerificationResult;
  stepDownWaypointTier: (waypointId: string) => void;
  selectWaypointIndex: (index: number) => void;

  // Suspect elimination board & accusation
  toggleSuspectElimination: (suspectId: string) => void;
  applyClueEliminationRule: (clueId: string) => void;
  setSuspectNote: (suspectId: string, note: string) => void;
  submitAccusation: (suspectId: string) => AccusationResult | null;
  clearAccusationForRetry: () => void;

  // Squad multi-device sync
  sendSquadPing: (text: string) => void;
  connectSync: () => void;
  applyRemoteSyncPayload: (payload: SyncedSquadPayload, fromPeer: string) => void;
}

const DEFAULT_TRAIL = getTrailForMode(DEFAULT_NARRATIVE_MODE);
const DEFAULT_MANCHESTER_ROUTE = buildDynamicManchesterJourney({
  trail: DEFAULT_TRAIL,
  durationMinutes: 60,
  walkingRadiusMeters: 2000,
  difficulty: 'Investigator',
});
const INITIAL_START_POS = offsetGeoPoint(
  DEFAULT_MANCHESTER_ROUTE.waypoints[0].coordinates,
  -38,
  -22
);

function makeInitialGps(
  waypoint: WaypointNode,
  pos: GeoPoint = INITIAL_START_POS,
  accuracy = 6,
  source: GpsSourceMode = 'simulated'
): GpsTelemetry {
  const prox = evaluateWaypointProximity(pos, waypoint, accuracy, 0);
  return {
    position: pos,
    rawAccuracyMeters: accuracy,
    driftDeltaMeters: 0,
    headingDegrees: prox.bearingDegrees,
    speedMps: 0,
    timestamp: Date.now(),
    source,
    isDriftFallbackActive: prox.isDriftFallbackActive,
    effectiveGeofenceRadius: prox.effectiveGeofenceRadius,
    distanceToActiveWaypoint: prox.distanceMeters,
    bearingToActiveWaypoint: prox.bearingDegrees,
    isWithinGeofence: prox.isWithinGeofence,
    permissionState: 'prompt',
    statusMessage:
      source === 'simulated'
        ? 'Field Simulator Ready — Switch to Live GPS outdoors'
        : 'Acquiring GPS satellites...',
  };
}

function appendLog(
  logs: SyncEventLog[],
  entry: Omit<SyncEventLog, 'id' | 'timestamp'>
): SyncEventLog[] {
  const next: SyncEventLog = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: Date.now(),
    ...entry,
  };
  return [next, ...logs].slice(0, 30);
}

let syncTransport: SquadSyncTransport | null = null;

function broadcastCurrentState(get: () => GameStoreState): void {
  const state = get();
  if (!state.session) return;

  const payload: SyncedSquadPayload = {
    session: state.session,
    customOrigin: state.customOrigin,
    accusation: state.accusation,
    suspectNotes: state.suspectNotes,
    updatedAt: Date.now(),
  };

  saveSharedSessionSnapshot(payload);

  if (syncTransport) {
    syncTransport.send({
      type: 'STATE_SYNC',
      senderId: PEER_ID,
      sessionId: state.session.sessionId,
      payload,
    });
  }
}

const memoryFallbackStorage = new Map<string, string>();
const safeStorage: StateStorage = {
  getItem: (name) => {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(name);
    }
    return memoryFallbackStorage.get(name) ?? null;
  },
  setItem: (name, value) => {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(name, value);
      return;
    }
    memoryFallbackStorage.set(name, value);
  },
  removeItem: (name) => {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(name);
      return;
    }
    memoryFallbackStorage.delete(name);
  },
};

export const useGameStore = create<GameStoreState>()(
  persist(
    (set, get) => ({
      isAuthenticated: false,
      isInGame: false,
      hasPickedGameType: false,
      introStage: 'complete',
      appTheme: 'Tactical Cyan',
      preferredNarrativeMode: null,
      session: null,
      activeTab: 'map',
      verificationMode: 'rotor',
      customOrigin: null,
      gps: makeInitialGps(DEFAULT_TRAIL.waypoints[0]),
      simulateDriftEnabled: false,
      manualCheckInUnlockedIds: [],
      showTourLandmarks: true,
      visitedLandmarkIds: [],
      peers: {},
      activityLog: [],
      accusation: null,
      suspectNotes: {},
      soundEnabled: true,
      daylightBoost: false,
      hasSeenMapTour: false,
      newlyUnlockedClueId: null,
      lastSyncedAt: null,
      directorModeEnabled: true,
      directorClips: [],
      dismissedCueIds: [],
      waypointEnteredAt: {},
      waypointManualStepDowns: {},
      codeVerifiedWaypointIds: [],
      clueSolveTiers: {},
      pendingEliminationStage: null,
      pendingArEncounter: null,

      getActiveWaypoints: () => {
        const { session, customOrigin } = get();
        const mode = session?.narrativeMode ?? DEFAULT_NARRATIVE_MODE;
        const trail = getTrailForMode(mode);
        const route = buildDynamicManchesterJourney({
          trail,
          durationMinutes: session?.durationMinutes ?? 60,
          walkingRadiusMeters: session?.walkingRadiusMeters ?? 2000,
          targetClueCount: session?.targetClueCount,
          difficulty: session?.difficulty ?? 'Investigator',
          zone: session?.manchesterZone,
        });
        if (!customOrigin) return route.waypoints;
        return relocateWaypointsToOrigin(
          route.waypoints,
          route.waypoints[0].coordinates,
          customOrigin,
          250
        );
      },

      getActiveTourLandmarks: () => {
        const { session, customOrigin } = get();
        const mode = session?.narrativeMode ?? DEFAULT_NARRATIVE_MODE;
        const trail = getTrailForMode(mode);
        const route = buildDynamicManchesterJourney({
          trail,
          durationMinutes: session?.durationMinutes ?? 60,
          walkingRadiusMeters: session?.walkingRadiusMeters ?? 2000,
          targetClueCount: session?.targetClueCount,
          difficulty: session?.difficulty ?? 'Investigator',
          zone: session?.manchesterZone,
        });
        if (!customOrigin || route.waypoints.length === 0) {
          return route.tourLandmarks;
        }
        return relocateTourLandmarksToOrigin(
          route.tourLandmarks,
          route.waypoints[0].coordinates,
          customOrigin,
          250
        );
      },

      toggleShowTourLandmarks: () => {
        set((state) => ({ showTourLandmarks: !state.showTourLandmarks }));
      },

      toggleLandmarkVisited: (landmarkId, landmarkName) => {
        set((state) => {
          const exists = state.visitedLandmarkIds.includes(landmarkId);
          const nextIds = exists
            ? state.visitedLandmarkIds.filter((id) => id !== landmarkId)
            : [...state.visitedLandmarkIds, landmarkId];
          return {
            visitedLandmarkIds: nextIds,
            activityLog: exists
              ? state.activityLog
              : appendLog(state.activityLog, {
                  actor: state.session?.squadName ?? 'SQUAD',
                  message: `Visited tour landmark: ${landmarkName ?? landmarkId}`,
                  type: 'info',
                }),
          };
        });
      },

      getActiveClues: () => {
        const { session } = get();
        const mode = session?.narrativeMode ?? DEFAULT_NARRATIVE_MODE;
        const trail = getTrailForMode(mode);
        return buildDynamicManchesterJourney({
          trail,
          durationMinutes: session?.durationMinutes ?? 60,
          walkingRadiusMeters: session?.walkingRadiusMeters ?? 2000,
          targetClueCount: session?.targetClueCount,
          difficulty: session?.difficulty ?? 'Investigator',
          zone: session?.manchesterZone,
        }).clues;
      },

      getActiveFieldIntel: (waypointId) => {
        const { session } = get();
        const mode = session?.narrativeMode ?? DEFAULT_NARRATIVE_MODE;
        const trail = getTrailForMode(mode);
        const route = buildDynamicManchesterJourney({
          trail,
          durationMinutes: session?.durationMinutes ?? 60,
          walkingRadiusMeters: session?.walkingRadiusMeters ?? 2000,
          targetClueCount: session?.targetClueCount,
          difficulty: session?.difficulty ?? 'Investigator',
          zone: session?.manchesterZone,
        });
        return route.fieldIntel[waypointId] ?? null;
      },

      getActiveWaypoint: () => {
        const { session } = get();
        const waypoints = get().getActiveWaypoints();
        if (!session || waypoints.length === 0) return waypoints[0] ?? null;
        const clamped = Math.max(
          0,
          Math.min(session.currentWaypointIndex, waypoints.length - 1)
        );
        return waypoints[clamped];
      },

      getHydratedSuspects: () => {
        const { session } = get();
        const mode = session?.narrativeMode ?? DEFAULT_NARRATIVE_MODE;
        const trail = getTrailForMode(mode);
        const route = buildDynamicManchesterJourney({
          trail,
          durationMinutes: session?.durationMinutes ?? 60,
          walkingRadiusMeters: session?.walkingRadiusMeters ?? 2000,
          targetClueCount: session?.targetClueCount,
          difficulty: session?.difficulty ?? 'Investigator',
          zone: session?.manchesterZone,
        });
        const eliminated = new Set(session?.eliminatedSuspectIds ?? []);
        return route.suspects.map((s) => ({
          ...s,
          status: eliminated.has(s.id) ? 'Eliminated' : 'Active',
        }));
      },

      login: (mode) =>
        set((state) => ({
          isAuthenticated: true,
          isInGame: false,
          hasPickedGameType: Boolean(mode),
          preferredNarrativeMode: mode ?? state.preferredNarrativeMode,
        })),

      selectGameType: (mode) => {
        const category = MODE_CAPABILITIES[mode]?.category ?? 'mystery';
        const matchedTheme: AppTheme =
          category === 'adventure'
            ? 'Amber Noir'
            : category === 'multi-team'
            ? 'Crimson Pulse'
            : 'Tactical Cyan';
        set({
          isAuthenticated: true,
          isInGame: false,
          hasPickedGameType: true,
          preferredNarrativeMode: mode,
          appTheme: matchedTheme,
        });
      },

      openGameTypePicker: () =>
        set({
          isInGame: false,
          hasPickedGameType: false,
        }),

      logout: () =>
        set({ isAuthenticated: false, isInGame: false, hasPickedGameType: false }),

      goHome: () => set({ isInGame: false, hasPickedGameType: true }),

      resumeSession: () =>
        set((state) => ({
          isAuthenticated: true,
          hasPickedGameType: true,
          isInGame: Boolean(state.session),
        })),

      setIntroStage: (introStage) => set({ introStage }),

      startSession: ({
        sessionId,
        squadName,
        selectedRole,
        difficulty,
        narrativeMode,
        durationMinutes = 60,
        walkingRadiusMeters = 2000,
        targetClueCount,
        directorModeEnabled,
        manchesterZone,
        theme,
      }) => {
        const currentTheme = theme ?? get().appTheme;
        const resolvedDirectorMode =
          typeof directorModeEnabled === 'boolean'
            ? directorModeEnabled
            : get().directorModeEnabled;
        const normalizedId = (sessionId?.trim().toUpperCase() || generateSessionCode()).replace(
          /[^A-Z0-9-]/g,
          ''
        );
        const existingSnapshot = sessionId ? loadSharedSessionSnapshot(normalizedId) : null;
        const activeMode = existingSnapshot?.session.narrativeMode ?? narrativeMode;
        const trail = getTrailForMode(activeMode);
        const resolvedZone = manchesterZone || MANCHESTER_ALL_ZONES;

        const nextSession: GameSession = existingSnapshot
          ? {
              ...existingSnapshot.session,
              squadName: squadName.trim() || existingSnapshot.session.squadName,
              selectedRole,
            }
          : {
              sessionId: normalizedId,
              squadName: squadName.trim() || 'Vanguard Four',
              selectedRole,
              difficulty,
              narrativeMode,
              durationMinutes,
              walkingRadiusMeters,
              targetClueCount,
              directorModeEnabled: resolvedDirectorMode,
              manchesterZone: resolvedZone,
              theme: currentTheme,
              currentWaypointIndex: 0,
              unlockedClues: [],
              eliminatedSuspectIds: [],
              startTime: Date.now(),
            };

        const activeCustomOrigin = existingSnapshot?.customOrigin ?? null;
        const route = buildDynamicManchesterJourney({
          trail,
          durationMinutes: nextSession.durationMinutes ?? 60,
          walkingRadiusMeters: nextSession.walkingRadiusMeters ?? 2000,
          targetClueCount: nextSession.targetClueCount,
          difficulty: nextSession.difficulty,
          zone: nextSession.manchesterZone,
        });
        const waypoints = activeCustomOrigin
          ? relocateWaypointsToOrigin(
              route.waypoints,
              route.waypoints[0].coordinates,
              activeCustomOrigin,
              250
            )
          : route.waypoints;
        const activeWp =
          waypoints[Math.min(nextSession.currentWaypointIndex, waypoints.length - 1)];
        const startPos = offsetGeoPoint(activeWp.coordinates, -36, -24);

        gpsStabilizer.reset();

        set({
          isAuthenticated: true,
          isInGame: true,
          hasSeenMapTour: false,
          introStage: existingSnapshot ? 'complete' : 'story',
          appTheme: currentTheme,
          directorModeEnabled: resolvedDirectorMode,
          dismissedCueIds: [],
          waypointEnteredAt: {},
          waypointManualStepDowns: {},
          codeVerifiedWaypointIds: [],
          clueSolveTiers: {},
          pendingEliminationStage: null,
          pendingArEncounter: null,
          session: nextSession,
          activeTab: 'map',
          customOrigin: activeCustomOrigin,
          gps: makeInitialGps(activeWp, startPos, 6, 'simulated'),
          simulateDriftEnabled: false,
          manualCheckInUnlockedIds: [],
          peers: {},
          accusation: existingSnapshot?.accusation ?? null,
          suspectNotes: existingSnapshot?.suspectNotes ?? {},
          newlyUnlockedClueId: null,
          activityLog: appendLog([], {
            actor: nextSession.squadName,
            message: existingSnapshot
              ? `Synced into live squad channel ${normalizedId} (${selectedRole})`
              : `Mission deployed: ${trail.title} [${difficulty}]`,
            type: 'sync',
          }),
        });

        get().connectSync();
        broadcastCurrentState(get);
      },

      resetSession: () => {
        if (syncTransport) {
          syncTransport.disconnect();
        }
        gpsStabilizer.reset();
        const prevClips = get().directorClips;
        if (prevClips.length > 0) {
          void clearDirectorMediaBlobs(prevClips.map((c) => c.id));
        }
        set({
          isInGame: false,
          introStage: 'complete',
          session: null,
          activeTab: 'map',
          customOrigin: null,
          simulateDriftEnabled: false,
          manualCheckInUnlockedIds: [],
          peers: {},
          accusation: null,
          suspectNotes: {},
          newlyUnlockedClueId: null,
          directorClips: [],
          dismissedCueIds: [],
          waypointEnteredAt: {},
          waypointManualStepDowns: {},
          codeVerifiedWaypointIds: [],
          clueSolveTiers: {},
          pendingEliminationStage: null,
          pendingArEncounter: null,
          activityLog: [],
          lastSyncedAt: null,
        });
      },

      setActiveTab: (tab) => set({ activeTab: tab }),

      setVerificationMode: (mode) => set({ verificationMode: mode }),

      setRole: (role) => {
        const { session } = get();
        if (!session) return;
        set((state) => ({
          session: state.session ? { ...state.session, selectedRole: role } : null,
          activityLog: appendLog(state.activityLog, {
            actor: session.squadName,
            message: `Switched operative role to ${role}`,
            type: 'info',
          }),
        }));
      },

      setAppTheme: (appTheme) =>
        set((state) => ({
          appTheme,
          session: state.session ? { ...state.session, theme: appTheme } : null,
        })),

      setSoundEnabled: (enabled) => {
        setTactileSoundEnabled(enabled);
        set({ soundEnabled: enabled });
      },

      setDaylightBoost: (enabled) => {
        set({ daylightBoost: enabled });
      },

      setHasSeenMapTour: (seen) => {
        set({ hasSeenMapTour: seen });
      },

      dismissNewlyUnlockedClue: () => set({ newlyUnlockedClueId: null }),

      launchArFromEliminationStage: (eliminatedSuspectId) =>
        set((state) => ({
          pendingArEncounter: state.pendingEliminationStage
            ? {
                ...state.pendingEliminationStage,
                eliminatedSuspectId:
                  eliminatedSuspectId ??
                  state.pendingEliminationStage.eliminatedSuspectId,
              }
            : null,
          pendingEliminationStage: null,
        })),

      dismissEliminationStage: () => set({ pendingEliminationStage: null }),

      dismissArEncounter: () => set({ pendingArEncounter: null }),

      setDirectorModeEnabled: (enabled) =>
        set((state) => ({
          directorModeEnabled: enabled,
          session: state.session
            ? { ...state.session, directorModeEnabled: enabled }
            : null,
        })),

      addDirectorClip: async ({
        blob,
        mediaType,
        locationName,
        caption,
        cueId,
        waypointId,
        durationSec,
      }) => {
        const { session } = get();
        if (!session) return null;
        const id = `clip-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        await saveDirectorMediaBlob(id, blob);
        const clip: DirectorClipMeta = {
          id,
          sessionId: session.sessionId,
          cueId,
          waypointId,
          locationName,
          mediaType,
          caption: caption.trim() || `${locationName} (${mediaType})`,
          capturedAt: Date.now(),
          durationSec,
        };
        set((state) => ({
          directorClips: [...state.directorClips, clip],
          activityLog: appendLog(state.activityLog, {
            actor: session.squadName,
            message: `Director Mode: captured ${mediaType} at ${locationName}`,
            type: 'info',
          }),
        }));
        return clip;
      },

      removeDirectorClip: async (clipId) => {
        await deleteDirectorMediaBlob(clipId);
        set((state) => ({
          directorClips: state.directorClips.filter((c) => c.id !== clipId),
        }));
      },

      dismissDirectorCue: (cueId) =>
        set((state) => ({
          dismissedCueIds: state.dismissedCueIds.includes(cueId)
            ? state.dismissedCueIds
            : [...state.dismissedCueIds, cueId],
        })),

      setGpsSourceMode: (mode) => {
        gpsStabilizer.reset();
        set((state) => ({
          gps: {
            ...state.gps,
            source: mode,
            statusMessage:
              mode === 'live'
                ? 'Listening to device GPS watchPosition...'
                : 'Field Simulator Active — Tap map or Walk Closer',
          },
        }));
      },

      ingestGpsFix: ({
        lat,
        lng,
        accuracy,
        heading = null,
        speed = null,
        source,
        permissionState,
      }) => {
        const state = get();
        const activeWp = state.getActiveWaypoint();
        if (!activeWp) return;

        const effectiveAccuracy = state.simulateDriftEnabled
          ? Math.max(accuracy, 18.5)
          : accuracy;

        const stabilized = gpsStabilizer.ingest({
          point: { lat, lng },
          accuracyMeters: effectiveAccuracy,
          timestamp: Date.now(),
        });

        const prox = evaluateWaypointProximity(
          stabilized.smoothedPosition,
          activeWp,
          effectiveAccuracy,
          stabilized.driftDeltaMeters
        );

        const previouslyInside = state.gps.isWithinGeofence;
        if (prox.isWithinGeofence && !previouslyInside) {
          playGeofenceLock();
        }

        const statusMessage = prox.isDriftFallbackActive
          ? `GPS Drift ±${Math.round(effectiveAccuracy)}m — 12m Fallback Engaged (${prox.effectiveGeofenceRadius}m halo)`
          : prox.isWithinGeofence
          ? `15m Geofence Breached — Dead Drop Active at ${activeWp.name}`
          : source === 'live'
          ? `GPS Locked ±${Math.round(effectiveAccuracy)}m`
          : `Simulator Locked ±${Math.round(effectiveAccuracy)}m`;

        set((prev) => ({
          waypointEnteredAt:
            prox.isWithinGeofence && !prev.waypointEnteredAt[activeWp.id]
              ? { ...prev.waypointEnteredAt, [activeWp.id]: Date.now() }
              : prev.waypointEnteredAt,
          gps: {
            position: stabilized.smoothedPosition,
            rawAccuracyMeters: effectiveAccuracy,
            driftDeltaMeters: stabilized.driftDeltaMeters,
            headingDegrees: heading ?? prox.bearingDegrees,
            speedMps: speed,
            timestamp: Date.now(),
            source,
            isDriftFallbackActive: prox.isDriftFallbackActive,
            effectiveGeofenceRadius: prox.effectiveGeofenceRadius,
            distanceToActiveWaypoint: prox.distanceMeters,
            bearingToActiveWaypoint: prox.bearingDegrees,
            isWithinGeofence: prox.isWithinGeofence,
            permissionState: permissionState ?? prev.gps.permissionState,
            statusMessage,
          },
          activityLog:
            prox.isWithinGeofence && !previouslyInside
              ? appendLog(prev.activityLog, {
                  actor: 'GPS ENGINE',
                  message: `Entered ${prox.effectiveGeofenceRadius}m geofence at ${activeWp.name}`,
                  type: 'geofence',
                })
              : prev.activityLog,
        }));
      },

      setGpsPermissionState: (permissionState, statusMessage) =>
        set((state) => ({
          gps: {
            ...state.gps,
            permissionState,
            statusMessage: statusMessage ?? state.gps.statusMessage,
          },
        })),

      stepTowardActiveWaypoint: (meters = 14) => {
        const state = get();
        const activeWp = state.getActiveWaypoint();
        if (!activeWp) return;

        const nextPos = movePointToward(
          state.gps.position,
          activeWp.coordinates,
          meters
        );
        const accuracy = state.simulateDriftEnabled ? 19 : 5.5;

        state.ingestGpsFix({
          lat: nextPos.lat,
          lng: nextPos.lng,
          accuracy,
          speed: 1.4,
          source: 'simulated',
        });
      },

      teleportToActiveWaypoint: () => {
        const state = get();
        const activeWp = state.getActiveWaypoint();
        if (!activeWp) return;

        // Place player ~4 meters from center (cleanly inside 15m geofence)
        const target = offsetGeoPoint(activeWp.coordinates, -3.5, 2.5);
        gpsStabilizer.reset();
        state.ingestGpsFix({
          lat: target.lat,
          lng: target.lng,
          accuracy: state.simulateDriftEnabled ? 18 : 4.5,
          speed: 0,
          source: 'simulated',
        });
      },

      setSimulatedPosition: (point) => {
        const state = get();
        gpsStabilizer.reset();
        state.ingestGpsFix({
          lat: point.lat,
          lng: point.lng,
          accuracy: state.simulateDriftEnabled ? 19 : 5.5,
          speed: 1.2,
          source: 'simulated',
        });
      },

      toggleSimulateDrift: () => {
        const state = get();
        const nextDrift = !state.simulateDriftEnabled;
        const activeWp = state.getActiveWaypoint();
        if (!activeWp) {
          set({ simulateDriftEnabled: nextDrift });
          return;
        }

        // Apply slight urban-canyon jitter (~13m offset) when enabling drift simulation
        const basePos = state.gps.position;
        const jitteredPos = nextDrift ? offsetGeoPoint(basePos, 9, -9) : basePos;
        const accuracy = nextDrift ? 19.5 : 5.5;

        set({ simulateDriftEnabled: nextDrift });
        state.ingestGpsFix({
          lat: jitteredPos.lat,
          lng: jitteredPos.lng,
          accuracy,
          source: state.gps.source,
        });
      },

      relocateTrailToCurrentPosition: () => {
        const state = get();
        const newOrigin = state.gps.position;
        set({ customOrigin: newOrigin });
        const activeWp = get().getActiveWaypoint();
        if (activeWp) {
          const prox = evaluateWaypointProximity(
            newOrigin,
            activeWp,
            state.gps.rawAccuracyMeters,
            state.gps.driftDeltaMeters
          );
          set((prev) => ({
            gps: {
              ...prev.gps,
              distanceToActiveWaypoint: prox.distanceMeters,
              bearingToActiveWaypoint: prox.bearingDegrees,
              effectiveGeofenceRadius: prox.effectiveGeofenceRadius,
              isWithinGeofence: prox.isWithinGeofence,
              isDriftFallbackActive: prox.isDriftFallbackActive,
            },
            activityLog: appendLog(prev.activityLog, {
              actor: prev.session?.squadName ?? 'NAVIGATOR',
              message: 'Anchored all 4 mystery waypoints around current GPS position',
              type: 'geofence',
            }),
          }));
        }
        broadcastCurrentState(get);
      },

      resetTrailLocation: () => {
        set({ customOrigin: null });
        const activeWp = get().getActiveWaypoint();
        if (activeWp) {
          const startPos = offsetGeoPoint(activeWp.coordinates, -36, -24);
          gpsStabilizer.reset();
          get().ingestGpsFix({
            lat: startPos.lat,
            lng: startPos.lng,
            accuracy: 6,
            source: 'simulated',
          });
        }
        broadcastCurrentState(get);
      },

      triggerManualDriftCheckIn: (waypointId) => {
        playGeofenceLock();
        set((state) => {
          if (state.manualCheckInUnlockedIds.includes(waypointId)) return state;
          return {
            manualCheckInUnlockedIds: [...state.manualCheckInUnlockedIds, waypointId],
            waypointEnteredAt: state.waypointEnteredAt[waypointId]
              ? state.waypointEnteredAt
              : { ...state.waypointEnteredAt, [waypointId]: Date.now() },
            activityLog: appendLog(state.activityLog, {
              actor: state.session?.squadName ?? 'SQUAD',
              message: `12m GPS Drift visual check-in verified for node ${waypointId.toUpperCase()}`,
              type: 'geofence',
            }),
          };
        });
      },

      submitDeadDropCode: (waypointId, enteredCode) => {
        const state = get();
        const { session } = state;
        if (!session) {
          return { ok: false, message: 'No active mission session.' };
        }

        const waypoints = state.getActiveWaypoints();
        const clues = state.getActiveClues();
        const wpIndex = waypoints.findIndex((w) => w.id === waypointId);
        const waypoint = waypoints[wpIndex];
        if (!waypoint) {
          return { ok: false, message: 'Unknown waypoint node.' };
        }

        const clue = clues.find((c) => c.id === waypoint.clueId);
        if (!clue) {
          return { ok: false, message: 'Clue record missing for waypoint.' };
        }

        const sanitized = enteredCode.replace(/\D/g, '').slice(0, 4);
        if (sanitized.length !== 4) {
          playCipherError();
          return { ok: false, message: 'Enter all 4 cryptogram digits to verify.' };
        }

        if (sanitized !== waypoint.deadDropCode) {
          playCipherError();
          // Count matching positional digits for Signal Specialist or Novice assist
          let matches = 0;
          for (let i = 0; i < 4; i++) {
            if (sanitized[i] === waypoint.deadDropCode[i]) matches++;
          }
          const assist =
            session.difficulty === 'Novice' || session.selectedRole === 'Signal Specialist'
              ? ` Signal echo: ${matches}/4 digits aligned in position.`
              : ' Re-inspect the physical monument description.';
          return {
            ok: false,
            message: `Cipher mismatch (${sanitized}).${assist}`,
          };
        }

        const alreadyUnlocked = session.unlockedClues.includes(clue.id);
        playCipherSuccess();

        const enteredAt = state.waypointEnteredAt[waypointId] ?? Date.now();
        const elapsedSec = Math.max(0, Math.floor((Date.now() - enteredAt) / 1000));
        const manualSteps = state.waypointManualStepDowns[waypointId] ?? 0;
        const tierStatus = computeEffectiveSolveTier(
          session.difficulty,
          elapsedSec,
          manualSteps
        );

        const isMysteryStory =
          MODE_CAPABILITIES[session.narrativeMode]?.category === 'mystery';
        const isRiddleStop =
          !clue.cipherFragment || clue.cipherFragment.isFinalPart;
        const needsRiddle =
          !alreadyUnlocked &&
          isMysteryStory &&
          isRiddleStop &&
          tierStatus.effectiveTier !== 'Novice';

        if (needsRiddle) {
          set((prev) => ({
            waypointEnteredAt: prev.waypointEnteredAt[waypointId]
              ? prev.waypointEnteredAt
              : { ...prev.waypointEnteredAt, [waypointId]: enteredAt },
            codeVerifiedWaypointIds: prev.codeVerifiedWaypointIds.includes(waypointId)
              ? prev.codeVerifiedWaypointIds
              : [...prev.codeVerifiedWaypointIds, waypointId],
            activityLog: appendLog(prev.activityLog, {
              actor: session.squadName,
              message: `Verified 4-digit code [${waypoint.deadDropCode}] — riddle unlocked (${tierStatus.effectiveTier} tier)`,
              type: 'clue',
            }),
          }));
          return {
            ok: true,
            requiresRiddle: true,
            solvedTier: tierStatus.effectiveTier,
            message: `Code [${sanitized}] accepted! Solve the riddle below to unlock this clue.`,
          };
        }

        const nextUnlocked = alreadyUnlocked
          ? session.unlockedClues
          : [...session.unlockedClues, clue.id];

        // Advance active waypoint index to the next locked node
        let nextIndex = session.currentWaypointIndex;
        const firstLockedIdx = waypoints.findIndex(
          (w) => !nextUnlocked.includes(w.clueId)
        );
        if (firstLockedIdx !== -1) {
          nextIndex = firstLockedIdx;
        } else {
          nextIndex = waypoints.length - 1;
        }

        // On Novice/Investigator Mystery Tours, auto-eliminate the cleared suspect right as the clue unlocks
        const autoEliminatedIds =
          !alreadyUnlocked &&
          isMysteryStory &&
          tierStatus.effectiveTier !== 'Master Sleuth'
            ? Array.from(
                new Set([
                  ...session.eliminatedSuspectIds,
                  ...clue.targetEliminationRule.suspectIdsToEliminate,
                ])
              )
            : session.eliminatedSuspectIds;

        const nextSession: GameSession = {
          ...session,
          unlockedClues: nextUnlocked,
          eliminatedSuspectIds: autoEliminatedIds,
          currentWaypointIndex: nextIndex,
        };

        // Recompute distance to the newly active waypoint
        const nextActiveWp = waypoints[nextIndex];
        const prox = evaluateWaypointProximity(
          state.gps.position,
          nextActiveWp,
          state.gps.rawAccuracyMeters,
          state.gps.driftDeltaMeters
        );

        set((prev) => ({
          session: nextSession,
          newlyUnlockedClueId: isMysteryStory ? null : clue.id,
          pendingEliminationStage:
            !alreadyUnlocked && isMysteryStory
              ? {
                  clueId: clue.id,
                  waypointId: waypoint.id,
                  waypointIndex: wpIndex,
                  solvedTier: tierStatus.effectiveTier,
                  eliminatedSuspectId:
                    clue.targetEliminationRule.suspectIdsToEliminate[0],
                }
              : prev.pendingEliminationStage,
          clueSolveTiers: alreadyUnlocked
            ? prev.clueSolveTiers
            : { ...prev.clueSolveTiers, [clue.id]: tierStatus.effectiveTier },
          codeVerifiedWaypointIds: prev.codeVerifiedWaypointIds.includes(waypointId)
            ? prev.codeVerifiedWaypointIds
            : [...prev.codeVerifiedWaypointIds, waypointId],
          gps: {
            ...prev.gps,
            distanceToActiveWaypoint: prox.distanceMeters,
            bearingToActiveWaypoint: prox.bearingDegrees,
            effectiveGeofenceRadius: prox.effectiveGeofenceRadius,
            isWithinGeofence: prox.isWithinGeofence,
            isDriftFallbackActive: prox.isDriftFallbackActive,
          },
          activityLog: appendLog(prev.activityLog, {
            actor: session.squadName,
            message: `Decrypted [${waypoint.deadDropCode}] → Unlocked "${clue.title}" (${tierStatus.effectiveTier})`,
            type: 'clue',
          }),
        }));

        broadcastCurrentState(get);

        return {
          ok: true,
          alreadyUnlocked,
          clue,
          solvedTier: tierStatus.effectiveTier,
          message: `DEAD DROP DECRYPTED: ${clue.title}`,
        };
      },

      submitRiddleAnswer: (waypointId, answerText) => {
        const state = get();
        const { session } = state;
        if (!session) {
          return { ok: false, message: 'No active mission session.' };
        }

        const waypoints = state.getActiveWaypoints();
        const clues = state.getActiveClues();
        const wpIndex = waypoints.findIndex((w) => w.id === waypointId);
        const waypoint = waypoints[wpIndex];
        if (!waypoint) {
          return { ok: false, message: 'Unknown waypoint node.' };
        }
        const clue = clues.find((c) => c.id === waypoint.clueId);
        if (!clue) {
          return { ok: false, message: 'Clue record missing for waypoint.' };
        }

        const enteredAt = state.waypointEnteredAt[waypointId] ?? Date.now();
        const elapsedSec = Math.max(0, Math.floor((Date.now() - enteredAt) / 1000));
        const manualSteps = state.waypointManualStepDowns[waypointId] ?? 0;
        const tierStatus = computeEffectiveSolveTier(
          session.difficulty,
          elapsedSec,
          manualSteps
        );

        const riddle = getRiddleForClue(wpIndex, session.narrativeMode);
        if (
          tierStatus.effectiveTier !== 'Novice' &&
          !isRiddleAnswerCorrect(riddle, answerText)
        ) {
          playCipherError();
          return {
            ok: false,
            message: 'Not quite right — re-read the riddle or tap Hint!',
          };
        }

        const alreadyUnlocked = session.unlockedClues.includes(clue.id);
        playCipherSuccess();

        const nextUnlocked = alreadyUnlocked
          ? session.unlockedClues
          : [...session.unlockedClues, clue.id];

        let nextIndex = session.currentWaypointIndex;
        const firstLockedIdx = waypoints.findIndex(
          (w) => !nextUnlocked.includes(w.clueId)
        );
        if (firstLockedIdx !== -1) {
          nextIndex = firstLockedIdx;
        } else {
          nextIndex = waypoints.length - 1;
        }

        const isMysteryStoryRiddle =
          MODE_CAPABILITIES[session.narrativeMode]?.category === 'mystery';

        const autoEliminatedRiddleIds =
          !alreadyUnlocked &&
          isMysteryStoryRiddle &&
          tierStatus.effectiveTier !== 'Master Sleuth'
            ? Array.from(
                new Set([
                  ...session.eliminatedSuspectIds,
                  ...clue.targetEliminationRule.suspectIdsToEliminate,
                ])
              )
            : session.eliminatedSuspectIds;

        const nextSession: GameSession = {
          ...session,
          unlockedClues: nextUnlocked,
          eliminatedSuspectIds: autoEliminatedRiddleIds,
          currentWaypointIndex: nextIndex,
        };

        const nextActiveWp = waypoints[nextIndex];
        const prox = evaluateWaypointProximity(
          state.gps.position,
          nextActiveWp,
          state.gps.rawAccuracyMeters,
          state.gps.driftDeltaMeters
        );

        set((prev) => ({
          session: nextSession,
          newlyUnlockedClueId: isMysteryStoryRiddle ? null : clue.id,
          pendingEliminationStage:
            !alreadyUnlocked && isMysteryStoryRiddle
              ? {
                  clueId: clue.id,
                  waypointId: waypoint.id,
                  waypointIndex: wpIndex,
                  solvedTier: tierStatus.effectiveTier,
                  eliminatedSuspectId:
                    clue.targetEliminationRule.suspectIdsToEliminate[0],
                }
              : prev.pendingEliminationStage,
          clueSolveTiers: alreadyUnlocked
            ? prev.clueSolveTiers
            : { ...prev.clueSolveTiers, [clue.id]: tierStatus.effectiveTier },
          gps: {
            ...prev.gps,
            distanceToActiveWaypoint: prox.distanceMeters,
            bearingToActiveWaypoint: prox.bearingDegrees,
            effectiveGeofenceRadius: prox.effectiveGeofenceRadius,
            isWithinGeofence: prox.isWithinGeofence,
            isDriftFallbackActive: prox.isDriftFallbackActive,
          },
          activityLog: appendLog(prev.activityLog, {
            actor: session.squadName,
            message: `Solved riddle (${tierStatus.effectiveTier} · +${tierStatus.scorePoints} pts) → Unlocked "${clue.title}"`,
            type: 'clue',
          }),
        }));

        broadcastCurrentState(get);

        return {
          ok: true,
          alreadyUnlocked,
          clue,
          solvedTier: tierStatus.effectiveTier,
          message:
            tierStatus.effectiveTier === 'Master Sleuth'
              ? `RIDDLE SOLVED (MASTER SLEUTH · +${tierStatus.scorePoints} pts)! Use the indirect clue to deduce who to eliminate.`
              : `RIDDLE SOLVED (${tierStatus.effectiveTier.toUpperCase()} · +${tierStatus.scorePoints} pts)! Suspect alibi revealed.`,
        };
      },

      bypassRiddleOnNoviceCascade: (waypointId) => {
        return get().submitRiddleAnswer(waypointId, '');
      },

      stepDownWaypointTier: (waypointId) => {
        set((state) => {
          const current = state.waypointManualStepDowns[waypointId] ?? 0;
          const next = Math.min(2, current + 1);
          return {
            waypointManualStepDowns: {
              ...state.waypointManualStepDowns,
              [waypointId]: next,
            },
            activityLog: appendLog(state.activityLog, {
              actor: state.session?.squadName ?? 'SQUAD',
              message: `Stepped down puzzle difficulty tier on stop ${waypointId.toUpperCase()}`,
              type: 'info',
            }),
          };
        });
      },

      selectWaypointIndex: (index) => {
        const state = get();
        if (!state.session) return;
        const waypoints = state.getActiveWaypoints();
        const clamped = Math.max(0, Math.min(index, waypoints.length - 1));
        const targetWp = waypoints[clamped];
        const prox = evaluateWaypointProximity(
          state.gps.position,
          targetWp,
          state.gps.rawAccuracyMeters,
          state.gps.driftDeltaMeters
        );

        set((prev) => ({
          session: prev.session
            ? { ...prev.session, currentWaypointIndex: clamped }
            : null,
          gps: {
            ...prev.gps,
            distanceToActiveWaypoint: prox.distanceMeters,
            bearingToActiveWaypoint: prox.bearingDegrees,
            effectiveGeofenceRadius: prox.effectiveGeofenceRadius,
            isWithinGeofence: prox.isWithinGeofence,
            isDriftFallbackActive: prox.isDriftFallbackActive,
          },
        }));
        broadcastCurrentState(get);
      },

      toggleSuspectElimination: (suspectId) => {
        const state = get();
        if (!state.session) return;
        const trail = getTrailForMode(state.session.narrativeMode);
        const suspect = trail.suspects.find((s) => s.id === suspectId);
        if (!suspect) return;

        const exists = state.session.eliminatedSuspectIds.includes(suspectId);
        const nextEliminated = exists
          ? state.session.eliminatedSuspectIds.filter((id) => id !== suspectId)
          : [...state.session.eliminatedSuspectIds, suspectId];

        set((prev) => ({
          session: prev.session
            ? { ...prev.session, eliminatedSuspectIds: nextEliminated }
            : null,
          activityLog: appendLog(prev.activityLog, {
            actor: state.session!.squadName,
            message: exists
              ? `Restored suspect "${suspect.alias}" to Active`
              : `Cleared suspect "${suspect.alias}" on Elimination Board`,
            type: 'elimination',
          }),
        }));

        broadcastCurrentState(get);
      },

      applyClueEliminationRule: (clueId) => {
        const state = get();
        if (!state.session) return;
        const clues = state.getActiveClues();
        const clue = clues.find((c) => c.id === clueId);
        if (!clue) return;

        const merged = Array.from(
          new Set([
            ...state.session.eliminatedSuspectIds,
            ...clue.targetEliminationRule.suspectIdsToEliminate,
          ])
        );

        playCipherSuccess();
        set((prev) => ({
          session: prev.session
            ? { ...prev.session, eliminatedSuspectIds: merged }
            : null,
          activityLog: appendLog(prev.activityLog, {
            actor: state.session!.squadName,
            message: `Applied "${clue.title}" rule — cleared ${clue.targetEliminationRule.suspectIdsToEliminate.length} suspect(s)`,
            type: 'elimination',
          }),
        }));

        broadcastCurrentState(get);
      },

      setSuspectNote: (suspectId, note) => {
        set((prev) => ({
          suspectNotes: { ...prev.suspectNotes, [suspectId]: note },
        }));
        broadcastCurrentState(get);
      },

      submitAccusation: (suspectId) => {
        const state = get();
        if (!state.session) return null;
        const trail = getTrailForMode(state.session.narrativeMode);
        const target = trail.suspects.find((s) => s.id === suspectId);
        if (!target) return null;

        const now = Date.now();
        const elapsedMinutes = Math.max(1, (now - state.session.startTime) / 60000);
        const diffMultiplier =
          state.session.difficulty === 'Master Sleuth'
            ? 1.5
            : state.session.difficulty === 'Investigator'
            ? 1.2
            : 1.0;

        // Score each unlocked clue by the actual tier it was solved at (Master=300, Investigator=225, Novice=150)
        const clueBonus = state.session.unlockedClues.reduce((sum, clueId) => {
          const solvedTier =
            state.clueSolveTiers[clueId] ?? state.session!.difficulty;
          return sum + (TIER_SCORE_POINTS[solvedTier] ?? 225);
        }, 0);
        const speedBonus = Math.max(100, Math.round(600 - elapsedMinutes * 15));
        const rawScore = target.isGuilty
          ? Math.round((1000 + clueBonus + speedBonus) * diffMultiplier)
          : Math.round(clueBonus * 0.5);

        const result: AccusationResult = {
          accusedSuspectId: suspectId,
          isCorrect: target.isGuilty,
          submittedAt: now,
          score: rawScore,
        };

        if (target.isGuilty) {
          playCipherSuccess();
        } else {
          playCipherError();
        }

        set((prev) => ({
          session: prev.session ? { ...prev.session, endTime: now } : null,
          accusation: result,
          activityLog: appendLog(prev.activityLog, {
            actor: state.session!.squadName,
            message: target.isGuilty
              ? `CASE CLOSED! Correctly unmasked ${target.alias} (${rawScore} pts)`
              : `False accusation filed against ${target.alias}`,
            type: 'sync',
          }),
        }));

        broadcastCurrentState(get);
        return result;
      },

      clearAccusationForRetry: () => {
        set((prev) => ({
          accusation: null,
          session: prev.session ? { ...prev.session, endTime: undefined } : null,
        }));
        broadcastCurrentState(get);
      },

      sendSquadPing: (text) => {
        const state = get();
        if (!state.session) return;
        const timestamp = Date.now();
        set((prev) => ({
          activityLog: appendLog(prev.activityLog, {
            actor: `${state.session!.squadName} (${state.session!.selectedRole})`,
            message: text,
            type: 'sync',
          }),
        }));
        if (syncTransport) {
          syncTransport.send({
            type: 'TACTICAL_PING',
            senderId: PEER_ID,
            sessionId: state.session.sessionId,
            actor: `${state.session.squadName} (${state.session.selectedRole})`,
            text,
            timestamp,
          });
        }
      },

      connectSync: () => {
        const state = get();
        if (!state.session) return;

        if (!syncTransport) {
          syncTransport = new SquadSyncTransport(PEER_ID, (msg: SquadSyncMessage) => {
            const current = get();
            if (!current.session || msg.sessionId !== current.session.sessionId) return;

            if (msg.type === 'STATE_REQUEST') {
              broadcastCurrentState(get);
            } else if (msg.type === 'STATE_SYNC') {
              current.applyRemoteSyncPayload(msg.payload, msg.senderId);
            } else if (msg.type === 'PEER_HEARTBEAT') {
              set((prev) => {
                const now = Date.now();
                const pruned: Record<string, SquadPeer> = {};
                for (const [id, peer] of Object.entries(prev.peers)) {
                  if (now - peer.lastSeen < 14000) {
                    pruned[id] = peer;
                  }
                }
                pruned[msg.peer.peerId] = msg.peer;
                return { peers: pruned };
              });
            } else if (msg.type === 'TACTICAL_PING') {
              playGeofenceLock();
              set((prev) => ({
                lastSyncedAt: Date.now(),
                activityLog: appendLog(prev.activityLog, {
                  actor: msg.actor,
                  message: `SQUAD PING: ${msg.text}`,
                  type: 'sync',
                }),
              }));
            }
          });
        }

        syncTransport.connect(state.session.sessionId, () => {
          const latest = get();
          return {
            callsign: latest.session?.squadName ?? 'Squad Unit',
            role: latest.session?.selectedRole ?? 'Navigator',
            activeTab: latest.activeTab,
          };
        });
      },

      applyRemoteSyncPayload: (payload, _fromPeer) => {
        const state = get();
        if (!state.session) return;

        const mergedClues = Array.from(
          new Set([...state.session.unlockedClues, ...payload.session.unlockedClues])
        );
        const mergedSession: GameSession = {
          ...state.session,
          narrativeMode: payload.session.narrativeMode,
          difficulty: payload.session.difficulty,
          currentWaypointIndex: Math.max(
            state.session.currentWaypointIndex,
            payload.session.currentWaypointIndex
          ),
          unlockedClues: mergedClues,
          eliminatedSuspectIds: payload.session.eliminatedSuspectIds,
          endTime: payload.session.endTime ?? state.session.endTime,
        };

        const mergedNotes = {
          ...state.suspectNotes,
          ...payload.suspectNotes,
        };

        const mergedTrail = getTrailForMode(mergedSession.narrativeMode);
        const dynamicRoute = buildDynamicManchesterJourney({
          trail: mergedTrail,
          durationMinutes: mergedSession.durationMinutes ?? 60,
          walkingRadiusMeters: mergedSession.walkingRadiusMeters ?? 500,
          difficulty: mergedSession.difficulty,
          zone: mergedSession.manchesterZone,
        });
        const activeWaypoints = payload.customOrigin
          ? relocateWaypointsToOrigin(
              dynamicRoute.waypoints,
              dynamicRoute.waypoints[0].coordinates,
              payload.customOrigin,
              250
            )
          : dynamicRoute.waypoints;
        const activeWp =
          activeWaypoints[
            Math.min(mergedSession.currentWaypointIndex, activeWaypoints.length - 1)
          ];
        const prox = evaluateWaypointProximity(
          state.gps.position,
          activeWp,
          state.gps.rawAccuracyMeters,
          state.gps.driftDeltaMeters
        );

        set((prev) => ({
          session: mergedSession,
          customOrigin: payload.customOrigin,
          accusation: payload.accusation ?? prev.accusation,
          suspectNotes: mergedNotes,
          lastSyncedAt: Date.now(),
          gps: {
            ...prev.gps,
            distanceToActiveWaypoint: prox.distanceMeters,
            bearingToActiveWaypoint: prox.bearingDegrees,
            effectiveGeofenceRadius: prox.effectiveGeofenceRadius,
            isWithinGeofence: prox.isWithinGeofence,
            isDriftFallbackActive: prox.isDriftFallbackActive,
          },
          activityLog: appendLog(prev.activityLog, {
            actor: 'SQUAD SYNC',
            message: `Synced board (${mergedClues.length} clues, ${mergedSession.eliminatedSuspectIds.length} cleared)`,
            type: 'sync',
          }),
        }));
      },
    }),
    {
      name: 'digital-mystery-trail-v1',
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({
        isAuthenticated: state.isAuthenticated,
        isInGame: state.isInGame,
        hasPickedGameType: state.hasPickedGameType,
        introStage: state.introStage,
        appTheme: state.appTheme,
        session: state.session,
        customOrigin: state.customOrigin,
        accusation: state.accusation,
        suspectNotes: state.suspectNotes,
        soundEnabled: state.soundEnabled,
        daylightBoost: state.daylightBoost,
        hasSeenMapTour: state.hasSeenMapTour,
        verificationMode: state.verificationMode,
        manualCheckInUnlockedIds: state.manualCheckInUnlockedIds,
        showTourLandmarks: state.showTourLandmarks,
        visitedLandmarkIds: state.visitedLandmarkIds,
        directorModeEnabled: state.directorModeEnabled,
        directorClips: state.directorClips,
        waypointEnteredAt: state.waypointEnteredAt,
        waypointManualStepDowns: state.waypointManualStepDowns,
        codeVerifiedWaypointIds: state.codeVerifiedWaypointIds,
        clueSolveTiers: state.clueSolveTiers,
      }),
    }
  )
);

export const GEODATA_DEFAULTS = {
  DEFAULT_GEOFENCE_RADIUS_METERS,
};
