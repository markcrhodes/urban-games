import { beforeEach, describe, expect, it } from 'vitest';
import { NARRATIVE_MODES, TRAILS } from '../data/trails';
import { MANCHESTER_LOCATIONS } from '../data/manchesterLocations';
import { buildDynamicManchesterJourney } from '../data/manchesterRouteEngine';
import {
  getRiddleForClue,
  isRiddleAnswerCorrect,
} from '../data/mysteryRiddles';
import { useGameStore } from '../store/useGameStore';
import {
  buildDirectorShotList,
  buildJourneyStoryboard,
} from '../utils/directorEngine';
import {
  INVESTIGATOR_TIER_WINDOW_SEC,
  MASTER_TIER_WINDOW_SEC,
  MASTER_TO_INVESTIGATOR_WINDOW_SEC,
  computeEffectiveSolveTier,
} from '../utils/tierTimerEngine';
import {
  GpsDriftStabilizer,
  calculateBearingDegrees,
  evaluateWaypointProximity,
  haversineDistanceMeters,
  offsetGeoPoint,
  relocateWaypointsToOrigin,
} from '../utils/geo';

describe('Mystery Trail Narrative & Deductive Integrity', () => {
  for (const mode of NARRATIVE_MODES) {
    it(`verifies deductive consistency for ${mode} trail`, () => {
      const trail = TRAILS[mode];
      expect(trail.waypoints.length).toBe(4);
      expect(trail.clues.length).toBe(4);
      expect(trail.suspects.length).toBe(10);

      const guiltySuspects = trail.suspects.filter((s) => s.isGuilty);
      expect(guiltySuspects).toHaveLength(1);
      const culpritId = guiltySuspects[0].id;

      const eliminatedByAllClues = new Set<string>();
      for (const wp of trail.waypoints) {
        expect(wp.geofenceRadiusMeters).toBe(15);
        expect(wp.deadDropCode).toMatch(/^\d{4}$/);

        const clue = trail.clues.find((c) => c.id === wp.clueId);
        expect(clue).toBeDefined();
        expect(clue!.waypointId).toBe(wp.id);

        for (const sid of clue!.targetEliminationRule.suspectIdsToEliminate) {
          expect(sid).not.toBe(culpritId);
          eliminatedByAllClues.add(sid);
        }
      }

      const remaining = trail.suspects.filter((s) => !eliminatedByAllClues.has(s.id));
      expect(remaining).toHaveLength(1);
      expect(remaining[0].id).toBe(culpritId);
    });
  }

  it('loads all 100 Manchester locations and scales clues + suspect eliminations by duration and distance', () => {
    expect(MANCHESTER_LOCATIONS).toHaveLength(100);
    const manchesterNames = new Set(MANCHESTER_LOCATIONS.map((l) => l.landmarkName));

    for (const mode of NARRATIVE_MODES) {
      const shortRoute = buildDynamicManchesterJourney({
        trail: TRAILS[mode],
        durationMinutes: 30,
        walkingRadiusMeters: 1000,
        difficulty: 'Novice',
      });
      const longRoute = buildDynamicManchesterJourney({
        trail: TRAILS[mode],
        durationMinutes: 120,
        walkingRadiusMeters: 6000,
        difficulty: 'Novice',
      });
      const anyDistRoute = buildDynamicManchesterJourney({
        trail: TRAILS[mode],
        durationMinutes: 90,
        walkingRadiusMeters: 0,
        difficulty: 'Novice',
      });

      expect(shortRoute.waypoints.length).toBeGreaterThanOrEqual(3);
      expect(longRoute.waypoints.length).toBeGreaterThan(shortRoute.waypoints.length);
      expect(anyDistRoute.waypoints.length).toBeGreaterThanOrEqual(3);

      for (const route of [shortRoute, longRoute]) {
        // Up to 10 suspects; each suspect's 4-number cipher can span 1..4 clues (max 40 clues)
        expect(route.suspects.length).toBe(Math.min(10, route.clues.length));
        const eliminated = new Set<string>();
        for (const wp of route.waypoints) {
          expect(manchesterNames.has(wp.name)).toBe(true);
          expect(wp.coordinates.lat).toBeGreaterThan(53.4);
          expect(wp.coordinates.lat).toBeLessThan(53.6);
        }
        route.clues.forEach((clue) => {
          for (const sid of clue.targetEliminationRule.suspectIdsToEliminate) {
            eliminated.add(sid);
          }
        });
        expect(eliminated.size).toBe(route.suspects.length - 1);
      }

      // Full 40-clue, 40-location mode: 10 suspects × 4 cipher numbers per suspect
      const maxRoute = buildDynamicManchesterJourney({
        trail: TRAILS[mode],
        durationMinutes: 120,
        walkingRadiusMeters: 2000,
        targetClueCount: 40,
        difficulty: 'Investigator',
      });
      expect(maxRoute.waypoints).toHaveLength(40);
      expect(maxRoute.clues).toHaveLength(40);
      expect(maxRoute.suspects).toHaveLength(10);
      expect(maxRoute.stats.maxCipherPartsPerSuspect).toBe(4);
      // All 40 locations must be unique real Manchester landmarks
      const uniqueLocNames = new Set(maxRoute.waypoints.map((w) => w.name));
      expect(uniqueLocNames.size).toBe(40);
      // Every suspect gets exactly 4 cipher-number clues, and all 9 innocent suspects are cleared
      const countsBySuspect = new Map<string, number>();
      const clearedSet = new Set<string>();
      for (const clue of maxRoute.clues) {
        expect(clue.cipherFragment?.totalParts).toBe(4);
        const sid = clue.cipherFragment!.suspectId;
        countsBySuspect.set(sid, (countsBySuspect.get(sid) ?? 0) + 1);
        for (const clearedId of clue.targetEliminationRule.suspectIdsToEliminate) {
          clearedSet.add(clearedId);
        }
      }
      expect(countsBySuspect.size).toBe(10);
      for (const count of countsBySuspect.values()) {
        expect(count).toBe(4);
      }
      expect(clearedSet.size).toBe(9);
    }
  });

  it('curates non-clue tour landmarks along the journey corridor without overlapping clue waypoints', () => {
    const route = buildDynamicManchesterJourney({
      trail: TRAILS['Murder Mystery'],
      durationMinutes: 60,
      walkingRadiusMeters: 500,
      difficulty: 'Investigator',
    });

    expect(route.tourLandmarks.length).toBeGreaterThan(0);
    expect(route.tourLandmarks.length).toBeLessThanOrEqual(8);

    const clueNames = new Set(route.waypoints.map((w) => w.name));
    for (const lm of route.tourLandmarks) {
      expect(clueNames.has(lm.name)).toBe(false);
      expect(lm.distanceFromRouteMeters).toBeGreaterThanOrEqual(22);
      expect(lm.distanceFromRouteMeters).toBeLessThanOrEqual(260);
      expect(lm.highlight.length).toBeGreaterThan(10);
    }

    const store = useGameStore.getState();
    const firstLm = route.tourLandmarks[0];
    expect(store.showTourLandmarks).toBe(true);
    store.toggleShowTourLandmarks();
    expect(useGameStore.getState().showTourLandmarks).toBe(false);
    store.toggleShowTourLandmarks();
    expect(useGameStore.getState().showTourLandmarks).toBe(true);

    store.toggleLandmarkVisited(firstLm.id, firstLm.name);
    expect(useGameStore.getState().visitedLandmarkIds).toContain(firstLm.id);
    store.toggleLandmarkVisited(firstLm.id, firstLm.name);
    expect(useGameStore.getState().visitedLandmarkIds).not.toContain(firstLm.id);
  });
});

