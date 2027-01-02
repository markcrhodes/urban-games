import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Clapperboard,
  Crosshair,
  Download,
  FileSearch,
  Home,
  ImagePlus,
  Map as MapIcon,
  QrCode,
  Users,
  Video,
  WifiOff,
  X,
} from 'lucide-react';
import { ArCharacterEncounterModal } from './components/ArCharacterEncounterModal';
import { ClueVerifierView } from './components/ClueVerifierView';
import { DirectorStudioModal } from './components/DirectorStudioModal';
import { EvidenceLockerView } from './components/EvidenceLockerView';
import { GameTypeSelectView } from './components/GameTypeSelectView';
import { JourneyMontagePlayer } from './components/JourneyMontagePlayer';
import { LandingPage } from './components/LandingPage';
import { MapOnboardingTour } from './components/MapOnboardingTour';
import { MissionIntroView } from './components/MissionIntroView';
import { CryptidJournalView } from './components/modes/CryptidJournalView';
import { MultiTeamModePlaceholderView } from './components/modes/MultiTeamModePlaceholderView';
import { RelicAssemblyView } from './components/modes/RelicAssemblyView';
import { SquadCalibrationView } from './components/SquadCalibrationView';
import { SquadSyncModal } from './components/SquadSyncModal';
import { SuspectBoardView } from './components/SuspectBoardView';
import { TacticalMapView } from './components/TacticalMapView';
import { getTrailForMode } from './data/trails';
import { useGpsTracker } from './hooks/useGpsTracker';
import { useGameStore } from './store/useGameStore';
import type { AppTab } from './types/mystery';
import {
  buildDirectorShotList,
  getDirectorCueForWaypoint,
} from './utils/directorEngine';
import { setTactileSoundEnabled } from './utils/tactileFeedback';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function App() {
  const isAuthenticated = useGameStore((s) => s.isAuthenticated);
  const isInGame = useGameStore((s) => s.isInGame);
  const hasPickedGameType = useGameStore((s) => s.hasPickedGameType);
  const introStage = useGameStore((s) => s.introStage);
  const appTheme = useGameStore((s) => s.appTheme);
  const session = useGameStore((s) => s.session);
  const activeTab = useGameStore((s) => s.activeTab);
  const gps = useGameStore((s) => s.gps);
  const peers = useGameStore((s) => s.peers);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const daylightBoost = useGameStore((s) => s.daylightBoost);
  const hasSeenMapTour = useGameStore((s) => s.hasSeenMapTour);
  const setHasSeenMapTour = useGameStore((s) => s.setHasSeenMapTour);
  const preferredNarrativeMode = useGameStore((s) => s.preferredNarrativeMode);
  const directorModeEnabled = useGameStore((s) => s.directorModeEnabled);
  const directorClips = useGameStore((s) => s.directorClips);
  const dismissedCueIds = useGameStore((s) => s.dismissedCueIds);
  const dismissDirectorCue = useGameStore((s) => s.dismissDirectorCue);
  const addDirectorClip = useGameStore((s) => s.addDirectorClip);
  const setActiveTab = useGameStore((s) => s.setActiveTab);
  const connectSync = useGameStore((s) => s.connectSync);
  const getHydratedSuspects = useGameStore((s) => s.getHydratedSuspects);
  const getActiveWaypoints = useGameStore((s) => s.getActiveWaypoints);
  const getActiveWaypoint = useGameStore((s) => s.getActiveWaypoint);
  const goHome = useGameStore((s) => s.goHome);
  const login = useGameStore((s) => s.login);

  const [squadModalOpen, setSquadModalOpen] = useState(false);
  const [directorModalOpen, setDirectorModalOpen] = useState(false);
  const [directorFocusCueId, setDirectorFocusCueId] = useState<string | null>(null);
  const [cueMorphing, setCueMorphing] = useState(false);
  const [cueMergeDelta, setCueMergeDelta] = useState<{ dx: number; dy: number }>({
    dx: 0,
    dy: 0,
  });
  const [cueProgressPct, setCueProgressPct] = useState(0);
  const [clapperFlash, setClapperFlash] = useState(false);
  const [savingCueMedia, setSavingCueMedia] = useState(false);
  const cueCardRef = useRef<HTMLDivElement | null>(null);
  const cueCameraInputRef = useRef<HTMLInputElement | null>(null);
  const cueGalleryInputRef = useRef<HTMLInputElement | null>(null);
  const [montageOpen, setMontageOpen] = useState(false);
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [elapsedText, setElapsedText] = useState('00:00');
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(
    null
  );

  // Run continuous GPS watchPosition when in Live GPS mode
  useGpsTracker();

  // Sync tactile sound setting, theme, & reconnect BroadcastChannel on hydrated session reload
  useEffect(() => {
    setTactileSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.theme = appTheme;
      document.documentElement.dataset.daylight = daylightBoost ? 'true' : 'false';
      const activeMode = session?.narrativeMode ?? preferredNarrativeMode;
      const accent = activeMode
        ? getTrailForMode(activeMode).accentHex ?? '#2DD4BF'
        : '#2DD4BF';
      document.documentElement.style.setProperty('--ug-accent', accent);
    }
  }, [appTheme, daylightBoost, session?.narrativeMode, preferredNarrativeMode]);

  useEffect(() => {
    if (session?.sessionId) {
      connectSync();
    }
  }, [session?.sessionId, connectSync]);

  // If a friend opens a QR invite link (?session=MT-XXXX), skip the landing page straight to Join
  useEffect(() => {
    if (typeof window === 'undefined' || isAuthenticated) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('session')) {
      login();
    }
  }, [isAuthenticated, login]);

  // Network offline/online indicator + PWA install prompt capture
  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    const onBeforeInstall = (ev: Event) => {
      ev.preventDefault();
      setInstallPrompt(ev as BeforeInstallPromptEvent);
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  // Mission stopwatch ticker
  useEffect(() => {
    if (!session) return;
    const updateClock = () => {
      const endRef = session.endTime ?? Date.now();
      const totalSec = Math.max(0, Math.floor((endRef - session.startTime) / 1000));
      const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
      const ss = String(totalSec % 60).padStart(2, '0');
      setElapsedText(`${mm}:${ss}`);
    };
    updateClock();
    if (session.endTime) return;
    const timer = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(timer);
  }, [session]);

  const activeWaypointsForDirector = session ? getActiveWaypoints() : [];
  const activeWaypointForDirector = session ? getActiveWaypoint() : null;

  const activeDirectorCue = useMemo(() => {
    if (
      !session ||
      !directorModeEnabled ||
      !isInGame ||
      introStage !== 'complete' ||
      !hasSeenMapTour
    ) {
      return null;
    }
    const trail = getTrailForMode(session.narrativeMode);
    const shotList = buildDirectorShotList(trail, activeWaypointsForDirector);
    const filmedCueIds = new Set(
      directorClips
        .filter((c) => c.sessionId === session.sessionId && c.cueId)
        .map((c) => c.cueId as string)
    );

    // 1. Prompt Opening Shot at start of trail if not yet filmed or dismissed
    const openingCue = shotList.find((c) => c.kind === 'opening');
    if (
      openingCue &&
      session.unlockedClues.length === 0 &&
      !filmedCueIds.has(openingCue.id) &&
      !dismissedCueIds.includes(openingCue.id)
    ) {
      return openingCue;
    }

    // 2. Prompt Landmark / Clue Shot when arriving inside the geofence of a flagged stop
    if (gps.isWithinGeofence && activeWaypointForDirector) {
      const wpCue = getDirectorCueForWaypoint(shotList, activeWaypointForDirector.id);
      if (
        wpCue &&
        !filmedCueIds.has(wpCue.id) &&
        !dismissedCueIds.includes(wpCue.id)
      ) {
        return wpCue;
      }
    }

    return null;
  }, [
    session,
    directorModeEnabled,
    isInGame,
    introStage,
    activeWaypointsForDirector,
    activeWaypointForDirector,
    directorClips,
    dismissedCueIds,
    gps.isWithinGeofence,
    hasSeenMapTour,
  ]);

  // Morph the floating Director Mode popup card directly into the top Clapperboard button and flash it
  const closeCueToClapperboard = useCallback(
    (cueId: string) => {
      const targetEl = document.querySelector(
        '[data-tour-target="hud-director"]'
      ) as HTMLElement | null;
      const cardEl = cueCardRef.current;

      if (targetEl && cardEl) {
        const targetRect = targetEl.getBoundingClientRect();
        const cardRect = cardEl.getBoundingClientRect();
        setCueMergeDelta({
          dx:
            targetRect.left +
            targetRect.width / 2 -
            (cardRect.left + cardRect.width / 2),
          dy:
            targetRect.top +
            targetRect.height / 2 -
            (cardRect.top + cardRect.height / 2),
        });
      } else {
        setCueMergeDelta({ dx: 0, dy: 0 });
      }

      setCueMorphing(true);
      window.setTimeout(() => {
        dismissDirectorCue(cueId);
        setCueMorphing(false);
        setCueMergeDelta({ dx: 0, dy: 0 });
        setClapperFlash(true);
      }, 540);
    },
    [dismissDirectorCue]
  );

  // Smooth 7-second countdown bar for the floating Director Cue popup card
  useEffect(() => {
    if (!activeDirectorCue || directorModalOpen || savingCueMedia) return;
    setCueMorphing(false);
    setCueProgressPct(0);
    const startAt = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startAt;
      const pct = Math.min(100, (elapsed / 7000) * 100);
      setCueProgressPct(pct);
      if (elapsed >= 7000) {
        closeCueToClapperboard(activeDirectorCue.id);
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [activeDirectorCue?.id, directorModalOpen, savingCueMedia, closeCueToClapperboard]);

  // Turn off the Clapperboard flash beacon after ~2.7s
  useEffect(() => {
    if (!clapperFlash) return;
    const timer = window.setTimeout(() => {
      setClapperFlash(false);
    }, 2700);
    return () => window.clearTimeout(timer);
  }, [clapperFlash]);

  const handleQuickCueMedia = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeDirectorCue) return;
    setSavingCueMedia(true);
    try {
      const mediaType = file.type.startsWith('video/') ? 'video' : 'photo';
      await addDirectorClip({
        blob: file,
        mediaType,
        locationName:
          activeDirectorCue.locationName ??
          activeWaypointForDirector?.name.split('(')[0].trim() ??
          'Manchester Trail',
        caption: activeDirectorCue.headline,
        cueId: activeDirectorCue.id,
        waypointId: activeDirectorCue.waypointId ?? activeWaypointForDirector?.id,
      });
      setClapperFlash(true);
    } finally {
      setSavingCueMedia(false);
    }
  };

  if (!isAuthenticated) {
    return <LandingPage />;
  }

  if (!isInGame && !hasPickedGameType) {
    return <GameTypeSelectView />;
  }

  if (!isInGame || !session) {
    return <SquadCalibrationView />;
  }

  if (introStage !== 'complete') {
    return <MissionIntroView />;
  }

  const activeSuspectCount = getHydratedSuspects().filter(
    (s) => s.status === 'Active'
  ).length;
  const totalCluesCount = getActiveWaypoints().length;
  const peerCount = Object.keys(peers).length;
  const sessionClipCount = directorClips.filter(
    (c) => c.sessionId === session.sessionId
  ).length;

  const navItems: {
    id: AppTab;
    label: string;
    icon: React.ReactNode;
    badge?: string;
    pulse?: boolean;
  }[] = [
    {
      id: 'map',
      label: 'Radar',
      icon: <MapIcon className="w-5 h-5" />,
    },
    {
      id: 'verify',
      label: 'Verify',
      icon: <Crosshair className="w-5 h-5" />,
      badge: gps.isWithinGeofence ? 'LOCK' : undefined,
      pulse: gps.isWithinGeofence,
    },
    {
      id: 'evidence',
      label: 'Clues',
      icon: <FileSearch className="w-5 h-5" />,
      badge: `${session.unlockedClues.length}/${totalCluesCount}`,
    },
    {
      id: 'suspects',
      label:
        session.narrativeMode === 'The Relic Hunt'
          ? 'Relic'
          : session.narrativeMode === 'AR Cryptozoology'
          ? 'Journal'
          : session.narrativeMode === 'Risk'
          ? 'Territory'
          : session.narrativeMode === 'Asset Extraction'
          ? 'Beacon'
          : 'Suspects',
      icon: <Users className="w-5 h-5" />,
      badge:
        session.narrativeMode === 'The Relic Hunt' ||
        session.narrativeMode === 'AR Cryptozoology' ||
        session.narrativeMode === 'Risk' ||
        session.narrativeMode === 'Asset Extraction'
          ? undefined
          : `${activeSuspectCount}`,
    },
  ];

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    setInstallPrompt(null);
  };

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[#182235] text-slate-50 overflow-hidden">
      {/* Top Illustrated Twilight HUD */}
      <header className="shrink-0 bg-[#182235]/95 backdrop-blur-md border-b-[2.5px] border-[#0B1120] safe-top safe-x pb-2 z-30">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
          {/* Squad & Role Identity */}
          <div className="min-w-0 flex items-center gap-2">
            <button
              type="button"
              onClick={goHome}
              title="Back to Arcade Hub"
              aria-label="Back to Arcade Hub"
              className="ug-comic-btn touch-target w-11 h-11 rounded-2xl bg-[#FFFDF4] text-[#0B1120] flex items-center justify-center shrink-0"
            >
              <Home className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display font-bold text-sm md:text-base text-white truncate">
                  {session.squadName}
                </span>
                <span className="hidden md:inline text-[11px] font-extrabold px-2.5 py-0.5 rounded-xl bg-[#22D3EE] text-[#0B1120] border-2 border-[#0B1120] shrink-0">
                  {session.narrativeMode}
                </span>
              </div>
              <div className="text-[11px] font-bold text-slate-300 truncate">
                {session.selectedRole} · {session.difficulty}
              </div>
            </div>
          </div>

          {/* Right HUD Pills */}
          <div className="flex items-center gap-1.5 shrink-0">
            {isOffline && (
              <span
                title="Offline PWA mode active"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-[#FACC15] border-2 border-[#0B1120] text-[#0B1120] font-mono text-[11px] font-extrabold"
              >
                <WifiOff className="w-3.5 h-3.5" />
                <span className="hidden md:inline">OFFLINE</span>
              </span>
            )}

            {installPrompt && (
              <button
                type="button"
                onClick={handleInstallPwa}
                className="ug-comic-btn min-h-[40px] px-2.5 rounded-xl bg-[#22D3EE] text-[#0B1120] font-mono text-xs font-extrabold flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden md:inline">INSTALL</span>
              </button>
            )}

            <div className="px-2.5 py-1.5 rounded-xl bg-[#1E2B42] border-2 border-[#0B1120] font-mono text-xs font-extrabold text-[#FACC15]">
              {elapsedText}
            </div>

            <button
              type="button"
              data-tour-target="hud-director"
              onClick={() => {
                setClapperFlash(false);
                setDirectorFocusCueId(activeDirectorCue?.id ?? null);
                setDirectorModalOpen(true);
              }}
              title="Director Mode & Journey Movie"
              aria-label="Open Director Studio and Journey Movie"
              className={`relative ug-comic-btn min-h-[40px] px-2.5 rounded-xl font-mono text-xs font-extrabold flex items-center gap-1.5 transition ${
                clapperFlash
                  ? 'animate-clapper-flash bg-[#FACC15] text-[#0B1120]'
                  : activeDirectorCue
                  ? 'bg-[#FACC15] text-[#0B1120]'
                  : 'bg-[#FFFDF4] text-[#0B1120]'
              }`}
            >
              {clapperFlash && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-1.5 rounded-2xl border-2 border-[#FACC15] animate-ping opacity-80"
                />
              )}
              <Clapperboard className="w-4 h-4 relative z-10" />
              {sessionClipCount > 0 && (
                <span className="relative z-10 px-1.5 py-0.5 rounded-full bg-[#0B1120] text-[#FACC15] text-[10px]">
                  {sessionClipCount}
                </span>
              )}
            </button>

            <button
              type="button"
              data-tour-target="hud-qr"
              onClick={() => setSquadModalOpen(true)}
              title="Show Team QR Code & Invite"
              aria-label="Show Team QR Code and Settings"
              className="ug-comic-btn min-h-[40px] px-2.5 rounded-xl bg-[#22D3EE] text-[#0B1120] font-mono text-xs font-extrabold flex items-center gap-1.5"
            >
              <QrCode className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">{session.sessionId}</span>
              {peerCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#FACC15] text-[#0B1120] text-[10px]">
                  +{peerCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Director Mode Live Shot Cue Popup (Floats like the Clue Guide for 7s, then merges into Clapperboard & flashes) */}
      {activeDirectorCue && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-0 z-[850] flex items-center justify-center px-4"
        >
          {/* Hidden Native Inputs for Instant Take Photo / Add Photo */}
          <input
            ref={cueCameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handleQuickCueMedia}
          />
          <input
            ref={cueGalleryInputRef}
            type="file"
            accept="image/*,video/*"
            className="hidden"
            onChange={handleQuickCueMedia}
          />

          <div
            ref={cueCardRef}
            style={
              cueMorphing
                ? {
                    transform: `translate(${cueMergeDelta.dx}px, ${cueMergeDelta.dy}px) scale(0.14)`,
                    opacity: 0,
                    transition:
                      'transform 540ms cubic-bezier(0.4, 0, 0.2, 1), opacity 540ms ease-in',
                  }
                : {
                    transform: 'translate(0px, 0px) scale(1)',
                    opacity: 1,
                    transition:
                      'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease-out',
                  }
            }
            className="pointer-events-auto ug-comic-card w-full max-w-sm rounded-3xl overflow-hidden"
          >
            {/* Top 7-Second Progress Bar */}
            <div className="h-2 w-full bg-[#0B1120]/15">
              <div
                className="h-full bg-[#FACC15] transition-[width] duration-75"
                style={{ width: `${cueProgressPct}%` }}
              />
            </div>

            <div className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-[#FACC15] border-2 border-[#0B1120] shadow-[2px_2px_0_0_#0B1120] text-[#0B1120] flex items-center justify-center shrink-0">
                    {activeDirectorCue.recommendedMedia === 'video' ? (
                      <Video className="w-5 h-5" />
                    ) : (
                      <Camera className="w-5 h-5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#0284C7]">
                      DIRECTOR MODE · SHOT CUE
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#0B1120] leading-tight truncate">
                      {activeDirectorCue.headline}
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => closeCueToClapperboard(activeDirectorCue.id)}
                  aria-label="Dismiss director cue"
                  className="w-8 h-8 rounded-xl bg-[#0B1120]/10 hover:bg-[#0B1120]/20 text-[#0B1120] flex items-center justify-center shrink-0 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="mt-2.5 text-xs sm:text-sm font-semibold text-[#334155] leading-relaxed">
                {savingCueMedia
                  ? 'Saving your shot to the Journey Movie…'
                  : activeDirectorCue.instruction}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={savingCueMedia}
                  onClick={() => cueCameraInputRef.current?.click()}
                  className="ug-comic-btn min-h-[42px] px-3 rounded-xl bg-[#FACC15] text-[#0B1120] font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5"
                >
                  <Camera className="w-4 h-4" />
                  <span>Take Photo</span>
                </button>
                <button
                  type="button"
                  disabled={savingCueMedia}
                  onClick={() => cueGalleryInputRef.current?.click()}
                  className="ug-comic-btn min-h-[42px] px-3 rounded-xl bg-[#22D3EE] text-[#0B1120] font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5"
                >
                  <ImagePlus className="w-4 h-4" />
                  <span>Add Photo</span>
                </button>
              </div>

              <div className="mt-3 pt-2 border-t-2 border-dashed border-[#CBD5E1] flex items-center justify-between font-mono text-[11px] font-extrabold text-[#475569]">
                <span>
                  Tucks into Clapperboard in{' '}
                  {Math.max(1, Math.ceil(((100 - cueProgressPct) / 100) * 7))}s…
                </span>
                <button
                  type="button"
                  onClick={() => closeCueToClapperboard(activeDirectorCue.id)}
                  className="text-[#0284C7] hover:underline"
                >
                  Later
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Active Workspace Viewport */}
      <main className="flex-1 min-h-0 relative overflow-hidden">
        {activeTab === 'map' && <TacticalMapView />}
        {activeTab === 'verify' && <ClueVerifierView />}
        {activeTab === 'evidence' && <EvidenceLockerView />}
        {activeTab === 'suspects' &&
          (session.narrativeMode === 'The Relic Hunt' ? (
            <RelicAssemblyView onPlayMontage={() => setMontageOpen(true)} />
          ) : session.narrativeMode === 'AR Cryptozoology' ? (
            <CryptidJournalView onPlayMontage={() => setMontageOpen(true)} />
          ) : session.narrativeMode === 'Risk' ||
            session.narrativeMode === 'Asset Extraction' ? (
            <MultiTeamModePlaceholderView mode={session.narrativeMode} />
          ) : (
            <SuspectBoardView
              onPlayMontage={() => setMontageOpen(true)}
              onOpenDirectorStudio={() => {
                setDirectorFocusCueId('cue-finale');
                setDirectorModalOpen(true);
              }}
            />
          ))}
      </main>

      {/* Bottom Illustrated Comic Navigation Bar */}
      <nav
        aria-label="Primary Mission Navigation"
        className="shrink-0 bg-[#182235]/95 backdrop-blur-md border-t-[2.5px] border-[#0B1120] px-2.5 pt-2 safe-bottom z-30"
      >
        <div className="max-w-3xl mx-auto grid grid-cols-4 gap-2 md:gap-3">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-tour-target={`nav-${item.id}`}
                onClick={() => setActiveTab(item.id)}
                className={`ug-comic-btn relative touch-target min-h-[50px] md:min-h-[52px] rounded-2xl flex flex-col md:flex-row items-center justify-center gap-0.5 md:gap-2 font-display font-bold text-xs md:text-sm ${
                  isActive
                    ? 'bg-[#FACC15] text-[#0B1120]'
                    : 'bg-[#1E2B42] text-slate-200 hover:bg-[#263654]'
                }`}
              >
                <div className="relative">
                  {item.icon}
                  {item.pulse && !isActive && (
                    <span className="absolute -top-1 -right-1.5 w-2.5 h-2.5 rounded-full bg-[#22D3EE] animate-ping" />
                  )}
                </div>
                <span className="text-[11px] md:text-sm font-bold tracking-wide">
                  {item.label}
                </span>
                {item.badge && (
                  <span
                    className={`absolute top-1 right-1 sm:right-1.5 md:static px-1.5 py-0.5 rounded-full text-[9px] md:text-[10px] font-mono font-extrabold leading-none ${
                      isActive
                        ? 'bg-[#0B1120] text-[#FACC15]'
                        : item.pulse
                        ? 'bg-[#22D3EE] text-[#0B1120]'
                        : 'bg-[#0B1120] text-[#22D3EE]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Multi-Device Squad Sync & Comms Modal */}
      {squadModalOpen && <SquadSyncModal onClose={() => setSquadModalOpen(false)} />}

      {/* Director Mode Studio Modal */}
      {directorModalOpen && (
        <DirectorStudioModal
          focusCueId={directorFocusCueId}
          onClose={() => setDirectorModalOpen(false)}
          onPlayMontage={() => setMontageOpen(true)}
        />
      )}

      {/* Full-Screen Cinematic Journey Montage Player */}
      {montageOpen && (
        <JourneyMontagePlayer onClose={() => setMontageOpen(false)} />
      )}

      {/* First-Time Interactive 7s Merge-and-Flash Map Guide (Mounted at root so cards fly freely into HUD & Bottom Nav) */}
      {activeTab === 'map' && !hasSeenMapTour && (
        <MapOnboardingTour onComplete={() => setHasSeenMapTour(true)} />
      )}

      {/* Mystery Tour AR Character Story & Next-Clue Direction Encounter */}
      <ArCharacterEncounterModal />
    </div>
  );
}

export default App;
