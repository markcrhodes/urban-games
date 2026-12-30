import type { ClueSolveTier, Difficulty } from '../types/mystery';

/**
 * Dynamic Difficulty Step-Down (Graceful Cascade) Timer Engine.
 *
 * When a squad breaches a stop's 15m geofence:
 *  - Master Sleuth:
 *      0..10 min  -> Master Sleuth tier (300 pts)
 *     10..15 min  -> Auto step-down to Investigator tier (225 pts)
 *        15+ min  -> Auto step-down to Novice tier (150 pts, code-only)
 *  - Investigator:
 *      0..7 min   -> Investigator tier (225 pts)
 *        7+ min   -> Auto step-down to Novice tier (150 pts, code-only)
 *  - Novice:
 *      Always Novice tier (150 pts, no countdown pressure)
 */

export const MASTER_TIER_WINDOW_SEC = 10 * 60; // 10 minutes
export const MASTER_TO_INVESTIGATOR_WINDOW_SEC = 5 * 60; // +5 minutes (15m total)
export const INVESTIGATOR_TIER_WINDOW_SEC = 7 * 60; // 7 minutes

export const TIER_SCORE_POINTS: Record<ClueSolveTier, number> = {
  'Master Sleuth': 300,
  Investigator: 225,
  Novice: 150,
};

export interface EffectiveTierStatus {
  effectiveTier: ClueSolveTier;
  nextTier: ClueSolveTier | null;
  secondsRemainingInTier: number | null;
  scorePoints: number;
  canStepDownManually: boolean;
}

export function computeEffectiveSolveTier(
  startingDifficulty: Difficulty,
  elapsedSeconds: number,
  manualStepDowns = 0
): EffectiveTierStatus {
  const safeElapsed = Math.max(0, Math.floor(elapsedSeconds));
  const steps = Math.max(0, Math.floor(manualStepDowns));

  if (startingDifficulty === 'Novice') {
    return {
      effectiveTier: 'Novice',
      nextTier: null,
      secondsRemainingInTier: null,
      scorePoints: TIER_SCORE_POINTS.Novice,
      canStepDownManually: false,
    };
  }

  if (startingDifficulty === 'Investigator') {
    const steppedToNovice =
      steps >= 1 || safeElapsed >= INVESTIGATOR_TIER_WINDOW_SEC;
    if (steppedToNovice) {
      return {
        effectiveTier: 'Novice',
        nextTier: null,
        secondsRemainingInTier: null,
        scorePoints: TIER_SCORE_POINTS.Novice,
        canStepDownManually: false,
      };
    }
    return {
      effectiveTier: 'Investigator',
      nextTier: 'Novice',
      secondsRemainingInTier: INVESTIGATOR_TIER_WINDOW_SEC - safeElapsed,
      scorePoints: TIER_SCORE_POINTS.Investigator,
      canStepDownManually: true,
    };
  }

  // Starting difficulty === 'Master Sleuth'
  const totalUntilNovice =
    MASTER_TIER_WINDOW_SEC + MASTER_TO_INVESTIGATOR_WINDOW_SEC;

  if (steps >= 2 || safeElapsed >= totalUntilNovice) {
    return {
      effectiveTier: 'Novice',
      nextTier: null,
      secondsRemainingInTier: null,
      scorePoints: TIER_SCORE_POINTS.Novice,
      canStepDownManually: false,
    };
  }

  if (steps === 1 || safeElapsed >= MASTER_TIER_WINDOW_SEC) {
    // If they stepped down manually before 10 min, give them a fresh 5-min Investigator window
    const remaining =
      steps === 1 && safeElapsed < MASTER_TIER_WINDOW_SEC
        ? Math.max(0, MASTER_TO_INVESTIGATOR_WINDOW_SEC)
        : Math.max(0, totalUntilNovice - safeElapsed);
    return {
      effectiveTier: 'Investigator',
      nextTier: 'Novice',
      secondsRemainingInTier: remaining,
      scorePoints: TIER_SCORE_POINTS.Investigator,
      canStepDownManually: true,
    };
  }

  return {
    effectiveTier: 'Master Sleuth',
    nextTier: 'Investigator',
    secondsRemainingInTier: MASTER_TIER_WINDOW_SEC - safeElapsed,
    scorePoints: TIER_SCORE_POINTS['Master Sleuth'],
    canStepDownManually: true,
  };
}

export function formatTierCountdown(seconds: number | null): string {
  if (seconds === null) return '--:--';
  const clamped = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(clamped / 60)).padStart(2, '0');
  const ss = String(clamped % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}