describe('Geospatial 15m Geofence & 12m GPS Drift Fallback Engine', () => {
  const waypoint = TRAILS['Murder Mystery'].waypoints[0];

  it('triggers standard 15m geofence when GPS accuracy is crisp', () => {
    const inside10m = offsetGeoPoint(waypoint.coordinates, 10, 0);
    const outside20m = offsetGeoPoint(waypoint.coordinates, 20, 0);

    const resIn = evaluateWaypointProximity(inside10m, waypoint, 5);
    expect(resIn.isDriftFallbackActive).toBe(false);
    expect(resIn.effectiveGeofenceRadius).toBe(15);
    expect(resIn.isWithinGeofence).toBe(true);
    expect(resIn.distanceMeters).toBeGreaterThan(8);
    expect(resIn.distanceMeters).toBeLessThan(12);

    const resOut = evaluateWaypointProximity(outside20m, waypoint, 5);
    expect(resOut.isDriftFallbackActive).toBe(false);
    expect(resOut.isWithinGeofence).toBe(false);
  });

  it('automatically engages 12m GPS drift fallback when accuracy exceeds 12m', () => {
    const at22m = offsetGeoPoint(waypoint.coordinates, 22, 0);

    const nominalEval = evaluateWaypointProximity(at22m, waypoint, 6);
    expect(nominalEval.isWithinGeofence).toBe(false);

    const driftedEval = evaluateWaypointProximity(at22m, waypoint, 18);
    expect(driftedEval.isDriftFallbackActive).toBe(true);
    expect(driftedEval.effectiveGeofenceRadius).toBe(27); // 15m + 12m fallback
    expect(driftedEval.isWithinGeofence).toBe(true);
  });

  it('stabilizes noisy GPS samples and detects >12m sudden urban multipath jump', () => {
    const stabilizer = new GpsDriftStabilizer(5);
    const base = waypoint.coordinates;
    stabilizer.ingest({ point: base, accuracyMeters: 5, timestamp: 1000 });
    stabilizer.ingest({ point: base, accuracyMeters: 5, timestamp: 2000 });
    stabilizer.ingest({ point: base, accuracyMeters: 5, timestamp: 3000 });

    const jumped = offsetGeoPoint(base, 25, 0);
    const reading = stabilizer.ingest({
      point: jumped,
      accuracyMeters: 10,
      timestamp: 4000,
    });
    expect(reading.driftDeltaMeters).toBeGreaterThan(12);
    expect(reading.isDriftFallbackActive).toBe(true);
  });

  it('relocates all 4 trail waypoints around a new GPS origin preserving distances', () => {
    const trail = TRAILS['Murder Mystery'];
    const nycOrigin = { lat: 40.7711, lng: -73.9742 };
    const relocated = relocateWaypointsToOrigin(
      trail.waypoints,
      trail.defaultOrigin,
      nycOrigin
    );

    const origSpan = haversineDistanceMeters(
      trail.waypoints[0].coordinates,
      trail.waypoints[1].coordinates
    );
    const newSpan = haversineDistanceMeters(
      relocated[0].coordinates,
      relocated[1].coordinates
    );
    expect(Math.abs(origSpan - newSpan)).toBeLessThan(2);

    const bearingNorth = calculateBearingDegrees(
      nycOrigin,
      offsetGeoPoint(nycOrigin, 50, 0)
    );
    expect(bearingNorth).toBeLessThan(1);
  });
});

