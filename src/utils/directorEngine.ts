import type {
  AccusationResult,
  ClueItem,
  DirectorClipMeta,
  DirectorCue,
  GameSession,
  NarrativeMode,
  Suspect,
  TrailDefinition,
  WaypointNode,
} from '../types/mystery';

interface ModeDirectionFlavor {
  openingPrompt: string;
  landmarkVideoPrompt: string;
  landmarkPhotoPrompt: string;
  cluePrompt: string;
  finalePrompt: string;
  moodTag: string;
}

const MODE_FLAVORS: Record<NarrativeMode, ModeDirectionFlavor> = {
  'Murder Mystery': {
    openingPrompt: 'Gather your detectives at the starting point and give the camera your sharpest noir stare.',
    landmarkVideoPrompt: 'Film a slow 5-second pan up the architecture like the opening scene of a classic detective film.',
    landmarkPhotoPrompt: 'Frame your team in front of the landmark — bonus points for dramatic coats and mystery poses.',
    cluePrompt: 'Take a close-up shot of the physical clue or plaque as your team cracks the cipher.',
    finalePrompt: 'Case closed! Snap a victorious team photo celebrating the arrest of the culprit.',
    moodTag: 'GASLIT NOIR REEL',
  },
  'Paranormal & Ghost Hunt': {
    openingPrompt: 'Film a 5-second team intro before stepping into the shadows of Manchester.',
    landmarkVideoPrompt: 'Slowly sweep the camera across the eerie stonework for 5 seconds — watch for movement.',
    landmarkPhotoPrompt: 'Take a moody low-angle photo looking up at the landmark with your team in silhouette.',
    cluePrompt: 'Capture the strange inscription or hidden mark you just uncovered at this haunt.',
    finalePrompt: 'You survived the haunt! Capture your team’s reaction after sealing the anomaly.',
    moodTag: 'PARANORMAL EVIDENCE TAPE',
  },
  'Espionage & Cold War Thriller': {
    openingPrompt: 'Snap a covert team portrait before deploying into the field.',
    landmarkVideoPrompt: 'Record a 5-second “over-the-shoulder” walk-up toward the dead-drop location.',
    landmarkPhotoPrompt: 'Take a candid spy shot of a teammate checking the surroundings for tails.',
    cluePrompt: 'Photograph the dead-drop spot right as you intercept the 4-digit cipher.',
    finalePrompt: 'Mission accomplished! Capture your operative squad debriefing after unmasking the mole.',
    moodTag: 'CLASSIFIED FIELD REEL',
  },
  'Treasure Hunt & Cryptic Heist': {
    openingPrompt: 'Line up the heist crew for a classic Ocean’s-style team shot before the clock starts.',
    landmarkVideoPrompt: 'Record a quick 5-second reveal panning from your team to the historic landmark.',
    landmarkPhotoPrompt: 'Snap a triumphant photo pointing toward the hidden symbol or architectural detail.',
    cluePrompt: 'Take a close-up of the vault clue that unlocked this piece of the combination.',
    finalePrompt: 'Jackpot! Film or snap your crew celebrating the heist finale.',
    moodTag: 'VAULT HEIST MONTAGE',
  },
  'Sci-Fi Survival & Outbreak': {
    openingPrompt: 'Record a 5-second “field log #1” intro with your survival squad before entering the sector.',
    landmarkVideoPrompt: 'Pan slowly across the city street for 5 seconds like a recon drone scan.',
    landmarkPhotoPrompt: 'Snap a wide action shot of your squad scanning the quarantine zone.',
    cluePrompt: 'Capture the beacon landmark where you extracted the bio-cipher data.',
    finalePrompt: 'Outbreak contained! Snap your squad’s victory shot after restoring the city.',
    moodTag: 'RECON LOG PLAYBACK',
  },
  'Culinary & Pub Crawl Quest': {
    openingPrompt: 'Take a cheerful group selfie before your first stop on the trail!',
    landmarkVideoPrompt: 'Record a fun 5-second clip raising a glass or walking into the neighborhood together.',
    landmarkPhotoPrompt: 'Snap a group photo outside this iconic Manchester spot!',
    cluePrompt: 'Capture a fun detail, sign, or celebratory moment as you unlock the clue.',
    finalePrompt: 'Cheers to the winners! Take a final group celebration photo or toast video.',
    moodTag: 'TRAIL HIGHLIGHTS REEL',
  },
  'The Relic Hunt': {
    openingPrompt: 'Gather your relic hunters before tracking down the first shattered artifact shard.',
    landmarkVideoPrompt: 'Film a 5-second sweep of the landmark where this relic fragment was hidden.',
    landmarkPhotoPrompt: 'Snap your team holding up their hands like they just unearthed an ancient relic!',
    cluePrompt: 'Take a close-up of the historic carving that unlocked this artifact piece.',
    finalePrompt: 'Relic forged! Capture your team celebrating the completed Crown of the Irwell.',
    moodTag: 'RELIC EXPEDITION REEL',
  },
  'The Chrono-Anomaly': {
    openingPrompt: 'Snap a “present day” team photo before stepping into the 1894 temporal rift.',
    landmarkVideoPrompt: 'Slowly pan across the old Victorian stonework for 5 seconds as past and present collide.',
    landmarkPhotoPrompt: 'Frame your team in front of the historic façade to match the archival plate.',
    cluePrompt: 'Capture the architectural detail that bridged Past and Present.',
    finalePrompt: 'Timeline restored! Film your team celebrating back in the present day.',
    moodTag: 'CHRONO ARCHIVE REEL',
  },
  'The Reverse Heist': {
    openingPrompt: 'Strike a stealthy operative pose before infiltrating the first virtual laser grid.',
    landmarkVideoPrompt: 'Record a 5-second low-angle “infiltration walk” approaching the sensor node.',
    landmarkPhotoPrompt: 'Snap a sneaky photo of your squad checking the perimeter for virtual lasers.',
    cluePrompt: 'Capture the safe-zone spot where you hacked the security grid.',
    finalePrompt: 'Undetected swap complete! Snap your crew vanishing into Manchester.',
    moodTag: 'STEALTH OP DEBRIEF',
  },
  'AR Cryptozoology': {
    openingPrompt: 'Snap a field-researcher team photo before tracking Manchester’s hidden creatures.',
    landmarkVideoPrompt: 'Pan slowly across the habitat for 5 seconds like a wildlife documentary crew.',
    landmarkPhotoPrompt: 'Take a wide habitat shot where the cryptid was spotted on your scanner.',
    cluePrompt: 'Capture the landmark hideout of the creature you just logged in your Field Journal.',
    finalePrompt: 'Field Journal complete! Celebrate your rare cryptid discoveries.',
    moodTag: 'FIELD JOURNAL DOCUMENTARY',
  },
  Risk: {
    openingPrompt: 'Rally your squad for a pre-battle territory photo before claiming your first region.',
    landmarkVideoPrompt: 'Film a 5-second victory pan claiming this Manchester sector for your team!',
    landmarkPhotoPrompt: 'Plant your metaphorical flag — snap a team photo in your newly captured region.',
    cluePrompt: 'Capture the landmark that locked this territory on the city map.',
    finalePrompt: 'Territory domination! Celebrate locking your winning regions.',
    moodTag: 'CITY RISK CAMPAIGN',
  },
  'Asset Extraction': {
    openingPrompt: 'Line up your courier squad before the encrypted package drops on the map.',
    landmarkVideoPrompt: 'Record a 5-second brisk walk-and-talk updating your team on the asset location.',
    landmarkPhotoPrompt: 'Snap a celebratory team photo right after securing the virtual asset!',
    cluePrompt: 'Capture the drop zone where you decrypted the beacon.',
    finalePrompt: 'Asset extracted! Film your team’s victory celebration.',
    moodTag: 'EXTRACTION REPLAY',
  },
};

