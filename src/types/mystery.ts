// ============================================================================
// Core Data Schemas (Digital Mystery Trail MVP)
// ============================================================================

// Squad Calibration & Session State
export type Role = 'Archivist' | 'Navigator' | 'Signal Specialist';
export type Difficulty = 'Novice' | 'Investigator' | 'Master Sleuth';
export type ClueSolveTier = Difficulty;
export type TrailDuration = 30 | 60 | 90 | 120;
// Indicative total walk target in meters (0 = Any / no specified distance, ±20% tolerance)
export type WalkingRadiusMeters = 0 | 1000 | 2000 | 4000 | 6000;
export type AppTheme = 'Tactical Cyan' | 'Amber Noir' | 'Emerald Recon' | 'Crimson Pulse';
export type NarrativeMode =
  | 'Murder Mystery'
  | 'Paranormal & Ghost Hunt'
  | 'Espionage & Cold War Thriller'
  | 'Treasure Hunt & Cryptic Heist'
  | 'Sci-Fi Survival & Outbreak'
  | 'Culinary & Pub Crawl Quest'
  | 'The Relic Hunt'
  | 'The Chrono-Anomaly'
  | 'The Reverse Heist'
  | 'AR Cryptozoology'
  | 'Risk'
  | 'Asset Extraction';

export type ModeCategory = 'mystery' | 'adventure' | 'multi-team';
export type ModeStatus = 'playable' | 'cloud-placeholder';

export interface ModeCapabilityMeta {
  category: ModeCategory;
  teamLabel: string; // e.g. '1 Team', '2 Teams', '2+ Teams'
  status: ModeStatus;
  placeholderNote?: string;
}

export const MAX_TRAIL_CLUES = 40;

export interface GameSession {
  sessionId: string;
  squadName: string;
  selectedRole: Role;
  difficulty: Difficulty;
  narrativeMode: NarrativeMode;
  durationMinutes?: TrailDuration;
  walkingRadiusMeters?: WalkingRadiusMeters;
  targetClueCount?: number; // Optional explicit clue & location count (3..40)
  directorModeEnabled?: boolean;
  manchesterZone?: string;
  theme?: AppTheme;
  currentWaypointIndex: number;
  unlockedClues: string[]; // Clue IDs
  eliminatedSuspectIds: string[];
  startTime: number;
  endTime?: number;
}

// Spatial Node & Geofence Definition
export interface WaypointNode {
  id: string;
  name: string;
  coordinates: { lat: number; lng: number };
  geofenceRadiusMeters: number; // Default: 15m
  targetDescription: string;
  clueId: string;
  deadDropCode: string; // 4-digit verification code (e.g. "1918")
}

// Non-clue scenic stop along the user's journey for an immersive tour experience
export interface TourLandmark {
  id: string;
  name: string;
  address: string;
  zone: string;
  coordinates: { lat: number; lng: number };
  highlight: string;
  distanceFromRouteMeters: number;
  nearestWaypointIndex: number;
}

// Clue & Deductive Logic Item
export interface ClueCipherFragment {
  suspectId: string;
  suspectAlias: string;
  partNumber: number; // 1..totalParts (up to 4)
  totalParts: number; // 1..4 numbers to unlock this suspect's cipher
  digitValue: string; // Unlocked cipher digit(s) for this stop
  isFinalPart: boolean;
}

export interface ClueItem {
  id: string;
  waypointId: string;
  title: string;
  evidenceType: 'Physical' | 'Document' | 'Audio' | 'Cipher';
  narrativeExcerpt: string;
  cipherFragment?: ClueCipherFragment;
  targetEliminationRule: {
    attributeToClear: string;
    suspectIdsToEliminate: string[];
  };
}

// Suspect Dossier
export interface Suspect {
  id: string;
  alias: string;
  title: string;
  backstory: string;
  isGuilty: boolean;
  status: 'Active' | 'Eliminated';
}

// ============================================================================
// Extended Runtime Telemetry, Tactical Intel & Multi-Device Sync Schemas
// ============================================================================

export interface WaypointFieldIntel {
  waypointId: string;
  sectorCode: string;
  plaqueTranscription: string;
  observationPrompt: string;
  signalHint: string;
  compassBearingTarget: number; // Degrees (0-359) for AR reticle alignment
  audioMorseText?: string; // Synthesized audio playback for Audio clues
}

export interface SuspectMetadata {
  suspectId: string;
  realName: string;
  clearanceLevel: string;
  knownTraits: string[];
  alibiSummary: string;
  avatarCode: string;
  portraitImage?: string;
}

export interface TrailDefinition {
  mode: NarrativeMode;
  caseCode: string;
  title: string;
  subtitle: string;
  districtName: string;
  coverImage?: string;
  accentHex?: string;
  briefing: string;
  resolutionSummary: string;
  defaultOrigin: { lat: number; lng: number };
  waypoints: WaypointNode[];
  fieldIntel: Record<string, WaypointFieldIntel>;
  clues: ClueItem[];
  suspects: Suspect[];
  suspectMeta: Record<string, SuspectMetadata>;
}

export interface GeoPoint {
  lat: number;
  lng: number;
}

export type GpsSourceMode = 'live' | 'simulated';

export interface GpsTelemetry {
  position: GeoPoint;
  rawAccuracyMeters: number;
  driftDeltaMeters: number;
  headingDegrees: number | null;
  speedMps: number | null;
  timestamp: number;
  source: GpsSourceMode;
  isDriftFallbackActive: boolean;
  effectiveGeofenceRadius: number;
  distanceToActiveWaypoint: number;
  bearingToActiveWaypoint: number;
  isWithinGeofence: boolean;
  permissionState: 'prompt' | 'granted' | 'denied' | 'unavailable';
  statusMessage: string;
}

export interface SquadPeer {
  peerId: string;
  callsign: string;
  role: Role;
  lastSeen: number;
  activeTab: AppTab;
}

export type AppTab = 'map' | 'verify' | 'evidence' | 'suspects';
export type VerificationEngineMode = 'ar' | 'rotor';

export interface AccusationResult {
  accusedSuspectId: string;
  isCorrect: boolean;
  submittedAt: number;
  score: number;
}

export interface SyncEventLog {
  id: string;
  timestamp: number;
  actor: string;
  message: string;
  type: 'info' | 'clue' | 'elimination' | 'geofence' | 'sync';
}

// ============================================================================
// Director Mode & Cinematic Journey Montage Schemas
// ============================================================================

export type DirectorMediaType = 'photo' | 'video';
export type DirectorCueKind = 'opening' | 'landmark' | 'clue' | 'finale' | 'freestyle';

export interface DirectorCue {
  id: string;
  kind: DirectorCueKind;
  waypointId?: string;
  waypointIndex?: number;
  locationName: string;
  recommendedMedia: DirectorMediaType;
  headline: string;
  instruction: string;
  framingTip: string;
}

export interface DirectorClipMeta {
  id: string;
  sessionId: string;
  cueId?: string;
  waypointId?: string;
  locationName: string;
  mediaType: DirectorMediaType;
  caption: string;
  capturedAt: number;
  durationSec?: number;
}
