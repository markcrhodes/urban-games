import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Compass,
  Navigation,
  RotateCcw,
  Sparkles,
  UserCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getTrailForMode } from '../data/trails';
import { useGameStore } from '../store/useGameStore';
import {
  calculateBearingDegrees,
  formatCompassCardinal,
  formatDistance,
  haversineDistanceMeters,
} from '../utils/geo';
import { TIER_SCORE_POINTS } from '../utils/tierTimerEngine';
import { AnimatedArCharacter } from './AnimatedArCharacter';

export const ArCharacterEncounterModal: React.FC = () => {
  const session = useGameStore((s) => s.session);
  const pendingArEncounter = useGameStore((s) => s.pendingArEncounter);
  const gps = useGameStore((s) => s.gps);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const getActiveWaypoints = useGameStore((s) => s.getActiveWaypoints);
  const getActiveClues = useGameStore((s) => s.getActiveClues);
  const getHydratedSuspects = useGameStore((s) => s.getHydratedSuspects);
  const dismissArEncounter = useGameStore((s) => s.dismissArEncounter);
  const dismissNewlyUnlockedClue = useGameStore((s) => s.dismissNewlyUnlockedClue);
  const applyClueEliminationRule = useGameStore((s) => s.applyClueEliminationRule);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [cameraState, setCameraState] = useState<'starting' | 'live' | 'fallback'>(
    'starting'
  );
  const [voiceActive, setVoiceActive] = useState(false);
  const [typedChars, setTypedChars] = useState(0);
  const [speechRunId, setSpeechRunId] = useState(0);
  const [deviceHeading, setDeviceHeading] = useState<number | null>(null);
  const [parallax, setParallax] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Start rear AR camera stream on mount, cleanly falling back to street-scene AR backdrop
  useEffect(() => {
    if (!pendingArEncounter) return;
    let activeStream: MediaStream | null = null;
    let cancelled = false;

    const startCam = async () => {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setCameraState('fallback');
        return;
      }
      try {
        activeStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (cancelled) {
          activeStream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = activeStream;
          void videoRef.current.play().catch(() => {});
        }
        setCameraState('live');
      } catch {
        if (!cancelled) setCameraState('fallback');
      }
    };

    void startCam();
    return () => {
      cancelled = true;
      if (activeStream) {
        activeStream.getTracks().forEach((t) => t.stop());
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [pendingArEncounter]);

  // Listen to device orientation so the standing AR character shifts naturally with phone movement
  useEffect(() => {
    if (!pendingArEncounter || typeof window === 'undefined') return;
    const onOrientation = (ev: DeviceOrientationEvent) => {
      const webkitHeading = (ev as DeviceOrientationEvent & { webkitCompassHeading?: number })
        .webkitCompassHeading;
      if (typeof webkitHeading === 'number' && !Number.isNaN(webkitHeading)) {
        setDeviceHeading(webkitHeading);
      } else if (typeof ev.alpha === 'number') {
        setDeviceHeading((360 - ev.alpha) % 360);
      }

      const gamma = typeof ev.gamma === 'number' ? ev.gamma : 0; // left/right tilt
      const beta = typeof ev.beta === 'number' ? ev.beta - 65 : 0; // upright hold ~65deg
      const clampX = Math.max(-22, Math.min(22, -gamma * 0.55));
      const clampY = Math.max(-14, Math.min(14, -beta * 0.35));
      setParallax({ x: clampX, y: clampY });
    };

    window.addEventListener('deviceorientation', onOrientation);
    return () => window.removeEventListener('deviceorientation', onOrientation);
  }, [pendingArEncounter]);

  const trail = session ? getTrailForMode(session.narrativeMode) : null;
  const waypoints = session ? getActiveWaypoints() : [];
  const clues = session ? getActiveClues() : [];
  const suspects = session ? getHydratedSuspects() : [];

  const currentWp =
    pendingArEncounter && waypoints[pendingArEncounter.waypointIndex]
      ? waypoints[pendingArEncounter.waypointIndex]
      : null;
  const clue = pendingArEncounter
    ? clues.find((c) => c.id === pendingArEncounter.clueId) ?? null
    : null;

  // Next locked waypoint for compass direction & distance
  const nextLockedIdx = session
    ? waypoints.findIndex((w) => !session.unlockedClues.includes(w.clueId))
    : -1;
  const nextWp = nextLockedIdx !== -1 ? waypoints[nextLockedIdx] : null;

  const bearingToNext =
    currentWp && nextWp
      ? Math.round(calculateBearingDegrees(currentWp.coordinates, nextWp.coordinates))
      : null;
  const relativeArrowRotation =
    bearingToNext !== null
      ? deviceHeading !== null
        ? (bearingToNext - deviceHeading + 360) % 360
        : bearingToNext
      : 0;
  const cardinalToNext =
    bearingToNext !== null ? formatCompassCardinal(bearingToNext) : null;
  const distanceToNext =
    currentWp && nextWp
      ? haversineDistanceMeters(currentWp.coordinates, nextWp.coordinates)
      : null;

  // Always show the EXACT eliminated character standing in AR!
  const eliminatedId =
    pendingArEncounter?.eliminatedSuspectId ??
    clue?.targetEliminationRule.suspectIdsToEliminate[0];
  const eliminatedSuspect = eliminatedId
    ? suspects.find((s) => s.id === eliminatedId)
    : undefined;
  const fallbackSuspect =
    suspects.find((s) => s.status === 'Eliminated') ??
    (pendingArEncounter
      ? suspects[(pendingArEncounter.waypointIndex + 1) % Math.max(1, suspects.length)]
      : undefined) ??
    suspects[0];
  const characterSuspect = eliminatedSuspect ?? fallbackSuspect;

  const characterName = characterSuspect?.alias ?? 'Cleared Witness';
  const characterTitle = characterSuspect?.title ?? trail?.districtName ?? '';
  const accentHex = trail?.accentHex ?? '#2DD4BF';
  const nextLandmarkShort = nextWp ? nextWp.name.split('(')[0].trim() : null;

  // First-person dialogue from the eliminated character standing in front of the player
  const characterDialogue =
    !pendingArEncounter || !currentWp || !clue
      ? ''
      : nextWp
      ? `I’m relieved you cleared my name! Before I left the area, I saw a lead heading ${cardinalToNext} — walk ${formatDistance(
          distanceToNext ?? 0
        )} (${bearingToNext}°) toward ${nextLandmarkShort} for your next clue.`
      : `You’ve cleared my name and uncovered every single clue on the trail! Head straight to the Suspect Board now and unmask the real culprit.`;

  // Auto-start animated speech & live typewriter whenever the AR character appears or replays
  useEffect(() => {
    if (!characterDialogue) return;
    setTypedChars(0);
    let current = 0;
    const typeTimer = window.setInterval(() => {
      current += 2;
      if (current >= characterDialogue.length) {
        setTypedChars(characterDialogue.length);
        window.clearInterval(typeTimer);
      } else {
        setTypedChars(current);
      }
    }, 34);

    if (
      soundEnabled &&
      typeof window !== 'undefined' &&
      'speechSynthesis' in window
    ) {
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(characterDialogue);
        utterance.rate = 0.98;
        utterance.onstart = () => setVoiceActive(true);
        utterance.onend = () => setVoiceActive(false);
        utterance.onerror = () => setVoiceActive(false);
        setVoiceActive(true);
        window.speechSynthesis.speak(utterance);
      } catch {
        setVoiceActive(false);
      }
    }

    return () => {
      window.clearInterval(typeTimer);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setVoiceActive(false);
    };
  }, [characterDialogue, soundEnabled, speechRunId]);

  if (!session || !pendingArEncounter || !trail || !currentWp || !clue) return null;

  const isTyping = typedChars < characterDialogue.length;
  const isTalking = isTyping || voiceActive;
  const visibleDialogue = characterDialogue.slice(0, typedChars);

  const hadPuzzleStep = session.difficulty !== 'Novice';

  const handleReplaySpeech = () => {
    setSpeechRunId((n) => n + 1);
  };

  const handleToggleVoice = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (voiceActive) {
      window.speechSynthesis.cancel();
      setVoiceActive(false);
      return;
    }
    handleReplaySpeech();
  };

  const handleContinue = () => {
    if (
      pendingArEncounter.solvedTier !== 'Master Sleuth' &&
      clue.targetEliminationRule.suspectIdsToEliminate.length > 0
    ) {
      applyClueEliminationRule(clue.id);
    }
    dismissArEncounter();
    dismissNewlyUnlockedClue();
    setActiveTab(nextWp ? 'map' : 'suspects');
  };

  return (
    <div
      className="fixed inset-0 z-[1150] bg-[#080D12] flex flex-col text-white overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="AR Eliminated Character Encounter"
    >
      {/* Live Rear Camera Feed (User holds up phone and sees the street behind the character) */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <video
          ref={videoRef}
          playsInline
          autoPlay
          muted
          className={`w-full h-full object-cover transition-opacity duration-500 ${
            cameraState === 'live' ? 'opacity-100' : 'opacity-0'
          }`}
        />
        {cameraState !== 'live' && trail.coverImage && (
          <img
            src={trail.coverImage}
            alt=""
            className="w-full h-full object-cover opacity-45 scale-105 blur-[1px]"
          />
        )}
        {/* Subtle edge vignette so HUD & speech remain readable in bright outdoor light */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-transparent to-black/90 pointer-events-none" />
      </div>

      {/* Top HUD: Step Progress + Live Camera Status */}
      <div className="relative z-20 px-3 pt-3 pb-1">
        <div className="max-w-xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap font-mono text-[10px] font-extrabold uppercase">
            <span className="px-2 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/70 text-emerald-300 flex items-center gap-1 backdrop-blur-sm">
              <Check className="w-3 h-3" />
              Cipher
            </span>
            {hadPuzzleStep && (
              <span className="px-2 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/70 text-emerald-300 flex items-center gap-1 backdrop-blur-sm">
                <Check className="w-3 h-3" />
                Puzzle
              </span>
            )}
            <span className="px-2 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/70 text-emerald-300 flex items-center gap-1 backdrop-blur-sm">
              <Check className="w-3 h-3" />
              Cleared
            </span>
            <span
              className="px-2 py-1 rounded-lg border font-extrabold flex items-center gap-1 backdrop-blur-sm"
              style={{
                backgroundColor: `${accentHex}30`,
                borderColor: accentHex,
                color: accentHex,
              }}
            >
              <Sparkles className="w-3 h-3" />
              AR Live
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {soundEnabled && (
              <button
                type="button"
                onClick={handleToggleVoice}
                aria-label={voiceActive ? 'Stop voice' : 'Hear character speak'}
                className="w-10 h-10 rounded-xl bg-black/65 backdrop-blur-sm border border-white/25 flex items-center justify-center text-[#2DD4BF]"
              >
                {voiceActive ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => dismissArEncounter()}
              aria-label="Close AR view"
              className="w-10 h-10 rounded-xl bg-black/65 backdrop-blur-sm border border-white/25 flex items-center justify-center text-slate-200"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Hold Up Camera AR Status Pill */}
        <div className="max-w-xl mx-auto mt-2 flex justify-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/65 backdrop-blur-md border border-[#2DD4BF]/60 font-mono text-[10px] font-extrabold text-[#2DD4BF] uppercase tracking-wider">
            <Camera className="w-3.5 h-3.5" />
            <span>
              {cameraState === 'live'
                ? `HOLD UP PHONE · AR CHARACTER ANCHORED (${Math.round(
                    gps.distanceToActiveWaypoint
                  )}m)`
                : 'AR PROJECTION ACTIVE · POINT CAMERA FORWARD'}
            </span>
          </div>
        </div>
      </div>

      {/* Center Stage: Augmented Eliminated Character Standing on a 3D Ground Plane */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-end pb-2 px-4 pointer-events-none">
        <div
          className="relative flex flex-col items-center transition-transform duration-150 ease-out"
          style={{
            transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0)`,
          }}
        >
          {/* Floating Cleared Nameplate above character */}
          <div className="mb-2 px-3 py-1 rounded-full bg-black/75 backdrop-blur-md border border-emerald-400/70 flex items-center gap-1.5 shadow-lg">
            <UserCheck className="w-3.5 h-3.5 text-emerald-300" />
            <span className="font-extrabold text-xs text-white">{characterName}</span>
            <span className="font-mono text-[10px] font-bold text-emerald-300 uppercase">
              · CLEARED
            </span>
          </div>

          {/* Standing Animated & Talking AR Character + Floating AR Direction Beacon */}
          <div className="relative flex items-end justify-center">
            <AnimatedArCharacter
              characterId={characterSuspect?.id ?? 'witness'}
              characterName={characterName}
              accentHex={accentHex}
              isTalking={isTalking}
              pointRight={relativeArrowRotation <= 180}
            />

            {/* Floating 3D AR Compass Arrow right beside the character */}
            {nextWp && bearingToNext !== null && (
              <div
                className="absolute -right-4 sm:-right-10 bottom-20 w-16 h-16 rounded-2xl bg-black/80 backdrop-blur-md border-2 flex flex-col items-center justify-center shadow-2xl"
                style={{
                  borderColor: accentHex,
                  boxShadow: `0 0 22px ${accentHex}66`,
                }}
              >
                <Navigation
                  className="w-7 h-7 transition-transform duration-200"
                  style={{
                    color: accentHex,
                    transform: `rotate(${Math.round(relativeArrowRotation)}deg)`,
                  }}
                />
                <span className="font-mono text-[10px] font-extrabold text-white mt-0.5">
                  {cardinalToNext}
                </span>
              </div>
            )}
          </div>

          {/* 3D Perspective AR Ground Plane Anchor Ring & Shadow */}
          <div className="relative -mt-4 w-56 sm:w-64 h-10 flex items-center justify-center">
            <div
              className="w-full h-full rounded-[100%] border-2 opacity-85"
              style={{
                borderColor: accentHex,
                background: `radial-gradient(ellipse at center, ${accentHex}44 0%, rgba(0,0,0,0.65) 58%, transparent 78%)`,
                transform: 'perspective(180px) rotateX(68deg)',
                boxShadow: `0 0 26px ${accentHex}80`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Bottom Speech Bubble & Next Clue Compass Bar */}
      <div className="relative z-20 px-3 pb-4 pt-1">
        <div className="max-w-xl mx-auto rounded-3xl bg-[#0F161D]/92 backdrop-blur-md border-2 border-[#2DD4BF]/80 p-4 shadow-2xl flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-[#2DD4BF] flex items-center gap-1.5">
              <span>
                {characterName} ({characterTitle})
              </span>
              {isTalking && (
                <span className="px-1.5 py-0.5 rounded bg-[#2DD4BF]/20 text-[9px] text-[#2DD4BF] animate-pulse">
                  SPEAKING
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReplaySpeech}
                className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-slate-300 hover:text-[#2DD4BF] transition"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Replay</span>
              </button>
              <span className="font-mono text-[10px] font-extrabold text-amber-300">
                +{TIER_SCORE_POINTS[pendingArEncounter.solvedTier]} PTS
              </span>
            </div>
          </div>

          <p className="text-sm text-white leading-relaxed font-medium min-h-[42px]">
            “{visibleDialogue}
            {isTyping && <span className="inline-block w-1.5 h-4 ml-0.5 bg-[#2DD4BF] align-middle animate-pulse" />}
            ”
          </p>

          {/* Compact Next-Clue Direction Strip */}
          <div className="rounded-2xl bg-[#16202A] border border-[#2D4255] px-3 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {bearingToNext !== null ? (
                <Navigation
                  className="w-5 h-5 shrink-0"
                  style={{
                    color: accentHex,
                    transform: `rotate(${Math.round(relativeArrowRotation)}deg)`,
                  }}
                />
              ) : (
                <Compass className="w-5 h-5 shrink-0 text-[#2DD4BF]" />
              )}
              <div className="min-w-0">
                <div className="font-mono text-[10px] font-extrabold uppercase text-amber-300">
                  {nextWp ? 'NEXT CLUE DIRECTION' : 'ALL CLUES UNLOCKED'}
                </div>
                <div className="text-xs font-bold text-white truncate">
                  {nextWp
                    ? `${formatDistance(distanceToNext ?? 0)} ${cardinalToNext} (${bearingToNext}°) → ${nextLandmarkShort}`
                    : 'Open the Suspect Board to unmask the culprit'}
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleContinue}
            className="touch-target w-full h-13 px-4 rounded-xl bg-[#2DD4BF] hover:bg-[#5EEAD4] text-[#0F161D] font-extrabold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition"
          >
            <Navigation className="w-4 h-4" />
            <span>
              {nextWp ? 'Follow Directions on Radar →' : 'Open Suspect Board →'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