/**
 * Generates a curated, non-spammy Director Mode shot list for any trail length (3..40 stops).
 * Always includes:
 *  - 1 Opening Team Shot
 *  - 3 to 6 Landmark / Clue Shots evenly spaced along the route
 *  - 1 Case Closed Finale Shot
 */
export function buildDirectorShotList(
  trail: TrailDefinition,
  waypoints: WaypointNode[]
): DirectorCue[] {
  const flavor = MODE_FLAVORS[trail.mode];
  const cues: DirectorCue[] = [];
  const firstName = waypoints[0]?.name.split('(')[0].trim() ?? trail.districtName;

  // 1. Opening Shot
  cues.push({
    id: 'cue-opening',
    kind: 'opening',
    waypointId: waypoints[0]?.id,
    waypointIndex: 0,
    locationName: firstName,
    recommendedMedia: 'photo',
    headline: 'Opening Team Shot',
    instruction: flavor.openingPrompt,
    framingTip: 'Hold your phone upright or wide — everyone in frame!',
  });

  // 2. Curated Waypoint Shots (spread evenly, max 6 landmark cues even on 40-stop trails)
  const total = waypoints.length;
  const targetLandmarkShots = Math.min(total, total <= 5 ? total : 6);
  const pickedIndices = new Set<number>();
  if (total > 0) {
    for (let i = 0; i < targetLandmarkShots; i++) {
      const idx =
        targetLandmarkShots === 1
          ? 0
          : Math.round((i * (total - 1)) / (targetLandmarkShots - 1));
      pickedIndices.add(idx);
    }
  }

  Array.from(pickedIndices)
    .sort((a, b) => a - b)
    .forEach((wpIdx, seqIdx) => {
      const wp = waypoints[wpIdx];
      if (!wp) return;
      const shortName = wp.name.split('(')[0].trim();
      const isVideo = seqIdx % 2 === 0;
      const isClueCloseUp = seqIdx === pickedIndices.size - 1 && total >= 3;

      cues.push({
        id: `cue-wp-${wp.id}`,
        kind: isClueCloseUp ? 'clue' : 'landmark',
        waypointId: wp.id,
        waypointIndex: wpIdx,
        locationName: shortName,
        recommendedMedia: isVideo ? 'video' : 'photo',
        headline: isClueCloseUp
          ? `Climax Shot · Stop ${wpIdx + 1}`
          : `${isVideo ? '5-Sec Video' : 'Photo Spot'} · Stop ${wpIdx + 1}`,
        instruction: isClueCloseUp
          ? flavor.cluePrompt
          : isVideo
          ? flavor.landmarkVideoPrompt
          : flavor.landmarkPhotoPrompt,
        framingTip: isVideo
          ? 'Keep the camera steady for 4–6 seconds — smooth slow movement looks cinematic.'
          : 'Step back a couple of paces so both your team and the landmark shine.',
      });
    });

  // 3. Finale Celebration Shot
  const lastWp = waypoints[waypoints.length - 1];
  cues.push({
    id: 'cue-finale',
    kind: 'finale',
    waypointId: lastWp?.id,
    waypointIndex: Math.max(0, waypoints.length - 1),
    locationName: lastWp?.name.split('(')[0].trim() ?? trail.districtName,
    recommendedMedia: 'video',
    headline: 'Finale Victory Shot',
    instruction: flavor.finalePrompt,
    framingTip: 'Big energy! This closes your cinematic journey movie.',
  });

  return cues;
}

