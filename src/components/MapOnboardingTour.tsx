import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  Clapperboard,
  Crosshair,
  FileSearch,
  Layers,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  QrCode,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { playDetentTick, playGeofenceLock } from '../utils/tactileFeedback';

interface TourStep {
  targetId: string;
  title: string;
  description: string;
  badge: string;
  accent: string;
  icon: React.ReactNode;
}

const TOUR_STEPS: TourStep[] = [
  {
    targetId: 'map-target-pill',
    title: 'Your Active Clue Stop',
    description:
      'Shows your current landmark, live distance, and compass arrow. Tap it anytime for Google Maps walking directions or to view the full trail.',
    badge: 'TOP BAR',
    accent: '#FACC15',
    icon: <MapPin className="w-5 h-5" />,
  },
  {
    targetId: 'map-recenter',
    title: 'Center on My GPS',
    description:
      'Lost your spot while exploring? Tap this button to snap the map straight back to your live street position.',
    badge: 'MAP CONTROL',
    accent: '#22D3EE',
    icon: <LocateFixed className="w-5 h-5" />,
  },
  {
    targetId: 'map-layers',
    title: 'Map Layers & Demo Sim',
    description:
      'Open this panel to toggle Tour Landmarks, switch Satellite view, jump between stops, or test indoors with Demo Sim.',
    badge: 'MAP TOOLS',
    accent: '#22D3EE',
    icon: <Layers className="w-5 h-5" />,
  },
  {
    targetId: 'hud-director',
    title: 'Director Mode Movie',
    description:
      'Capture quick photos and clips at key landmarks — Urban Games automatically edits them into your squad’s Journey Movie!',
    badge: 'TOP HUD',
    accent: '#FACC15',
    icon: <Clapperboard className="w-5 h-5" />,
  },
  {
    targetId: 'hud-qr',
    title: 'Invite Friends by QR',
    description:
      'Flash your team QR code so friends can scan and join your live walk. Clues, notes, and suspects stay synced across every phone.',
    badge: 'SQUAD SYNC',
    accent: '#22D3EE',
    icon: <QrCode className="w-5 h-5" />,
  },
  {
    targetId: 'nav-map',
    title: 'Live Radar Map',
    description:
      'Your main walking radar! Return here anytime from Clues or Suspects to follow your GPS route and see nearby landmarks.',
    badge: 'BOTTOM TAB',
    accent: '#22D3EE',
    icon: <MapIcon className="w-5 h-5" />,
  },
  {
    targetId: 'nav-verify',
    title: 'Crack the Clue Lock',
    description:
      'Once you walk within 15m of a landmark, tap Verify to spin the 2D safe dial or sight the monument with your AR camera.',
    badge: 'BOTTOM TAB',
    accent: '#22C55E',
    icon: <Crosshair className="w-5 h-5" />,
  },
  {
    targetId: 'nav-evidence',
    title: 'Your Clue Vault',
    description:
      'Re-read every unlocked clue, replay audio intercepts, and tap Track on any locked stop to guide you right back to it.',
    badge: 'BOTTOM TAB',
    accent: '#FACC15',
    icon: <FileSearch className="w-5 h-5" />,
  },
  {
    targetId: 'nav-suspects',
    title: 'Live Suspect Board',
    description:
      'Cross off innocent suspects with your team as clues roll in — then hit Accuse when you’re ready to solve the mystery!',
    badge: 'BOTTOM TAB',
    accent: '#F97316',
    icon: <Users className="w-5 h-5" />,
  },
];

const PROMPT_DURATION_MS = 7000;
const MERGE_DURATION_MS = 560;
const FLASH_DURATION_MS = 1100;

interface MapOnboardingTourProps {
  onComplete: () => void;
}

