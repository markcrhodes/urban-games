import type {
  ClueItem,
  Difficulty,
  NarrativeMode,
  Suspect,
  TourLandmark,
  TrailDefinition,
  TrailDuration,
  WalkingRadiusMeters,
  WaypointFieldIntel,
  WaypointNode,
} from '../types/mystery';
import { MAX_TRAIL_CLUES } from '../types/mystery';
import { calculateBearingDegrees, haversineDistanceMeters } from '../utils/geo';
import {
  MANCHESTER_LOCATIONS,
  type ManchesterLocation,
} from './manchesterLocations';

export const MANCHESTER_ALL_ZONES = 'All Manchester (100 Locations)';
export const MULTI_ZONE_DELIMITER = ' || ';
export const MAX_CIPHER_PARTS_PER_SUSPECT = 4;

/** Parses a serialized zone string into an array of individual zone names (empty = All Manchester). */
export function parseSelectedZones(zone?: string): string[] {
  if (!zone || !zone.trim() || zone === MANCHESTER_ALL_ZONES) return [];
  return zone
    .split(MULTI_ZONE_DELIMITER)
    .map((z) => z.trim())
    .filter((z) => z.length > 0 && z !== MANCHESTER_ALL_ZONES);
}

/** Serializes an array of selected zone names back into a single string (empty = All Manchester). */
export function serializeSelectedZones(zones: string[]): string {
  const unique = Array.from(
    new Set(zones.map((z) => z.trim()).filter((z) => z && z !== MANCHESTER_ALL_ZONES))
  );
  return unique.length === 0 ? MANCHESTER_ALL_ZONES : unique.join(MULTI_ZONE_DELIMITER);
}

/** Returns a readable label for single, multi-area, or All Manchester selections. */
export function formatSelectedZonesLabel(zone?: string): string {
  const zones = parseSelectedZones(zone);
  if (zones.length === 0) return MANCHESTER_ALL_ZONES;
  if (zones.length === 1) return zones[0];
  const shortNames = zones.map((z) => z.split('&')[0].trim());
  if (shortNames.length <= 2) {
    return `${shortNames.join(' + ')} (${zones.length} Areas)`;
  }
  return `${shortNames.slice(0, 2).join(' + ')} +${zones.length - 2} More (${zones.length} Areas)`;
}

export const DEFAULT_ZONE_BY_MODE: Record<NarrativeMode, string> = {
  'Murder Mystery': "Civic Quarter & St Peter's Square",
  'Paranormal & Ghost Hunt': 'Northern Quarter & Medieval Quarter',
  'Espionage & Cold War Thriller': "St Ann's Square, King Street & Deansgate",
  'Treasure Hunt & Cryptic Heist': 'Castlefield & Southern Gateway',
  'Sci-Fi Survival & Outbreak': 'Piccadilly & The Gay Village',
  'Culinary & Pub Crawl Quest': 'Ancoats & New Islington',
  'The Relic Hunt': 'Castlefield & Southern Gateway',
  'The Chrono-Anomaly': "Civic Quarter & St Peter's Square",
  'The Reverse Heist': "St Ann's Square, King Street & Deansgate",
  'AR Cryptozoology': 'Northern Quarter & Medieval Quarter',
  Risk: MANCHESTER_ALL_ZONES,
  'Asset Extraction': 'Piccadilly & The Gay Village',
};

// Average urban walking pace while observing surroundings (~4.5 km/h)
export const URBAN_WALKING_SPEED_MPM = 75;

// Set clue-solving time within the 5-10 min band based on difficulty
export function getSolveMinutesPerClue(difficulty: Difficulty = 'Investigator'): number {
  switch (difficulty) {
    case 'Novice':
      return 5;
    case 'Investigator':
      return 7;
    case 'Master Sleuth':
      return 9;
  }
}

export interface JourneyCalculationStats {
  clueCount: number;
  totalWalkMeters: number;
  estimatedWalkMinutes: number;
  solveMinutesPerClue: number;
  estimatedTotalMinutes: number;
  innocentSuspectsCleared: number;
  maxCipherPartsPerSuspect: number;
}