export function getDirectorCueForWaypoint(
  cues: DirectorCue[],
  waypointId: string | undefined
): DirectorCue | null {
  if (!waypointId) return null;
  return (
    cues.find((c) => c.waypointId === waypointId && c.kind !== 'opening' && c.kind !== 'finale') ??
    cues.find((c) => c.waypointId === waypointId && c.kind === 'opening') ??
    null
  );
}

// ============================================================================
// Cinematic Journey Storyboard Builder
// ============================================================================

export type MontageSlideKind =
  | 'title'
  | 'user-photo'
  | 'user-video'
  | 'suspect-cleared'
  | 'culprit-reveal'
  | 'credits';

export interface MontageSlide {
  id: string;
  kind: MontageSlideKind;
  durationMs: number;
  title: string;
  subtitle?: string;
  caption?: string;
  badge?: string;
  imageUrl?: string; // App cover image, suspect portrait, or user photo ObjectURL
  clipId?: string; // Reference into directorMediaDb for user photo/video blobs
  accentHex: string;
  kenBurnsVariant?: 'zoom-in' | 'zoom-out' | 'pan-left' | 'pan-right';
  stats?: {
    label: string;
    value: string;
  }[];
}

export function buildJourneyStoryboard(params: {
  session: GameSession;
  trail: TrailDefinition;
  waypoints: WaypointNode[];
  clues: ClueItem[];
  suspects: Suspect[];
  clips: DirectorClipMeta[];
  accusation: AccusationResult | null;
}): MontageSlide[] {
  const { session, trail, waypoints, clues, suspects, clips, accusation } = params;
  const accentHex = trail.accentHex ?? '#2DD4BF';
  const flavor = MODE_FLAVORS[trail.mode];
  const slides: MontageSlide[] = [];

  const sortedClips = [...clips]
    .filter((c) => c.sessionId === session.sessionId)
    .sort((a, b) => a.capturedAt - b.capturedAt);

  const openingClips = sortedClips.filter((c) => c.cueId === 'cue-opening');
  const finaleClips = sortedClips.filter((c) => c.cueId === 'cue-finale');
  const journeyClips = sortedClips.filter(
    (c) => c.cueId !== 'cue-opening' && c.cueId !== 'cue-finale'
  );

  const kenBurnsCycle: MontageSlide['kenBurnsVariant'][] = [
    'zoom-in',
    'pan-right',
    'zoom-out',
    'pan-left',
  ];

  // 1. Cinematic Title Card (App Cover Art)
  slides.push({
    id: 'slide-title',
    kind: 'title',
    durationMs: 4200,
    badge: flavor.moodTag,
    title: trail.title,
    subtitle: `Starring ${session.squadName}`,
    caption: `${session.manchesterZone ?? trail.districtName} · ${new Date(
      session.startTime
    ).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`,
    imageUrl: trail.coverImage,
    accentHex,
    kenBurnsVariant: 'zoom-in',
  });

  // 2. Opening Team Shot(s)
  openingClips.forEach((clip, idx) => {
    slides.push({
      id: `slide-clip-${clip.id}`,
      kind: clip.mediaType === 'video' ? 'user-video' : 'user-photo',
      durationMs: clip.mediaType === 'video' ? 7500 : 4200,
      badge: 'OPENING SCENE',
      title: clip.locationName,
      caption: clip.caption || `${session.squadName} sets out on the trail`,
      clipId: clip.id,
      accentHex,
      kenBurnsVariant: kenBurnsCycle[idx % kenBurnsCycle.length],
    });
  });

  // 3. Interleave User Journey Clips with Cleared Suspect App Portraits
  const clearedSuspects = suspects
    .filter((s) => session.eliminatedSuspectIds.includes(s.id))
    .slice(0, 4);

  const maxInterleave = Math.max(journeyClips.length, clearedSuspects.length);
  for (let i = 0; i < maxInterleave; i++) {
    const clip = journeyClips[i];
    if (clip) {
      slides.push({
        id: `slide-clip-${clip.id}`,
        kind: clip.mediaType === 'video' ? 'user-video' : 'user-photo',
        durationMs: clip.mediaType === 'video' ? 7500 : 4200,
        badge: clip.mediaType === 'video' ? 'FIELD FOOTAGE' : 'FIELD SNAPSHOT',
        title: clip.locationName,
        caption: clip.caption || `Captured on the trail in Manchester`,
        clipId: clip.id,
        accentHex,
        kenBurnsVariant: kenBurnsCycle[(i + 1) % kenBurnsCycle.length],
      });
    }

    const cleared = clearedSuspects[i];
    if (cleared) {
      const meta = trail.suspectMeta[cleared.id];
      slides.push({
        id: `slide-cleared-${cleared.id}`,
        kind: 'suspect-cleared',
        durationMs: 3200,
        badge: 'SUSPECT CLEARED',
        title: cleared.alias,
        subtitle: cleared.title,
        caption: meta?.alibiSummary ?? 'Alibi verified by field evidence.',
        imageUrl: meta?.portraitImage ?? trail.coverImage,
        accentHex,
        kenBurnsVariant: 'zoom-out',
      });
    }
  }

  // If the user hasn't taken any clips yet, add a visual trail highlight card using app art
  if (sortedClips.length === 0) {
    const firstWp = waypoints[0];
    slides.push({
      id: 'slide-trail-preview',
      kind: 'title',
      durationMs: 3800,
      badge: 'DIRECTOR PREVIEW',
      title: firstWp?.name.split('(')[0].trim() ?? trail.districtName,
      subtitle: `${session.unlockedClues.length} of ${clues.length} Clues Unlocked`,
      caption: 'Capture photos & short videos along your walk to star in this montage!',
      imageUrl: trail.coverImage,
      accentHex,
      kenBurnsVariant: 'pan-right',
    });
  }

  // 4. The Reveal — Culprit Unmasked (when case is solved or accused)
  if (accusation) {
    const accused = suspects.find((s) => s.id === accusation.accusedSuspectId);
    const meta = accused ? trail.suspectMeta[accused.id] : undefined;
    slides.push({
      id: 'slide-reveal',
      kind: 'culprit-reveal',
      durationMs: 4800,
      badge: accusation.isCorrect ? 'CASE CLOSED · CULPRIT UNMASKED' : 'FINAL VERDICT',
      title: accused ? accused.alias : 'The Verdict',
      subtitle: accused?.title,
      caption: accusation.isCorrect
        ? trail.resolutionSummary
        : 'A bold accusation on the trail — the mystery continues!',
      imageUrl: meta?.portraitImage ?? trail.coverImage,
      accentHex,
      kenBurnsVariant: 'zoom-in',
    });
  }

  // 5. Finale User Victory Clips
  finaleClips.forEach((clip) => {
    slides.push({
      id: `slide-clip-${clip.id}`,
      kind: clip.mediaType === 'video' ? 'user-video' : 'user-photo',
      durationMs: clip.mediaType === 'video' ? 7500 : 4500,
      badge: 'FINALE MOMENT',
      title: clip.locationName,
      caption: clip.caption || `${session.squadName} celebrates the finale!`,
      clipId: clip.id,
      accentHex,
      kenBurnsVariant: 'zoom-in',
    });
  });

  // 6. Credits & Journey Stats Card
  const endRef = accusation?.submittedAt ?? session.endTime ?? Date.now();
  const totalMinutes = Math.max(1, Math.round((endRef - session.startTime) / 60000));
  slides.push({
    id: 'slide-credits',
    kind: 'credits',
    durationMs: 5000,
    badge: 'DIRECTED BY YOUR SQUAD',
    title: session.squadName,
    subtitle: trail.title,
    caption: 'Urban Games · Manchester',
    imageUrl: trail.coverImage,
    accentHex,
    stats: [
      { label: 'CLUES', value: `${session.unlockedClues.length}/${clues.length}` },
      { label: 'TIME', value: `${totalMinutes} min` },
      { label: 'CLIPS', value: `${sortedClips.length}` },
      { label: 'SCORE', value: accusation ? `${accusation.score}` : session.difficulty },
    ],
  });

  return slides;
}