export const MapOnboardingTour: React.FC<MapOnboardingTourProps> = ({
  onComplete,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [phase, setPhase] = useState<'showing' | 'merging' | 'flashing'>('showing');
  const [progressPct, setProgressPct] = useState(0);
  const [mergeDelta, setMergeDelta] = useState<{ dx: number; dy: number }>({
    dx: 0,
    dy: 0,
  });

  const cardRef = useRef<HTMLDivElement | null>(null);
  const activeTargetElRef = useRef<HTMLElement | null>(null);

  const step = TOUR_STEPS[stepIdx];

  const clearAllTargetClasses = useCallback(() => {
    if (typeof document === 'undefined') return;
    document
      .querySelectorAll('.ug-tour-spotlight, .ug-tour-flash')
      .forEach((el) => {
        el.classList.remove('ug-tour-spotlight', 'ug-tour-flash');
      });
    activeTargetElRef.current = null;
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearAllTargetClasses();
    };
  }, [clearAllTargetClasses]);

  const startMergeIntoTarget = useCallback(() => {
    const targetEl = document.querySelector(
      `[data-tour-target="${step.targetId}"]`
    ) as HTMLElement | null;
    const cardEl = cardRef.current;

    if (targetEl && cardEl) {
      const targetRect = targetEl.getBoundingClientRect();
      const cardRect = cardEl.getBoundingClientRect();
      const dx =
        targetRect.left +
        targetRect.width / 2 -
        (cardRect.left + cardRect.width / 2);
      const dy =
        targetRect.top +
        targetRect.height / 2 -
        (cardRect.top + cardRect.height / 2);
      setMergeDelta({ dx, dy });
    } else {
      setMergeDelta({ dx: 0, dy: 0 });
    }

    setPhase('merging');
  }, [step.targetId]);

  // Phase 1: Showing for 7 seconds with live countdown & target spotlight
  useEffect(() => {
    if (phase !== 'showing') return;

    clearAllTargetClasses();
    const targetEl = document.querySelector(
      `[data-tour-target="${step.targetId}"]`
    ) as HTMLElement | null;
    if (targetEl) {
      targetEl.classList.add('ug-tour-spotlight');
      activeTargetElRef.current = targetEl;
    }

    setProgressPct(0);
    const startAt = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startAt;
      const pct = Math.min(100, (elapsed / PROMPT_DURATION_MS) * 100);
      setProgressPct(pct);

      if (elapsed >= PROMPT_DURATION_MS) {
        startMergeIntoTarget();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase, stepIdx, step.targetId, clearAllTargetClasses, startMergeIntoTarget]);

  // Phase 2: Merging — card flies & shrinks directly into the target button
  useEffect(() => {
    if (phase !== 'merging') return;
    const timer = window.setTimeout(() => {
      const targetEl = document.querySelector(
        `[data-tour-target="${step.targetId}"]`
      ) as HTMLElement | null;
      if (targetEl) {
        targetEl.classList.remove('ug-tour-spotlight');
        targetEl.classList.add('ug-tour-flash');
        activeTargetElRef.current = targetEl;
      }
      playDetentTick();
      setPhase('flashing');
    }, MERGE_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [phase, step.targetId]);

  // Phase 3: Flashing — target button flashes like Director Mode, then advance
  useEffect(() => {
    if (phase !== 'flashing') return;
    const timer = window.setTimeout(() => {
      clearAllTargetClasses();
      if (stepIdx < TOUR_STEPS.length - 1) {
        setStepIdx((prev) => prev + 1);
        setMergeDelta({ dx: 0, dy: 0 });
        setPhase('showing');
      } else {
        playGeofenceLock();
        onComplete();
      }
    }, FLASH_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [phase, stepIdx, clearAllTargetClasses, onComplete]);

  const handleSkip = () => {
    clearAllTargetClasses();
    playDetentTick();
    onComplete();
  };

  const handleNextNow = () => {
    if (phase !== 'showing') return;
    playDetentTick();
    startMergeIntoTarget();
  };

  const secondsLeft = Math.max(
    1,
    Math.ceil(((100 - progressPct) / 100) * (PROMPT_DURATION_MS / 1000))
  );

  // Hide the card while the target button is in its post-merge flash state
  if (phase === 'flashing') {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-0 z-[900] flex items-center justify-center px-4"
    >
      <div
        ref={cardRef}
        style={
          phase === 'merging'
            ? {
                transform: `translate(${mergeDelta.dx}px, ${mergeDelta.dy}px) scale(0.14)`,
                opacity: 0,
                transition: `transform ${MERGE_DURATION_MS}ms cubic-bezier(0.4, 0, 0.2, 1), opacity ${MERGE_DURATION_MS}ms ease-in`,
              }
            : {
                transform: 'translate(0px, 0px) scale(1)',
                opacity: 1,
                transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease-out',
              }
        }
        className="pointer-events-auto ug-comic-card w-full max-w-sm rounded-3xl overflow-hidden"
      >
        {/* Top Progress Bar (drains over 7 seconds) */}
        <div className="h-2 w-full bg-[#0B1120]/15">
          <div
            className="h-full transition-[width] duration-75"
            style={{
              width: `${progressPct}%`,
              backgroundColor: step.accent,
            }}
          />
        </div>

        <div className="p-4 sm:p-5">
          {/* Header Row: Step Counter + Badge + Skip */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="w-9 h-9 rounded-xl border-2 border-[#0B1120] shadow-[2px_2px_0_0_#0B1120] flex items-center justify-center text-[#0B1120] shrink-0"
                style={{ backgroundColor: step.accent }}
              >
                {step.icon}
              </span>
              <div>
                <div className="flex items-center gap-1.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#0284C7]">
                  <Sparkles className="w-3 h-3 text-[#F59E0B]" />
                  <span>
                    MAP GUIDE {stepIdx + 1}/{TOUR_STEPS.length} · {step.badge}
                  </span>
                </div>
                <h3 className="font-display text-lg font-bold text-[#0B1120] leading-tight">
                  {step.title}
                </h3>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSkip}
              aria-label="Skip map guide"
              className="w-8 h-8 rounded-xl bg-[#0B1120]/10 hover:bg-[#0B1120]/20 text-[#0B1120] flex items-center justify-center shrink-0 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="mt-2.5 text-xs sm:text-sm font-semibold text-[#334155] leading-relaxed">
            {step.description}
          </p>

          {/* Footer: Countdown + Skip / Merge Now */}
          <div className="mt-4 pt-2.5 border-t-2 border-dashed border-[#CBD5E1] flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-extrabold text-[#475569]">
              Merges in {secondsLeft}s…
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSkip}
                className="px-2.5 py-1.5 rounded-xl font-bold text-xs text-[#475569] hover:text-[#0B1120] transition"
              >
                Skip All
              </button>
              <button
                type="button"
                onClick={handleNextNow}
                className="ug-comic-btn px-3.5 py-1.5 rounded-xl bg-[#FACC15] text-[#0B1120] font-display font-bold text-xs flex items-center gap-1"
              >
                <span>Got It</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
