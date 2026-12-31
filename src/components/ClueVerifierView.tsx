import React, { Suspense, lazy, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  Disc,
  Eye,
  HelpCircle,
  Lightbulb,
  Lock,
  MapPin,
  Radio,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingDown,
  UserX,
  Volume2,
} from 'lucide-react';
import { MODE_CAPABILITIES } from '../data/extendedModes';
import {
  buildMasterSleuthIndirectClue,
  getRiddleForClue,
} from '../data/mysteryRiddles';
import { getTrailForMode } from '../data/trails';
import { useGameStore } from '../store/useGameStore';
import { formatDistance } from '../utils/geo';
import { playMorseSnippet } from '../utils/tactileFeedback';
import {
  TIER_SCORE_POINTS,
  computeEffectiveSolveTier,
  formatTierCountdown,
} from '../utils/tierTimerEngine';
import { ModeMechanicPanel } from './modes/ModeMechanicPanel';
import { TactileRotorDial } from './TactileRotorDial';

const ArCompassOverlay = lazy(() =>
  import('./ArCompassOverlay').then((m) => ({ default: m.ArCompassOverlay }))
);

export const ClueVerifierView: React.FC = () => {
  const session = useGameStore((s) => s.session);
  const gps = useGameStore((s) => s.gps);
  const verificationMode = useGameStore((s) => s.verificationMode);
  const manualCheckInUnlockedIds = useGameStore((s) => s.manualCheckInUnlockedIds);
  const newlyUnlockedClueId = useGameStore((s) => s.newlyUnlockedClueId);
  const waypointEnteredAt = useGameStore((s) => s.waypointEnteredAt);
  const waypointManualStepDowns = useGameStore((s) => s.waypointManualStepDowns);
  const codeVerifiedWaypointIds = useGameStore((s) => s.codeVerifiedWaypointIds);
  const clueSolveTiers = useGameStore((s) => s.clueSolveTiers);
  const pendingEliminationStage = useGameStore((s) => s.pendingEliminationStage);

  const getActiveWaypoints = useGameStore((s) => s.getActiveWaypoints);
  const getActiveWaypoint = useGameStore((s) => s.getActiveWaypoint);
  const getActiveClues = useGameStore((s) => s.getActiveClues);
  const getActiveFieldIntel = useGameStore((s) => s.getActiveFieldIntel);
  const getHydratedSuspects = useGameStore((s) => s.getHydratedSuspects);
  const setVerificationMode = useGameStore((s) => s.setVerificationMode);
  const submitDeadDropCode = useGameStore((s) => s.submitDeadDropCode);
  const submitRiddleAnswer = useGameStore((s) => s.submitRiddleAnswer);
  const bypassRiddleOnNoviceCascade = useGameStore((s) => s.bypassRiddleOnNoviceCascade);
  const stepDownWaypointTier = useGameStore((s) => s.stepDownWaypointTier);
  const toggleSuspectElimination = useGameStore((s) => s.toggleSuspectElimination);
  const launchArFromEliminationStage = useGameStore(
    (s) => s.launchArFromEliminationStage
  );
  const selectWaypointIndex = useGameStore((s) => s.selectWaypointIndex);
  const teleportToActiveWaypoint = useGameStore((s) => s.teleportToActiveWaypoint);
  const triggerManualDriftCheckIn = useGameStore((s) => s.triggerManualDriftCheckIn);
  const dismissNewlyUnlockedClue = useGameStore((s) => s.dismissNewlyUnlockedClue);
  const applyClueEliminationRule = useGameStore((s) => s.applyClueEliminationRule);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  const [digits, setDigits] = useState<string[]>(['', '', '', '']);
  const [activeSlot, setActiveSlot] = useState<number>(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [showPlaqueReference, setShowPlaqueReference] = useState<boolean>(false);
  const [showSignalHint, setShowSignalHint] = useState<boolean>(false);
  const [riddleAnswer, setRiddleAnswer] = useState<string>('');
  const [showRiddleHint, setShowRiddleHint] = useState<boolean>(false);
  const [masterEliminatedInStage, setMasterEliminatedInStage] = useState<{
    id: string;
    alias: string;
  } | null>(null);
  const [nowTs, setNowTs] = useState<number>(() => Date.now());

  const waypoints = getActiveWaypoints();
  const activeWaypoint = getActiveWaypoint();
  const activeClues = getActiveClues();
  const fieldIntel = activeWaypoint ? getActiveFieldIntel(activeWaypoint.id) : null;

  // Tick every second while inside a geofence so the Tier Bonus countdown stays live
  useEffect(() => {
    const timer = window.setInterval(() => setNowTs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Reset input digits & riddle state whenever the active waypoint changes
  useEffect(() => {
    setDigits(['', '', '', '']);
    setActiveSlot(0);
    setFeedback(null);
    setShowSignalHint(false);
    setRiddleAnswer('');
    setShowRiddleHint(false);
    setMasterEliminatedInStage(null);
  }, [activeWaypoint?.id]);

  if (!session || !activeWaypoint || !fieldIntel) return null;

  const isAlreadyUnlocked = session.unlockedClues.includes(activeWaypoint.clueId);
  const hasManualOverride = manualCheckInUnlockedIds.includes(activeWaypoint.id);
  const isGeofenceCleared =
    gps.isWithinGeofence || hasManualOverride || isAlreadyUnlocked;
  const isLockedByGeofence = !isGeofenceCleared;

  const isMysteryStory =
    MODE_CAPABILITIES[session.narrativeMode]?.category === 'mystery';
  const activeClueObj =
    activeClues.find((c) => c.id === activeWaypoint.clueId) ?? null;
  const isRiddleStop =
    isMysteryStory &&
    (!activeClueObj?.cipherFragment || activeClueObj.cipherFragment.isFinalPart);
  const isCodeVerified = codeVerifiedWaypointIds.includes(activeWaypoint.id);

  const enteredAt = waypointEnteredAt[activeWaypoint.id];
  const elapsedSecInZone = enteredAt
    ? Math.max(0, Math.floor((nowTs - enteredAt) / 1000))
    : 0;
  const manualSteps = waypointManualStepDowns[activeWaypoint.id] ?? 0;
  const tierStatus = computeEffectiveSolveTier(
    session.difficulty,
    elapsedSecInZone,
    manualSteps
  );
  const activeRiddle = getRiddleForClue(
    session.currentWaypointIndex,
    session.narrativeMode
  );

  const unlockedClueObj = newlyUnlockedClueId
    ? activeClues.find((c) => c.id === newlyUnlockedClueId) ?? null
    : null;
  const unlockedClueTier = unlockedClueObj
    ? clueSolveTiers[unlockedClueObj.id] ?? session.difficulty
    : session.difficulty;
  const trail = getTrailForMode(session.narrativeMode);
  const hydratedSuspects = getHydratedSuspects();
  const unlockedTargetSuspectId =
    unlockedClueObj?.targetEliminationRule.suspectIdsToEliminate[0];
  const unlockedTargetSuspect = unlockedTargetSuspectId
    ? hydratedSuspects.find((s) => s.id === unlockedTargetSuspectId)
    : undefined;
  const unlockedMasterIndirectClue = unlockedTargetSuspectId
    ? buildMasterSleuthIndirectClue(
        unlockedTargetSuspect,
        trail.suspectMeta[unlockedTargetSuspectId]
      )
    : null;

  const isEliminationStageActive = Boolean(pendingEliminationStage && isMysteryStory);
  const isPuzzleStageActive =
    !isEliminationStageActive &&
    isRiddleStop &&
    isCodeVerified &&
    !isAlreadyUnlocked;
  const showCipherSurface = !isEliminationStageActive && !isPuzzleStageActive;

  const elimClueObj = pendingEliminationStage
    ? activeClues.find((c) => c.id === pendingEliminationStage.clueId) ?? null
    : null;
  const elimTargetSuspectId =
    elimClueObj?.targetEliminationRule.suspectIdsToEliminate[0];
  const elimTargetSuspect = elimTargetSuspectId
    ? hydratedSuspects.find((s) => s.id === elimTargetSuspectId)
    : undefined;
  const elimTargetMeta = elimTargetSuspectId
    ? trail.suspectMeta[elimTargetSuspectId]
    : undefined;
  const elimIsMaster = pendingEliminationStage?.solvedTier === 'Master Sleuth';
  const elimMasterIndirectClue = elimTargetSuspectId
    ? buildMasterSleuthIndirectClue(elimTargetSuspect, elimTargetMeta)
    : null;
  const activeSuspectsForMaster = hydratedSuspects.filter(
    (s) => s.status === 'Active'
  );

  const handleRiddleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitRiddleAnswer(activeWaypoint.id, riddleAnswer);
    setFeedback({ ok: res.ok, message: res.message });
    if (res.ok) {
      setRiddleAnswer('');
      setShowRiddleHint(false);
    } else {
      setShowRiddleHint(true);
    }
  };

  const handleSetDigit = (idx: number, val: string) => {
    setFeedback(null);
    setDigits((prev) => {
      const copy = [...prev];
      copy[idx] = val;
      return copy;
    });
  };

  const handleClearDigits = () => {
    setDigits(['', '', '', '']);
    setActiveSlot(0);
    setFeedback(null);
  };

  const handleSubmit = () => {
    const code = digits.join('');
    const result = submitDeadDropCode(activeWaypoint.id, code);
    setFeedback({ ok: result.ok, message: result.message });
    if (result.ok) {
      setDigits(['', '', '', '']);
      setActiveSlot(0);
    }
  };

  const canRevealHint =
    session.difficulty !== 'Master Sleuth' ||
    session.selectedRole === 'Signal Specialist';

  const activeAccent = trail.accentHex ?? '#2DD4BF';

  return (
    <div className="h-full overflow-y-auto px-3 sm:px-5 py-3 sm:py-4 pb-8 bg-[#090D12]">
      <div className="max-w-3xl mx-auto flex flex-col gap-3.5">
        {/* Waypoint Selector Strip */}
        <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1">
          <div className="flex items-center gap-1.5">
            {waypoints.map((wp, idx) => {
              const cleared = session.unlockedClues.includes(wp.clueId);
              const selected = idx === session.currentWaypointIndex;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => selectWaypointIndex(idx)}
                  style={
                    selected
                      ? { backgroundColor: activeAccent, borderColor: activeAccent }
                      : undefined
                  }
                  className={`min-h-[42px] px-3 rounded-xl font-mono text-xs font-extrabold border transition whitespace-nowrap ${
                    selected
                      ? 'text-[#090D12] shadow-md'
                      : cleared
                      ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/60'
                      : 'bg-[#121922] text-slate-300 border-[#263547] hover:border-white/40'
                  }`}
                >
                  {cleared ? `✓ 0${idx + 1}` : `0${idx + 1}`}
                </button>
              );
            })}
          </div>

          <span className="font-mono text-xs font-bold text-slate-400 whitespace-nowrap">
            {session.unlockedClues.length}/{waypoints.length} DECRYPTED
          </span>
        </div>

        {/* Dual Verification Engine Switcher (Option A: AR / Option B: 2D Rotor) */}
        <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-[#121922] border border-[#263547]">
          <button
            type="button"
            onClick={() => setVerificationMode('ar')}
            style={
              verificationMode === 'ar'
                ? { backgroundColor: activeAccent }
                : undefined
            }
            className={`touch-target rounded-xl px-3 py-2 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition ${
              verificationMode === 'ar'
                ? 'text-[#090D12] shadow-md'
                : 'text-slate-200 hover:bg-[#090D12]/60'
            }`}
          >
            <Camera className="w-4 h-4 shrink-0" />
            <span>AR Reticle</span>
          </button>
          <button
            type="button"
            onClick={() => setVerificationMode('rotor')}
            style={
              verificationMode === 'rotor'
                ? { backgroundColor: activeAccent }
                : undefined
            }
            className={`touch-target rounded-xl px-3 py-2 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition ${
              verificationMode === 'rotor'
                ? 'text-[#090D12] shadow-md'
                : 'text-slate-200 hover:bg-[#090D12]/60'
            }`}
          >
            <Disc className="w-4 h-4 shrink-0" />
            <span>2D Safe Dial</span>
          </button>
        </div>

        {/* Geofence Lock Gate Banner when player is still outside the 15m/27m zone */}
        {isLockedByGeofence && (
          <div className="rounded-2xl bg-amber-500/12 border-2 border-amber-400 p-3.5 flex flex-col gap-3">
            <div className="flex items-start gap-2.5">
              <Lock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-extrabold text-amber-300 uppercase tracking-wide">
                  Geofence Lock Active — {formatDistance(gps.distanceToActiveWaypoint)} Away
                </h3>
                <p className="text-xs text-slate-200 mt-0.5 leading-relaxed">
                  Move within <strong>{gps.effectiveGeofenceRadius}m</strong> of{' '}
                  <strong>{activeWaypoint.name}</strong> to arm the 4-digit dead-drop verifier.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('map')}
                className="flex-1 touch-target px-3 rounded-xl bg-[#0F161D] border-2 border-[#2D4255] text-white font-bold text-xs uppercase flex items-center justify-center gap-1.5"
              >
                <MapPin className="w-4 h-4 text-[#2DD4BF]" />
                <span>Navigate on Map</span>
              </button>
              {gps.source === 'simulated' ? (
                <button
                  type="button"
                  onClick={teleportToActiveWaypoint}
                  className="flex-1 touch-target px-3 rounded-xl bg-[#2DD4BF] text-[#0F161D] font-extrabold text-xs uppercase flex items-center justify-center gap-1.5"
                >
                  <Target className="w-4 h-4" />
                  <span>Sim: Enter 15m Zone</span>
                </button>
              ) : (
                gps.isDriftFallbackActive && (
                  <button
                    type="button"
                    onClick={() => triggerManualDriftCheckIn(activeWaypoint.id)}
                    className="flex-1 touch-target px-3 rounded-xl bg-amber-400 text-[#0F161D] font-extrabold text-xs uppercase flex items-center justify-center gap-1.5"
                  >
                    <AlertTriangle className="w-4 h-4" />
                    <span>12m Drift Check-In</span>
                  </button>
                )
              )}
            </div>
          </div>
        )}

        {/* Monument Observation Target & Physical Plaque Reference */}
        <div className="rounded-3xl bg-[#121922] border border-[#263547] p-4 sm:p-5 shadow-xl shadow-black/40">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div
                className="font-mono text-[11px] font-bold uppercase tracking-wider"
                style={{ color: activeAccent }}
              >
                {fieldIntel.sectorCode}
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white mt-0.5 tracking-tight">
                {activeWaypoint.name}
              </h2>
            </div>
            {isAlreadyUnlocked && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/60 font-mono text-xs font-extrabold text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                CODE {activeWaypoint.deadDropCode}
              </span>
            )}
          </div>

          <p className="mt-2 text-sm text-slate-200 leading-relaxed">
            {activeWaypoint.targetDescription}
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowPlaqueReference((v) => !v)}
              className="min-h-[44px] px-3 rounded-xl bg-[#0F161D] border border-[#2DD4BF]/60 text-[#2DD4BF] font-bold text-xs flex items-center gap-1.5 hover:bg-[#2DD4BF]/10 transition"
            >
              <Eye className="w-4 h-4" />
              <span>
                {showPlaqueReference
                  ? 'Hide Monument Plaque'
                  : 'Inspect Physical Plaque'}
              </span>
            </button>

            {canRevealHint && (
              <button
                type="button"
                onClick={() => setShowSignalHint((v) => !v)}
                className="min-h-[44px] px-3 rounded-xl bg-[#0F161D] border border-amber-400/50 text-amber-300 font-bold text-xs flex items-center gap-1.5 hover:bg-amber-400/10 transition"
              >
                {session.selectedRole === 'Signal Specialist' ? (
                  <Radio className="w-4 h-4" />
                ) : (
                  <Lightbulb className="w-4 h-4" />
                )}
                <span>
                  {showSignalHint
                    ? 'Hide Cipher Hint'
                    : session.selectedRole === 'Signal Specialist'
                    ? 'Signal Specialist Scan'
                    : 'Field Hint'}
                </span>
              </button>
            )}
          </div>

          {showPlaqueReference && (
            <div className="mt-3 rounded-xl bg-[#0F161D] border-l-4 border-[#2DD4BF] p-3 font-mono text-xs text-slate-100 leading-relaxed">
              <div className="text-[10px] text-[#2DD4BF] font-extrabold uppercase mb-1">
                REAL-WORLD MONUMENT INSCRIPTION
              </div>
              “{fieldIntel.plaqueTranscription}”
            </div>
          )}

          {showSignalHint && (
            <div className="mt-2.5 rounded-xl bg-amber-500/10 border border-amber-400/50 p-2.5 font-mono text-xs text-amber-200">
              <strong>CIPHER ASSIST:</strong> {fieldIntel.signalHint}
            </div>
          )}
        </div>

        {/* Mode-Specific Interactive Mechanics (Chrono-Anomaly Slider / Reverse Heist Laser Hack) */}
        <ModeMechanicPanel
          mode={session.narrativeMode}
          waypoint={activeWaypoint}
          waypointIndex={session.currentWaypointIndex}
        />

        {/* Mystery Tour Step Sequence Indicator: Cipher -> (Puzzle) -> Eliminate -> AR Direction */}
        {isMysteryStory && (
          <div className="rounded-xl bg-[#16202A] border border-[#2D4255] px-3 py-2 flex items-center justify-between gap-2 flex-wrap font-mono text-[11px] font-extrabold">
            <span className="text-slate-400 uppercase">STEP:</span>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className={`px-2 py-0.5 rounded-md border ${
                  !showCipherSurface || isAlreadyUnlocked
                    ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-300'
                    : 'bg-[#2DD4BF]/15 border-[#2DD4BF] text-[#2DD4BF]'
                }`}
              >
                {!showCipherSurface || isAlreadyUnlocked ? '✓ ' : ''}1. Cipher
              </span>
              {session.difficulty !== 'Novice' && isRiddleStop && (
                <>
                  <span className="text-slate-500">→</span>
                  <span
                    className={`px-2 py-0.5 rounded-md border ${
                      isEliminationStageActive || isAlreadyUnlocked
                        ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-300'
                        : isPuzzleStageActive
                        ? 'bg-[#2DD4BF]/15 border-[#2DD4BF] text-[#2DD4BF]'
                        : 'bg-[#0F161D] border-[#2D4255] text-slate-400'
                    }`}
                  >
                    {isEliminationStageActive || isAlreadyUnlocked ? '✓ ' : ''}2. Puzzle
                  </span>
                </>
              )}
              <span className="text-slate-500">→</span>
              <span
                className={`px-2 py-0.5 rounded-md border ${
                  isEliminationStageActive
                    ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                    : isAlreadyUnlocked
                    ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-300'
                    : 'bg-[#0F161D] border-[#2D4255] text-slate-400'
                }`}
              >
                {isAlreadyUnlocked && !isEliminationStageActive ? '✓ ' : ''}
                {session.difficulty !== 'Novice' && isRiddleStop
                  ? '3. Eliminate'
                  : '2. Eliminate'}
              </span>
              <span className="text-slate-500">→</span>
              <span className="px-2 py-0.5 rounded-md border bg-[#0F161D] border-[#2D4255] text-slate-400">
                {session.difficulty !== 'Novice' && isRiddleStop
                  ? '4. AR Direction'
                  : '3. AR Direction'}
              </span>
            </div>
          </div>
        )}

        {/* Dynamic Difficulty Tier Timer Banner (hidden once we reach Elimination Stage) */}
        {isRiddleStop &&
          !isAlreadyUnlocked &&
          !isEliminationStageActive &&
          session.difficulty !== 'Novice' && (
          <div className="rounded-2xl bg-[#16202A] border-2 border-amber-400/60 p-3.5 flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono text-xs font-extrabold uppercase text-amber-300">
                <Clock className="w-4 h-4 shrink-0" />
                <span>
                  {tierStatus.effectiveTier} Tier · +{tierStatus.scorePoints} pts
                </span>
              </div>
              {enteredAt ? (
                tierStatus.secondsRemainingInTier !== null ? (
                  <span className="px-2.5 py-0.5 rounded-lg bg-[#0F161D] border border-amber-400/50 font-mono text-xs font-extrabold text-white">
                    {formatTierCountdown(tierStatus.secondsRemainingInTier)} →{' '}
                    {tierStatus.nextTier}
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-lg bg-emerald-950/70 border border-emerald-400/60 font-mono text-[11px] font-extrabold text-emerald-300">
                    NOVICE CASCADE ACTIVE (CODE ONLY)
                  </span>
                )
              ) : (
                <span className="font-mono text-[11px] text-slate-400">
                  Timer starts inside 15m zone
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-300">
                {tierStatus.effectiveTier === 'Master Sleuth'
                  ? 'Enter the 4-digit code & solve the riddle for an indirect suspect clue.'
                  : tierStatus.effectiveTier === 'Investigator'
                  ? 'Enter the 4-digit code & solve the riddle to reveal the cleared suspect.'
                  : 'Time expired — just enter the 4-digit code (or tap unlock below) to continue!'}
              </p>
              {enteredAt && tierStatus.canStepDownManually && (
                <button
                  type="button"
                  onClick={() => stepDownWaypointTier(activeWaypoint.id)}
                  className="min-h-[36px] px-2.5 rounded-lg bg-[#0F161D] border border-[#2D4255] hover:border-amber-400 text-amber-200 font-mono text-[11px] font-bold flex items-center gap-1 shrink-0 transition"
                >
                  <TrendingDown className="w-3.5 h-3.5" />
                  <span>Step Down to {tierStatus.nextTier}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* STAGE 2: Focused Riddle Challenge Card (Cipher is hidden while solving!) */}
        {isPuzzleStageActive && (
          <section className="rounded-2xl bg-[#16202A] border-2 border-[#2DD4BF] p-4 shadow-xl flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#2DD4BF] flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4" />
                <span>4-Digit Code Verified · Solve Riddle</span>
              </div>
              <span className="font-mono text-[11px] font-extrabold text-amber-300">
                {tierStatus.effectiveTier} (+{tierStatus.scorePoints} pts)
              </span>
            </div>

            <blockquote className="rounded-xl bg-[#0F161D] border-l-4 border-[#2DD4BF] p-3.5 text-sm sm:text-base font-bold text-white leading-relaxed">
              “{activeRiddle.prompt}”
            </blockquote>

            {tierStatus.effectiveTier === 'Novice' ? (
              <button
                type="button"
                onClick={() => {
                  const res = bypassRiddleOnNoviceCascade(activeWaypoint.id);
                  setFeedback({ ok: res.ok, message: res.message });
                }}
                className="touch-target h-12 rounded-xl bg-emerald-400 text-[#0F161D] font-extrabold text-xs uppercase tracking-wider"
              >
                Novice Cascade Ready — Unlock Clue Now (+150 pts)
              </button>
            ) : (
              <form onSubmit={handleRiddleSubmit} className="flex flex-col gap-2.5">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={riddleAnswer}
                    onChange={(e) => setRiddleAnswer(e.target.value)}
                    placeholder="Type your answer (e.g. a shoe)…"
                    className="flex-1 touch-target h-12 px-3.5 rounded-xl bg-[#0F161D] border-2 border-[#2D4255] focus:border-[#2DD4BF] focus:outline-none text-white font-bold text-sm"
                  />
                  <button
                    type="submit"
                    className="touch-target h-12 px-5 rounded-xl bg-[#2DD4BF] hover:bg-[#5EEAD4] text-[#0F161D] font-extrabold text-xs uppercase tracking-wider shrink-0 transition"
                  >
                    Submit Answer
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setShowRiddleHint((v) => !v)}
                    className="text-xs font-mono font-bold text-amber-300 hover:underline flex items-center gap-1"
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    <span>{showRiddleHint ? 'Hide Riddle Hint' : 'Need a Hint?'}</span>
                  </button>
                  <span className="text-[11px] font-mono text-slate-400">
                    {activeRiddle.displayAnswer.length} letters
                  </span>
                </div>

                {showRiddleHint && (
                  <div className="rounded-xl bg-amber-500/10 border border-amber-400/50 p-2.5 text-xs text-amber-200 font-mono">
                    <strong>HINT:</strong> {activeRiddle.hint} (Starts with “
                    {activeRiddle.displayAnswer[0].toUpperCase()}”)
                  </div>
                )}
              </form>
            )}
          </section>
        )}

        {/* STAGE 3: Focused Character Elimination Card (Cipher & Puzzle hidden -> then Activate AR!) */}
        {isEliminationStageActive && pendingEliminationStage && elimClueObj && (
          <section className="rounded-3xl bg-[#16202A] border-2 border-rose-400/80 p-5 shadow-2xl flex flex-col gap-4 animate-fade-slide-up">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="inline-flex items-center gap-2 font-mono text-xs font-extrabold uppercase tracking-wider text-rose-300">
                <UserX className="w-5 h-5" />
                <span>
                  {elimTargetSuspectId
                    ? elimIsMaster
                      ? 'Master Sleuth · Deduce & Eliminate Suspect'
                      : 'Character Eliminated from Suspect List'
                    : 'Final Evidence Recovered'}
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded-lg bg-[#0F161D] border border-emerald-400/60 font-mono text-[11px] font-extrabold text-emerald-300">
                {pendingEliminationStage.solvedTier} · +
                {TIER_SCORE_POINTS[pendingEliminationStage.solvedTier]} PTS
              </span>
            </div>

            {!elimIsMaster && elimTargetSuspect ? (
              <div className="rounded-2xl bg-[#0F161D] border border-rose-500/40 p-4 flex flex-col sm:flex-row items-center gap-4">
                <div className="relative w-24 h-24 rounded-2xl overflow-hidden border-2 border-rose-400/70 shrink-0 bg-[#16202A]">
                  {elimTargetMeta?.portraitImage && (
                    <img
                      src={elimTargetMeta.portraitImage}
                      alt={elimTargetSuspect.alias}
                      className="w-full h-full object-cover grayscale opacity-75"
                    />
                  )}
                  <div className="absolute inset-0 flex items-center justify-center bg-rose-950/45">
                    <span className="animate-stamp-slam px-2 py-0.5 rounded border-2 border-rose-400 bg-rose-950/90 font-mono text-[10px] font-extrabold text-rose-200 uppercase tracking-widest">
                      ELIMINATED
                    </span>
                  </div>
                </div>
                <div className="min-w-0 text-center sm:text-left">
                  <h3 className="text-xl font-extrabold text-white line-through decoration-rose-400">
                    {elimTargetSuspect.alias}
                  </h3>
                  <div className="font-mono text-xs text-rose-300 font-bold">
                    {elimTargetSuspect.title} — Cleared by Evidence
                  </div>
                  <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                    {elimClueObj.narrativeExcerpt}
                  </p>
                </div>
              </div>
            ) : elimIsMaster && elimTargetSuspectId ? (
              <div className="flex flex-col gap-3">
                <div className="rounded-2xl bg-[#0F161D] border-l-4 border-amber-400 p-3.5 text-sm text-slate-100 leading-relaxed">
                  {elimMasterIndirectClue}
                </div>
                <div className="font-mono text-[11px] font-bold text-slate-300 uppercase">
                  {masterEliminatedInStage
                    ? '✓ Suspect eliminated — activate AR below for your next direction!'
                    : 'Tap the matching suspect below to eliminate them:'}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                  {activeSuspectsForMaster.map((s) => {
                    const meta = trail.suspectMeta[s.id];
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          toggleSuspectElimination(s.id);
                          setMasterEliminatedInStage({ id: s.id, alias: s.alias });
                        }}
                        className="touch-target text-left rounded-xl p-2.5 bg-[#0F161D] border border-[#2D4255] hover:border-rose-400 transition"
                      >
                        <div className="font-extrabold text-xs text-white">{s.alias}</div>
                        <div className="text-[11px] text-slate-400">{s.title}</div>
                        {meta?.knownTraits?.[0] && (
                          <div className="mt-1 font-mono text-[10px] text-[#2DD4BF]">
                            Trait: {meta.knownTraits[0]}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-[#0F161D] border border-emerald-400/50 p-4 text-sm text-slate-100 leading-relaxed">
                {elimClueObj.narrativeExcerpt}
              </div>
            )}

            <button
              type="button"
              disabled={
                elimIsMaster && Boolean(elimTargetSuspectId) && !masterEliminatedInStage
              }
              onClick={() => {
                const chosenId = masterEliminatedInStage?.id ?? elimTargetSuspectId;
                setMasterEliminatedInStage(null);
                launchArFromEliminationStage(chosenId);
              }}
              className="touch-target h-14 rounded-2xl bg-[#2DD4BF] disabled:bg-slate-700 disabled:text-slate-400 hover:bg-[#5EEAD4] text-[#0F161D] font-extrabold text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-xl shadow-[#2DD4BF]/25 transition"
            >
              <Sparkles className="w-5 h-5" />
              <span>
                {elimIsMaster && Boolean(elimTargetSuspectId) && !masterEliminatedInStage
                  ? 'Eliminate a Suspect Above to Activate AR'
                  : 'Activate AR Character for Next Clue Direction →'}
              </span>
            </button>
          </section>
        )}

        {/* Newly Decrypted Clue Victory Banner */}
        {unlockedClueObj && (
          <div className="rounded-2xl bg-emerald-950/75 border-2 border-emerald-400 p-4 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 text-emerald-300 font-mono text-xs font-extrabold uppercase tracking-wider flex-wrap">
                <ShieldCheck className="w-5 h-5" />
                <span>
                  CLUE UNLOCKED · {unlockedClueTier.toUpperCase()} (+
                  {TIER_SCORE_POINTS[unlockedClueTier]} PTS)
                </span>
              </div>
              <button
                type="button"
                onClick={dismissNewlyUnlockedClue}
                className="text-xs font-mono text-slate-300 hover:text-white px-2 py-1"
              >
                DISMISS
              </button>
            </div>
            <h3 className="mt-1.5 text-lg font-extrabold text-white">
              {unlockedClueObj.title}
            </h3>
            <p className="mt-1.5 text-sm text-slate-200 leading-relaxed">
              {unlockedClueTier === 'Master Sleuth' && unlockedMasterIndirectClue
                ? unlockedMasterIndirectClue
                : unlockedClueObj.narrativeExcerpt}
            </p>
            <div className="mt-2.5 rounded-lg bg-[#0F161D]/90 border border-emerald-500/40 px-3 py-2 font-mono text-xs text-emerald-200">
              <strong>
                {unlockedClueTier === 'Master Sleuth' && unlockedMasterIndirectClue
                  ? 'MASTER DEDUCTION:'
                  : 'ELIMINATION RULE:'}
              </strong>{' '}
              {unlockedClueTier === 'Master Sleuth' && unlockedMasterIndirectClue
                ? 'Cross-check suspect traits on the Suspect Board and eliminate them manually.'
                : unlockedClueObj.targetEliminationRule.attributeToClear}
            </div>

            {unlockedClueObj.evidenceType === 'Audio' &&
              getActiveFieldIntel(unlockedClueObj.waypointId)?.audioMorseText && (
                <button
                  type="button"
                  onClick={() =>
                    playMorseSnippet(
                      getActiveFieldIntel(unlockedClueObj.waypointId)!.audioMorseText!
                    )
                  }
                  className="mt-2.5 min-h-[44px] w-full rounded-xl bg-[#0F161D] border border-[#2DD4BF] text-[#2DD4BF] font-mono text-xs font-bold flex items-center justify-center gap-2"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>Replay Intercepted Wireless Morse Burst</span>
                </button>
              )}

            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {unlockedClueTier !== 'Master Sleuth' &&
                unlockedClueObj.targetEliminationRule.suspectIdsToEliminate.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    applyClueEliminationRule(unlockedClueObj.id);
                    dismissNewlyUnlockedClue();
                    setActiveTab('suspects');
                  }}
                  className="touch-target rounded-xl bg-emerald-400 text-[#0F161D] font-extrabold text-xs uppercase tracking-wider px-3"
                >
                  Apply Rule & Open Suspect Board →
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  dismissNewlyUnlockedClue();
                  setActiveTab(
                    session.unlockedClues.length >= waypoints.length
                      ? 'suspects'
                      : 'map'
                  );
                }}
                className="touch-target rounded-xl bg-[#0F161D] border-2 border-[#2DD4BF] text-[#2DD4BF] font-extrabold text-xs uppercase tracking-wider px-3"
              >
                {session.unlockedClues.length >= waypoints.length
                  ? 'All Clues Found — Open Suspects'
                  : 'Proceed to Next Waypoint'}
              </button>
            </div>
          </div>
        )}

        {/* Verification Error / Status Feedback */}
        {feedback && !unlockedClueObj && (
          <div
            role="status"
            className={`rounded-xl px-3.5 py-2.5 border-2 font-mono text-xs font-bold ${
              feedback.ok
                ? 'bg-emerald-500/15 border-emerald-400 text-emerald-200'
                : 'bg-rose-500/15 border-rose-400 text-rose-200'
            }`}
          >
            {feedback.message}
          </div>
        )}

        {/* STAGE 1: Active Verification Engine Surface (Hidden while solving Puzzle or Eliminating Character) */}
        {showCipherSurface && (verificationMode === 'ar' ? (
          <Suspense
            fallback={
              <div className="h-[300px] rounded-2xl bg-[#16202A] border-2 border-[#2DD4BF]/50 flex items-center justify-center font-mono text-xs font-extrabold text-[#2DD4BF] uppercase tracking-wider">
                Initializing Three.js AR Compass Reticle...
              </div>
            }
          >
            <ArCompassOverlay
              targetBearing={fieldIntel.compassBearingTarget}
              waypointName={activeWaypoint.name}
              sectorCode={fieldIntel.sectorCode}
              digits={digits}
              activeSlot={activeSlot}
              onSelectSlot={setActiveSlot}
              onSetDigit={handleSetDigit}
              onClearDigits={handleClearDigits}
              onSubmit={handleSubmit}
              onSwitchToRotor={() => setVerificationMode('rotor')}
              isLockedByGeofence={isLockedByGeofence}
            />
          </Suspense>
        ) : (
          <TactileRotorDial
            narrativeMode={session.narrativeMode}
            digits={digits}
            activeSlot={activeSlot}
            onSelectSlot={setActiveSlot}
            onSetDigit={handleSetDigit}
            onClearDigits={handleClearDigits}
            onSubmit={handleSubmit}
            isLockedByGeofence={isLockedByGeofence}
          />
        ))}
      </div>
    </div>
  );
};