describe('Zustand Game Store & Multi-Device Squad Sync Loop', () => {
  beforeEach(() => {
    useGameStore.getState().resetSession();
    useGameStore.getState().logout();
  });

  it('supports credential-free login -> game type picker -> Home hub -> resume', () => {
    expect(useGameStore.getState().isAuthenticated).toBe(false);
    expect(useGameStore.getState().hasPickedGameType).toBe(false);
    expect(useGameStore.getState().isInGame).toBe(false);

    useGameStore.getState().login();
    expect(useGameStore.getState().isAuthenticated).toBe(true);
    expect(useGameStore.getState().hasPickedGameType).toBe(false);
    expect(useGameStore.getState().isInGame).toBe(false);

    useGameStore.getState().selectGameType('The Relic Hunt');
    expect(useGameStore.getState().appTheme).toBe('Amber Noir');
    useGameStore.getState().selectGameType('Risk');
    expect(useGameStore.getState().appTheme).toBe('Crimson Pulse');
    useGameStore.getState().selectGameType('Sci-Fi Survival & Outbreak');
    expect(useGameStore.getState().isAuthenticated).toBe(true);
    expect(useGameStore.getState().hasPickedGameType).toBe(true);
    expect(useGameStore.getState().isInGame).toBe(false);
    expect(useGameStore.getState().appTheme).toBe('Tactical Cyan');
    expect(useGameStore.getState().preferredNarrativeMode).toBe(
      'Sci-Fi Survival & Outbreak'
    );

    useGameStore.getState().startSession({
      sessionId: 'MT-HOME',
      squadName: 'Home Unit',
      selectedRole: 'Navigator',
      difficulty: 'Investigator',
      narrativeMode: 'Murder Mystery',
      durationMinutes: 90,
      walkingRadiusMeters: 1000,
      theme: 'Amber Noir',
    });
    expect(useGameStore.getState().isInGame).toBe(true);
    expect(useGameStore.getState().introStage).toBe('story');
    useGameStore.getState().setIntroStage('suspects');
    expect(useGameStore.getState().introStage).toBe('suspects');
    useGameStore.getState().setIntroStage('complete');
    expect(useGameStore.getState().introStage).toBe('complete');
    expect(useGameStore.getState().session?.durationMinutes).toBe(90);
    expect(useGameStore.getState().session?.walkingRadiusMeters).toBe(1000);
    expect(useGameStore.getState().appTheme).toBe('Amber Noir');

    useGameStore.getState().goHome();
    expect(useGameStore.getState().isAuthenticated).toBe(true);
    expect(useGameStore.getState().isInGame).toBe(false);
    expect(useGameStore.getState().session?.sessionId).toBe('MT-HOME');

    useGameStore.getState().resumeSession();
    expect(useGameStore.getState().isInGame).toBe(true);
    expect(useGameStore.getState().introStage).toBe('complete');

    useGameStore.getState().logout();
    expect(useGameStore.getState().isAuthenticated).toBe(false);
    expect(useGameStore.getState().isInGame).toBe(false);
  });

  it('runs a complete end-to-end Murder Mystery investigation and solves the case', () => {
    const store = useGameStore.getState();
    store.startSession({
      sessionId: 'MT-TEST',
      squadName: 'Unit Alpha',
      selectedRole: 'Signal Specialist',
      difficulty: 'Investigator',
      narrativeMode: 'Murder Mystery',
    });

    const session = useGameStore.getState().session!;
    expect(session.sessionId).toBe('MT-TEST');
    expect(session.unlockedClues).toHaveLength(0);

    const activeWaypoints = useGameStore.getState().getActiveWaypoints();
    expect(activeWaypoints.length).toBeGreaterThanOrEqual(3);

    // Reject wrong dead drop code
    const badAttempt = useGameStore
      .getState()
      .submitDeadDropCode(activeWaypoints[0].id, '9999');
    expect(badAttempt.ok).toBe(false);
    expect(badAttempt.message).toContain('Signal echo');

    // Decrypt all dynamically calculated waypoints (Investigator requires 4-digit code + riddle)
    for (let i = 0; i < activeWaypoints.length; i++) {
      const wp = activeWaypoints[i];
      useGameStore.getState().teleportToActiveWaypoint();
      expect(useGameStore.getState().gps.isWithinGeofence).toBe(true);

      const codeRes = useGameStore.getState().submitDeadDropCode(wp.id, wp.deadDropCode);
      expect(codeRes.ok).toBe(true);
      expect(codeRes.requiresRiddle).toBe(true);

      const riddle = getRiddleForClue(i, 'Murder Mystery');
      const riddleRes = useGameStore
        .getState()
        .submitRiddleAnswer(wp.id, `a ${riddle.displayAnswer.toLowerCase()}`);
      expect(riddleRes.ok).toBe(true);
      expect(riddleRes.clue?.id).toBe(wp.clueId);
      expect(riddleRes.solvedTier).toBe('Investigator');

      useGameStore.getState().applyClueEliminationRule(wp.clueId);
    }

    const activeRemaining = useGameStore
      .getState()
      .getHydratedSuspects()
      .filter((s) => s.status === 'Active');
    expect(activeRemaining).toHaveLength(1);
    expect(activeRemaining[0].id).toBe('sus-mm1');

    // File final accusation
    const verdict = useGameStore.getState().submitAccusation('sus-mm1');
    expect(verdict).not.toBeNull();
    expect(verdict!.isCorrect).toBe(true);
    expect(verdict!.score).toBeGreaterThan(1000);
    expect(useGameStore.getState().session!.endTime).toBeDefined();
  });

  it('merges remote BroadcastChannel squad sync state cleanly', () => {
    useGameStore.getState().startSession({
      sessionId: 'MT-SYNC',
      squadName: 'Device A',
      selectedRole: 'Navigator',
      difficulty: 'Novice',
      narrativeMode: 'Sci-Fi Survival & Outbreak',
    });

    const baseSession = useGameStore.getState().session!;
    useGameStore.getState().applyRemoteSyncPayload(
      {
        session: {
          ...baseSession,
          currentWaypointIndex: 2,
          unlockedClues: ['clue-sf1', 'clue-sf2'],
          eliminatedSuspectIds: ['sus-sf2', 'sus-sf3', 'sus-sf4'],
        },
        customOrigin: null,
        accusation: null,
        suspectNotes: { 'sus-sf1': 'Prime suspect' },
        updatedAt: Date.now(),
      },
      'peer-remote'
    );

    const synced = useGameStore.getState();
    expect(synced.session!.unlockedClues).toEqual(['clue-sf1', 'clue-sf2']);
    expect(synced.session!.eliminatedSuspectIds).toEqual([
      'sus-sf2',
      'sus-sf3',
      'sus-sf4',
    ]);
    expect(synced.suspectNotes['sus-sf1']).toBe('Prime suspect');
  });
});