export interface ManchesterRouteSelection {
  waypoints: WaypointNode[];
  tourLandmarks: TourLandmark[];
  clues: ClueItem[];
  suspects: Suspect[];
  fieldIntel: Record<string, WaypointFieldIntel>;
  selectedLocations: ManchesterLocation[];
  zoneLabel: string;
  stats: JourneyCalculationStats;
}

/**
 * Curates real non-clue Manchester landmarks situated near the active trail corridor
 * so players can pause and explore points of interest along their journey.
 */
export function selectTourLandmarksAlongRoute(
  waypoints: WaypointNode[],
  clueLocationIds: Set<string>,
  maxLandmarks = 8
): TourLandmark[] {
  if (waypoints.length === 0) return [];

  // Sample points along each leg (waypoints + midpoints) so landmarks between stops are included
  const routeSamples: Array<{ lat: number; lng: number; wpIdx: number }> = [];
  waypoints.forEach((wp, idx) => {
    routeSamples.push({ lat: wp.coordinates.lat, lng: wp.coordinates.lng, wpIdx: idx });
    if (idx < waypoints.length - 1) {
      const next = waypoints[idx + 1];
      routeSamples.push({
        lat: (wp.coordinates.lat + next.coordinates.lat) / 2,
        lng: (wp.coordinates.lng + next.coordinates.lng) / 2,
        wpIdx: idx,
      });
    }
  });

  const scored: Array<{
    loc: ManchesterLocation;
    minDist: number;
    nearestWpIdx: number;
  }> = [];

  for (const loc of MANCHESTER_LOCATIONS) {
    if (clueLocationIds.has(loc.id)) continue;

    let minDist = Infinity;
    let nearestWpIdx = 0;
    for (const sample of routeSamples) {
      const d = haversineDistanceMeters(loc.coordinates, sample);
      if (d < minDist) {
        minDist = d;
        nearestWpIdx = sample.wpIdx;
      }
    }

    // Avoid overlapping right on top of a clue waypoint (< 22m) or far off the trail (> 260m)
    if (minDist >= 22 && minDist <= 260) {
      scored.push({ loc, minDist, nearestWpIdx });
    }
  }

  scored.sort((a, b) => a.minDist - b.minDist);

  // Enforce comfortable spacing between tour landmark markers so the map stays clean
  const picked: TourLandmark[] = [];
  for (const item of scored) {
    const tooCloseToPicked = picked.some(
      (p) => haversineDistanceMeters(p.coordinates, item.loc.coordinates) < 50
    );
    if (tooCloseToPicked) continue;

    picked.push({
      id: `lm-${item.loc.id}`,
      name: item.loc.landmarkName,
      address: item.loc.address,
      zone: item.loc.zone,
      coordinates: { ...item.loc.coordinates },
      highlight: item.loc.physicalClueFeature,
      distanceFromRouteMeters: Math.round(item.minDist),
      nearestWaypointIndex: item.nearestWpIdx,
    });

    if (picked.length >= maxLandmarks) break;
  }

  return picked;
}

function generateDeterministicDeadDropCode(loc: ManchesterLocation, stepIndex: number): string {
  // Prefer a real 4-digit year found in the landmark's physical clue feature when present
  const yearMatch = loc.physicalClueFeature.match(/\b(1[5-9]\d{2}|20[0-2]\d)\b/);
  if (yearMatch) {
    return yearMatch[1];
  }
  const base = (loc.index * 137 + (stepIndex + 1) * 419) % 9000 + 1000;
  return String(base).padStart(4, '0');
}

function sliceCipherDigits(code: string, partIndex: number, totalParts: number): string {
  const digits = code.padStart(4, '0').slice(0, 4);
  if (totalParts <= 1) return digits;
  if (totalParts === 2) return partIndex === 0 ? digits.slice(0, 2) : digits.slice(2, 4);
  if (totalParts === 3) {
    if (partIndex === 0) return digits.slice(0, 1);
    if (partIndex === 1) return digits.slice(1, 2);
    return digits.slice(2, 4);
  }
  // 4 parts: 1 digit unlocked per location
  return digits[Math.min(partIndex, 3)];
}