describe('Director Mode & Cinematic Journey Montage', () => {
  beforeEach(() => {
    useGameStore.getState().resetSession();
  });

  it('generates a curated shot list and weaves user photos/videos with app images into a storyboard', async () => {
    useGameStore.getState().startSession({
      sessionId: 'MT-FILM',
      squadName: 'Cinema Squad',
      selectedRole: 'Navigator',
      difficulty: 'Investigator',
      narrativeMode: 'Murder Mystery',
      targetClueCount: 12,
      directorModeEnabled: true,
    });

    const state = useGameStore.getState();
    const trail = TRAILS['Murder Mystery'];
    const waypoints = state.getActiveWaypoints();
    const clues = state.getActiveClues();
    const suspects = state.getHydratedSuspects();

    const shotList = buildDirectorShotList(trail, waypoints);
    // Opening + up to 6 landmark cues + Finale = 8 curated shots
    expect(shotList.length).toBeGreaterThanOrEqual(4);
    expect(shotList.length).toBeLessThanOrEqual(8);
    expect(shotList[0].kind).toBe('opening');
    expect(shotList[shotList.length - 1].kind).toBe('finale');

    // Capture a user photo & a user video clip
    const photoClip = await useGameStore.getState().addDirectorClip({
      blob: new Blob(['fake-jpg'], { type: 'image/jpeg' }),
      mediaType: 'photo',
      locationName: waypoints[0].name,
      caption: 'Opening Team Shot',
      cueId: 'cue-opening',
      waypointId: waypoints[0].id,
    });
    const videoClip = await useGameStore.getState().addDirectorClip({
      blob: new Blob(['fake-mp4'], { type: 'video/mp4' }),
      mediaType: 'video',
      locationName: waypoints[2].name,
      caption: 'Dramatic landmark pan',
      cueId: shotList[2].id,
      waypointId: waypoints[2].id,
    });

    expect(photoClip).not.toBeNull();
    expect(videoClip).not.toBeNull();
    expect(useGameStore.getState().directorClips).toHaveLength(2);

    // Clear 1 suspect and submit winning accusation
    useGameStore.getState().toggleSuspectElimination(suspects[1].id);
    const verdict = useGameStore.getState().submitAccusation(suspects[0].id);

    const updated = useGameStore.getState();
    const storyboard = buildJourneyStoryboard({
      session: updated.session!,
      trail,
      waypoints,
      clues,
      suspects: updated.getHydratedSuspects(),
      clips: updated.directorClips,
      accusation: verdict,
    });

    expect(storyboard[0].kind).toBe('title');
    expect(storyboard[0].imageUrl).toBe(trail.coverImage);
    expect(storyboard.some((s) => s.kind === 'user-photo')).toBe(true);
    expect(storyboard.some((s) => s.kind === 'user-video')).toBe(true);
    expect(storyboard.some((s) => s.kind === 'suspect-cleared')).toBe(true);
    expect(storyboard.some((s) => s.kind === 'culprit-reveal')).toBe(true);
    expect(storyboard[storyboard.length - 1].kind).toBe('credits');
  });
});