/**
 * Dynamically calculates the number of clues, route waypoints, and suspect elimination
 * schedule from the user's chosen Duration, Walking Radius, Difficulty (5-10 min/clue),
 * optional explicit targetClueCount (3..40), and the 100-location Manchester repository.
 *
 * With 10 suspects and up to 4 cipher numbers per suspect, supports up to 40 clues & locations.
 */
export function buildDynamicManchesterJourney(params: {
  trail: TrailDefinition;
  durationMinutes?: TrailDuration | number;
  walkingRadiusMeters?: WalkingRadiusMeters | number;
  targetClueCount?: number;
  difficulty?: Difficulty;
  zone?: string;
}): ManchesterRouteSelection {
  const {
    trail,
    durationMinutes = 60,
    walkingRadiusMeters = 2000,
    targetClueCount,
    difficulty = 'Investigator',
    zone,
  } = params;

  const isAnyDistance = !walkingRadiusMeters || walkingRadiusMeters <= 0;
  // Indicative total walk target with ±20% tolerance when a distance is specified
  const maxWalkMeters = isAnyDistance
    ? Infinity
    : Math.round(walkingRadiusMeters * 1.2);
  const searchRadiusMeters = isAnyDistance
    ? Infinity
    : Math.max(Math.round(walkingRadiusMeters * 0.65), 900);

  const solveMinutesPerClue = getSolveMinutesPerClue(difficulty);
  const maxPossibleClues = Math.min(
    MAX_TRAIL_CLUES,
    trail.suspects.length * MAX_CIPHER_PARTS_PER_SUSPECT,
    MANCHESTER_LOCATIONS.length
  );
  const explicitClueTarget =
    typeof targetClueCount === 'number' && Number.isFinite(targetClueCount)
      ? Math.max(3, Math.min(maxPossibleClues, Math.round(targetClueCount)))
      : null;

  const selectedZones = parseSelectedZones(zone);
  const zoneLabel = formatSelectedZonesLabel(zone);

  const zonePool =
    selectedZones.length === 0
      ? MANCHESTER_LOCATIONS
      : MANCHESTER_LOCATIONS.filter((loc) => selectedZones.includes(loc.zone));

  const candidates = zonePool.length >= 3 ? zonePool : MANCHESTER_LOCATIONS;

  const modeSeeds: Record<NarrativeMode, number> = {
    'Murder Mystery': 0,
    'Paranormal & Ghost Hunt': 2,
    'Espionage & Cold War Thriller': 1,
    'Treasure Hunt & Cryptic Heist': 0,
    'Sci-Fi Survival & Outbreak': 1,
    'Culinary & Pub Crawl Quest': 0,
    'The Relic Hunt': 3,
    'The Chrono-Anomaly': 4,
    'The Reverse Heist': 2,
    'AR Cryptozoology': 5,
    Risk: 0,
    'Asset Extraction': 3,
  };

  const startIdx = (modeSeeds[trail.mode] ?? 0) % candidates.length;
  const startLoc = candidates[startIdx];

  // Filter Manchester landmarks within the indicative search radius (or all when Any)
  const poolWithinRadius = isAnyDistance
    ? [...candidates]
    : candidates.filter(
        (loc) =>
          loc.id === startLoc.id ||
          haversineDistanceMeters(startLoc.coordinates, loc.coordinates) <=
            searchRadiusMeters
      );

  // Ensure enough Manchester landmarks to support up to 40 clues & locations
  const minPoolNeeded = Math.max(explicitClueTarget ?? 16, Math.min(maxPossibleClues, 40));
  if (poolWithinRadius.length < minPoolNeeded) {
    const nearest = [...MANCHESTER_LOCATIONS]
      .filter((loc) => loc.id !== startLoc.id)
      .sort(
        (a, b) =>
          haversineDistanceMeters(startLoc.coordinates, a.coordinates) -
          haversineDistanceMeters(startLoc.coordinates, b.coordinates)
      );
    const seen = new Set(poolWithinRadius.map((l) => l.id));
    for (const loc of nearest) {
      if (
        isAnyDistance ||
        explicitClueTarget !== null ||
        haversineDistanceMeters(startLoc.coordinates, loc.coordinates) <=
          Math.max(searchRadiusMeters, 900) ||
        poolWithinRadius.length < 10
      ) {
        if (!seen.has(loc.id)) {
          poolWithinRadius.push(loc);
          seen.add(loc.id);
        }
      }
      if (poolWithinRadius.length >= minPoolNeeded) break;
    }
  }

  // Greedily chain Manchester landmarks until reaching targetClueCount, durationMinutes, or indicative walk limit (+20% tolerance)
  const chosen: ManchesterLocation[] = [startLoc];
  const remaining = poolWithinRadius.filter((loc) => loc.id !== startLoc.id);
  let totalWalkMeters = 0;
  let cumulativeMinutes = solveMinutesPerClue; // First stop solve time
  const maxCluesCap = explicitClueTarget ?? maxPossibleClues;

  while (remaining.length > 0 && chosen.length < maxCluesCap) {
    const prev = chosen[chosen.length - 1];
    const minSpacing =
      maxCluesCap > 20
        ? 55
        : !isAnyDistance && walkingRadiusMeters >= 4000
        ? 260
        : !isAnyDistance && walkingRadiusMeters >= 2000
        ? 160
        : 90;

    let bestIdx = 0;
    let bestScore = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const dist = haversineDistanceMeters(prev.coordinates, remaining[i].coordinates);
      const score = dist < minSpacing ? dist + 5000 : dist;
      if (score < bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }

    const nextLoc = remaining[bestIdx];
    const legMeters = haversineDistanceMeters(prev.coordinates, nextLoc.coordinates);
    const legWalkMin = legMeters / URBAN_WALKING_SPEED_MPM;
    const projectedTotal = cumulativeMinutes + legWalkMin + solveMinutesPerClue;
    const projectedWalk = totalWalkMeters + legMeters;

    if (
      explicitClueTarget === null &&
      chosen.length >= 3 &&
      (projectedTotal > durationMinutes + 4 || projectedWalk > maxWalkMeters)
    ) {
      break;
    }

    chosen.push(nextLoc);
    remaining.splice(bestIdx, 1);
    totalWalkMeters += legMeters;
    cumulativeMinutes = projectedTotal;
  }

  // Up to 10 suspects (1 guilty + up to 9 innocent), with up to 4 cipher-number clues per suspect (max 40)
  const guiltySuspect = trail.suspects.find((s) => s.isGuilty) ?? trail.suspects[0];
  const clueCount = Math.min(chosen.length, maxPossibleClues);
  const suspectCount = Math.min(clueCount, trail.suspects.length);
  const innocentSuspects: Suspect[] = trail.suspects
    .filter((s) => s.id !== guiltySuspect.id)
    .slice(0, suspectCount - 1);
  const journeySuspects: Suspect[] = [guiltySuspect, ...innocentSuspects];

  // Ordered suspect slots: all innocent suspects first, guilty culprit last
  const orderedSuspects: Suspect[] = [...innocentSuspects, guiltySuspect];

  // Distribute clueCount evenly across orderedSuspects (1..4 cipher parts per suspect)
  const basePartsPerSuspect = Math.floor(clueCount / orderedSuspects.length);
  const extraParts = clueCount % orderedSuspects.length;

  interface ClueAssignment {
    suspect: Suspect;
    isGuilty: boolean;
    partIndex: number; // 0-based
    totalParts: number; // 1..4
    isFinalPart: boolean;
  }

  const assignments: ClueAssignment[] = [];
  orderedSuspects.forEach((suspect, sIdx) => {
    // Give extra parts to the earliest suspects (and/or culprit) so total equals clueCount
    const parts = Math.min(
      MAX_CIPHER_PARTS_PER_SUSPECT,
      basePartsPerSuspect + (sIdx < extraParts ? 1 : 0)
    );
    for (let p = 0; p < parts; p++) {
      assignments.push({
        suspect,
        isGuilty: suspect.id === guiltySuspect.id,
        partIndex: p,
        totalParts: parts,
        isFinalPart: p === parts - 1,
      });
    }
  });

  const evidenceCycle: ClueItem['evidenceType'][] = [
    'Physical',
    'Document',
    'Audio',
    'Cipher',
  ];

  const waypoints: WaypointNode[] = [];
  const clues: ClueItem[] = [];
  const fieldIntel: Record<string, WaypointFieldIntel> = {};
  let maxCipherParts = 1;

  chosen.slice(0, clueCount).forEach((loc, idx) => {
    const templateWp = trail.waypoints[idx % trail.waypoints.length];
    const templateClue = trail.clues[idx % trail.clues.length];
    const templateIntel = trail.fieldIntel[templateWp.id];
    const assignment = assignments[idx] ?? {
      suspect: guiltySuspect,
      isGuilty: true,
      partIndex: 0,
      totalParts: 1,
      isFinalPart: true,
    };

    if (assignment.totalParts > maxCipherParts) {
      maxCipherParts = assignment.totalParts;
    }

    const wpId = `wp-dyn-${idx + 1}`;
    const clueId = `clue-dyn-${idx + 1}`;
    const deadDropCode =
      idx < trail.waypoints.length
        ? templateWp.deadDropCode
        : generateDeterministicDeadDropCode(loc, idx);

    const nextLoc = chosen[(idx + 1) % clueCount] ?? loc;
    const bearing = Math.round(
      calculateBearingDegrees(loc.coordinates, nextLoc.coordinates)
    );

    const partNumber = assignment.partIndex + 1;
    const unlockedDigits = sliceCipherDigits(
      deadDropCode,
      assignment.partIndex,
      assignment.totalParts
    );
    const shortLandmark = loc.landmarkName.split('(')[0].trim();

    // Innocent suspect is cleared on the final cipher number for that suspect
    const clearsInnocentNow = !assignment.isGuilty && assignment.isFinalPart;
    const isFinalCulpritClue = assignment.isGuilty && assignment.isFinalPart;
    const eliminatedBatch = clearsInnocentNow ? [assignment.suspect.id] : [];

    waypoints.push({
      id: wpId,
      name: loc.landmarkName,
      coordinates: { ...loc.coordinates },
      geofenceRadiusMeters: 15,
      targetDescription: `${loc.address} — ${loc.physicalClueFeature}`,
      clueId,
      deadDropCode,
    });

    const evidenceType = evidenceCycle[idx % evidenceCycle.length];
    const multiPart = assignment.totalParts > 1;

    let clueTitle: string;
    if (isFinalCulpritClue) {
      clueTitle = multiPart
        ? `Final Cipher (${partNumber}/${assignment.totalParts}): ${guiltySuspect.alias}`
        : `Final Dossier: ${guiltySuspect.alias} (${shortLandmark})`;
    } else if (multiPart) {
      clueTitle = `${assignment.suspect.alias} — Cipher #${partNumber}/${assignment.totalParts} (${shortLandmark})`;
    } else if (idx < trail.clues.length) {
      clueTitle = `${templateClue.title} (${shortLandmark})`;
    } else {
      clueTitle = `${loc.zone.split('&')[0].trim()} Field Intercept #${idx + 1}`;
    }

    let narrativeExcerpt: string;
    if (isFinalCulpritClue) {
      narrativeExcerpt = multiPart
        ? `Cipher number ${partNumber}/${assignment.totalParts} ("${unlockedDigits}") recovered at ${loc.landmarkName} (${loc.address}): ${loc.physicalClueFeature} All ${assignment.totalParts} cipher numbers are unlocked—confirming ${guiltySuspect.alias} (${guiltySuspect.title}) as the culprit.`
        : `Recovered at ${loc.landmarkName} (${loc.address}): ${loc.physicalClueFeature} This final evidence ties directly to ${guiltySuspect.alias} (${guiltySuspect.title})—confirming the culprit.`;
    } else if (multiPart && !assignment.isFinalPart) {
      narrativeExcerpt = `Cipher number ${partNumber} of ${assignment.totalParts} ("${unlockedDigits}") recovered at ${loc.landmarkName} (${loc.address}): ${loc.physicalClueFeature} Find the remaining cipher number(s) for ${assignment.suspect.alias} to unlock their full alibi file.`;
    } else if (multiPart && clearsInnocentNow) {
      narrativeExcerpt = `Final cipher number ${partNumber}/${assignment.totalParts} ("${unlockedDigits}") recovered at ${loc.landmarkName} (${loc.address}): ${loc.physicalClueFeature} Full cipher unlocked—this clears ${assignment.suspect.alias} from the suspect list.`;
    } else if (idx < trail.clues.length) {
      narrativeExcerpt = `${templateClue.narrativeExcerpt} [Verified at ${loc.landmarkName}, ${loc.address}]`;
    } else {
      narrativeExcerpt = `Recovered at ${loc.landmarkName} (${loc.address}): ${loc.physicalClueFeature} This physical clue clears ${assignment.suspect.alias} from the squad dossier.`;
    }

    let attributeToClear: string;
    if (isFinalCulpritClue) {
      attributeToClear = `Culprit Confirmed: ${guiltySuspect.alias}`;
    } else if (multiPart && !assignment.isFinalPart) {
      attributeToClear = `Cipher Part ${partNumber}/${assignment.totalParts} (${unlockedDigits}) for ${assignment.suspect.alias}`;
    } else if (idx < trail.clues.length && !multiPart) {
      attributeToClear = templateClue.targetEliminationRule.attributeToClear;
    } else {
      attributeToClear = `Alibi Cipher Unlocked at ${loc.landmarkName}`;
    }

    clues.push({
      id: clueId,
      waypointId: wpId,
      title: clueTitle,
      evidenceType,
      narrativeExcerpt,
      cipherFragment: {
        suspectId: assignment.suspect.id,
        suspectAlias: assignment.suspect.alias,
        partNumber,
        totalParts: assignment.totalParts,
        digitValue: unlockedDigits,
        isFinalPart: assignment.isFinalPart,
      },
      targetEliminationRule: {
        attributeToClear,
        suspectIdsToEliminate: eliminatedBatch,
      },
    });

    fieldIntel[wpId] = {
      waypointId: wpId,
      sectorCode: `MCR-${String(loc.index).padStart(3, '0')} // ${loc.zone
        .split('&')[0]
        .trim()
        .toUpperCase()}`,
      plaqueTranscription: `${loc.landmarkName.toUpperCase()} (${loc.address}) — ${
        loc.physicalClueFeature
      } [CIPHER CODE: ${deadDropCode}]`,
      observationPrompt: `Inspect ${loc.landmarkName} and enter the 4-digit cipher.`,
      signalHint:
        idx < trail.waypoints.length && templateIntel
          ? `${templateIntel.signalHint} (Manchester Node ${idx + 1})`
          : `4-digit cipher code at ${loc.landmarkName}: ${deadDropCode.split('').join('-')}.`,
      compassBearingTarget: bearing || 45,
      audioMorseText:
        evidenceType === 'Audio'
          ? `MANCHESTER NODE ${idx + 1} CONFIRMED CODE ${deadDropCode}`
          : undefined,
    };
  });

  const estimatedWalkMinutes = Math.round(totalWalkMeters / URBAN_WALKING_SPEED_MPM);
  const estimatedTotalMinutes =
    estimatedWalkMinutes + clueCount * solveMinutesPerClue;

  const selectedLocations = chosen.slice(0, clueCount);
  const selectedLocationIds = new Set(selectedLocations.map((l) => l.id));
  const tourLandmarks = selectTourLandmarksAlongRoute(waypoints, selectedLocationIds, 8);

  return {
    waypoints,
    tourLandmarks,
    clues,
    suspects: journeySuspects,
    fieldIntel,
    selectedLocations,
    zoneLabel,
    stats: {
      clueCount,
      totalWalkMeters: Math.round(totalWalkMeters),
      estimatedWalkMinutes,
      solveMinutesPerClue,
      estimatedTotalMinutes,
      innocentSuspectsCleared: innocentSuspects.length,
      maxCipherPartsPerSuspect: maxCipherParts,
    },
  };
}