describe('3-Tier Difficulty Riddles & Dynamic Cascade Timer', () => {
  beforeEach(() => {
    useGameStore.getState().resetSession();
  });

  it('matches riddle answers forgivingly across articles, plurals, and punctuation', () => {
    const shoeRiddle = getRiddleForClue(0, 'Murder Mystery');
    expect(isRiddleAnswerCorrect(shoeRiddle, 'shoe')).toBe(true);
    expect(isRiddleAnswerCorrect(shoeRiddle, 'a shoe!')).toBe(true);
    expect(isRiddleAnswerCorrect(shoeRiddle, '  THE SHOES  ')).toBe(true);
    expect(isRiddleAnswerCorrect(shoeRiddle, 'banana')).toBe(false);
  });

  it('cascades Master Sleuth (10m) -> Investigator (+5m) -> Novice and Investigator (7m) -> Novice', () => {
    // Master Sleuth progression
    expect(computeEffectiveSolveTier('Master Sleuth', 0).effectiveTier).toBe('Master Sleuth');
    expect(computeEffectiveSolveTier('Master Sleuth', 0).scorePoints).toBe(300);
    expect(
      computeEffectiveSolveTier('Master Sleuth', MASTER_TIER_WINDOW_SEC).effectiveTier
    ).toBe('Investigator');
    expect(
      computeEffectiveSolveTier('Master Sleuth', MASTER_TIER_WINDOW_SEC).scorePoints
    ).toBe(225);
    expect(
      computeEffectiveSolveTier(
        'Master Sleuth',
        MASTER_TIER_WINDOW_SEC + MASTER_TO_INVESTIGATOR_WINDOW_SEC
      ).effectiveTier
    ).toBe('Novice');
    expect(
      computeEffectiveSolveTier(
        'Master Sleuth',
        MASTER_TIER_WINDOW_SEC + MASTER_TO_INVESTIGATOR_WINDOW_SEC
      ).scorePoints
    ).toBe(150);

    // Investigator progression
    expect(computeEffectiveSolveTier('Investigator', 60).effectiveTier).toBe('Investigator');
    expect(
      computeEffectiveSolveTier('Investigator', INVESTIGATOR_TIER_WINDOW_SEC).effectiveTier
    ).toBe('Novice');

    // Manual step-down lifebuoy
    expect(computeEffectiveSolveTier('Master Sleuth', 30, 1).effectiveTier).toBe('Investigator');
    expect(computeEffectiveSolveTier('Master Sleuth', 30, 2).effectiveTier).toBe('Novice');
  });

  it('unlocks Novice stops directly by code and supports Master Sleuth step-down to Novice cascade', () => {
    // 1. Novice unlocks directly without riddle
    useGameStore.getState().startSession({
      sessionId: 'MT-NOV',
      squadName: 'Novice Walkers',
      selectedRole: 'Navigator',
      difficulty: 'Novice',
      narrativeMode: 'Murder Mystery',
    });
    const noviceWp = useGameStore.getState().getActiveWaypoints()[0];
    const novRes = useGameStore
      .getState()
      .submitDeadDropCode(noviceWp.id, noviceWp.deadDropCode);
    expect(novRes.ok).toBe(true);
    expect(novRes.requiresRiddle).toBeUndefined();
    expect(novRes.solvedTier).toBe('Novice');
    expect(useGameStore.getState().clueSolveTiers[noviceWp.clueId]).toBe('Novice');

    // 2. Master Sleuth steps down twice to Novice -> code alone unlocks with Novice points
    useGameStore.getState().resetSession();
    useGameStore.getState().startSession({
      sessionId: 'MT-MST',
      squadName: 'Master Squad',
      selectedRole: 'Archivist',
      difficulty: 'Master Sleuth',
      narrativeMode: 'Murder Mystery',
    });
    const masterWp = useGameStore.getState().getActiveWaypoints()[0];
    useGameStore.getState().teleportToActiveWaypoint();
    expect(useGameStore.getState().waypointEnteredAt[masterWp.id]).toBeDefined();

    // First code submit asks for riddle
    const codeStep = useGameStore
      .getState()
      .submitDeadDropCode(masterWp.id, masterWp.deadDropCode);
    expect(codeStep.ok).toBe(true);
    expect(codeStep.requiresRiddle).toBe(true);

    // Step down twice -> Novice cascade allows bypassing riddle
    useGameStore.getState().stepDownWaypointTier(masterWp.id);
    useGameStore.getState().stepDownWaypointTier(masterWp.id);
    const cascadeRes = useGameStore.getState().bypassRiddleOnNoviceCascade(masterWp.id);
    expect(cascadeRes.ok).toBe(true);
    expect(cascadeRes.solvedTier).toBe('Novice');
    expect(useGameStore.getState().clueSolveTiers[masterWp.clueId]).toBe('Novice');
  });

  it('follows Cipher -> (Puzzle) -> Character Eliminated -> Activate AR Direction on Mystery Tours only', () => {
    // 1. Novice Mystery Story: Cipher -> Character Eliminated -> Activate AR
    useGameStore.getState().startSession({
      sessionId: 'MT-AR1',
      squadName: 'AR Scouts',
      selectedRole: 'Navigator',
      difficulty: 'Novice',
      narrativeMode: 'Murder Mystery',
    });
    const wpNov = useGameStore.getState().getActiveWaypoints()[0];
    useGameStore.getState().submitDeadDropCode(wpNov.id, wpNov.deadDropCode);
    // Stage 3: Character eliminated stage active, AR not launched yet
    expect(useGameStore.getState().pendingEliminationStage?.clueId).toBe(wpNov.clueId);
    expect(useGameStore.getState().pendingArEncounter).toBeNull();
    expect(useGameStore.getState().session!.eliminatedSuspectIds.length).toBeGreaterThanOrEqual(1);

    // Stage 4: User activates AR Character for next clue direction
    useGameStore.getState().launchArFromEliminationStage();
    expect(useGameStore.getState().pendingEliminationStage).toBeNull();
    expect(useGameStore.getState().pendingArEncounter?.clueId).toBe(wpNov.clueId);
    useGameStore.getState().dismissArEncounter();
    expect(useGameStore.getState().pendingArEncounter).toBeNull();

    // 2. Investigator Mystery Story: Cipher -> Puzzle -> Eliminated -> Activate AR
    useGameStore.getState().resetSession();
    useGameStore.getState().startSession({
      sessionId: 'MT-AR2',
      squadName: 'AR Sleuths',
      selectedRole: 'Archivist',
      difficulty: 'Investigator',
      narrativeMode: 'Murder Mystery',
    });
    const wpInv = useGameStore.getState().getActiveWaypoints()[0];
    useGameStore.getState().submitDeadDropCode(wpInv.id, wpInv.deadDropCode);
    // Must solve puzzle first!
    expect(useGameStore.getState().pendingEliminationStage).toBeNull();
    expect(useGameStore.getState().pendingArEncounter).toBeNull();
    const riddle = getRiddleForClue(0, 'Murder Mystery');
    useGameStore.getState().submitRiddleAnswer(wpInv.id, riddle.displayAnswer);
    expect(useGameStore.getState().pendingEliminationStage?.clueId).toBe(wpInv.clueId);
    useGameStore.getState().launchArFromEliminationStage();
    expect(useGameStore.getState().pendingArEncounter?.clueId).toBe(wpInv.clueId);

    // 3. Non-Mystery Tour (The Relic Hunt): never triggers Mystery Elimination/AR stage
    useGameStore.getState().resetSession();
    useGameStore.getState().startSession({
      sessionId: 'MT-AR3',
      squadName: 'Relic Crew',
      selectedRole: 'Navigator',
      difficulty: 'Investigator',
      narrativeMode: 'The Relic Hunt',
    });
    const wpRelic = useGameStore.getState().getActiveWaypoints()[0];
    useGameStore.getState().submitDeadDropCode(wpRelic.id, wpRelic.deadDropCode);
    expect(useGameStore.getState().pendingEliminationStage).toBeNull();
    expect(useGameStore.getState().pendingArEncounter).toBeNull();
  });
});
