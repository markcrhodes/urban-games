import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Clock,
  Compass,
  Footprints,
  Home,
  KeyRound,
  Link2,
  LogOut,
  MapPin,
  Play,
  Radio,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MODE_CAPABILITIES } from '../data/extendedModes';
import { DEFAULT_NARRATIVE_MODE, NARRATIVE_MODES, TRAILS } from '../data/trails';
import { GameModeSelector } from './GameModeSelector';
import { ManchesterZoneMapPicker } from './ManchesterZoneMapPicker';
import { MANCHESTER_LOCATIONS } from '../data/manchesterLocations';
import { UrbanGamesLogo } from './UrbanGamesLogo';
import {
  MANCHESTER_ALL_ZONES,
  buildDynamicManchesterJourney,
  parseSelectedZones,
} from '../data/manchesterRouteEngine';
import { formatDistance } from '../utils/geo';
import { playDetentTick } from '../utils/tactileFeedback';
import { useGameStore } from '../store/useGameStore';
import type {
  Difficulty,
  ModeCategory,
  NarrativeMode,
  Role,
  TrailDuration,
  WalkingRadiusMeters,
} from '../types/mystery';

const ROLES: {
  id: Role;
  icon: React.ReactNode;
  friendlyTitle: string;
  bestFor: string;
  perks: string[];
}[] = [
  {
    id: 'Navigator',
    icon: <Compass className="w-5 h-5" />,
    friendlyTitle: 'The Map Leader',
    bestFor: 'Best if you like leading the walk',
    perks: [
      'Extra GPS accuracy & signal drift readout on the map',
      'Helps guide your group right to each landmark',
    ],
  },
  {
    id: 'Archivist',
    icon: <BookOpen className="w-5 h-5" />,
    friendlyTitle: 'The Detective',
    bestFor: 'Best if you like solving the story',
    perks: [
      'Shows extra landmark notes directly on your map',
      'Highlights which clues rule out which suspects',
    ],
  },
  {
    id: 'Signal Specialist',
    icon: <Radio className="w-5 h-5" />,
    friendlyTitle: 'The Codebreaker',
    bestFor: 'Best if you like cracking puzzles',
    perks: [
      'Live signal meter gets stronger near each clue',
      'Extra code hints & tells you how many digits match',
    ],
  },
];

const DIFFICULTIES: {
  id: Difficulty;
  badge: string;
  multiplier: string;
  desc: string;
}[] = [
  {
    id: 'Novice',
    badge: 'Code Only',
    multiplier: '150 pts/clue',
    desc: 'Find the landmark, enter the 4-digit code, and immediately see who is cleared. No timer pressure.',
  },
  {
    id: 'Investigator',
    badge: 'Code + Riddle',
    multiplier: '225 pts/clue',
    desc: 'Enter the 4-digit code to unlock a riddle — solve it within 7 min to reveal the suspect (or auto-step down to Novice).',
  },
  {
    id: 'Master Sleuth',
    badge: 'Riddle + Deduction',
    multiplier: '300 pts/clue',
    desc: 'Code + riddle gives an indirect trait clue (10 min Master → 5 min Investigator → Novice) so you never get stuck!',
  },
];

const DURATIONS: { id: TrailDuration; label: string; desc: string }[] = [
  { id: 30, label: '30 min', desc: 'Quick Sprint' },
  { id: 60, label: '60 min', desc: 'Standard Walk' },
  { id: 90, label: '90 min', desc: 'Deep Dive' },
  { id: 120, label: '2 hours', desc: 'Grand Tour' },
];

const WALKING_RADII: { id: WalkingRadiusMeters; label: string; desc: string }[] = [
  { id: 1000, label: '~1 km', desc: 'Short Stroll' },
  { id: 2000, label: '~2 km', desc: 'Standard Loop' },
  { id: 4000, label: '~4 km', desc: 'City Explorer' },
  { id: 6000, label: '~6 km', desc: 'Grand Tour' },
  { id: 0, label: 'Any', desc: 'No Limit' },
];

type PlayMode = 'host' | 'join';

const GAME_TYPE_HOME_CONFIG: Record<
  ModeCategory,
  {
    badge: string;
    title: string;
    subtitle: string;
    accent: string;
  }
> = {
  mystery: {
    badge: 'Classic Mystery Trails · Home',
    title: 'Solve the Mystery Across Manchester',
    subtitle:
      'Pick one of 6 story-driven investigations, assign your squad roles, and crack 4-digit monument ciphers to clear suspects 1-for-1.',
    accent: '#2DD4BF',
  },
  adventure: {
    badge: 'Interactive Adventure & AR · Home',
    title: 'Explore Manchester With Specialist AR & Field Mechanics',
    subtitle:
      'Choose from 4 interactive modes—assemble relics, toggle Past & Present timelines, evade laser grids, or scan landmarks for AR cryptids.',
    accent: '#FBBF24',
  },
  'multi-team': {
    badge: 'Multi-Team Competitive · Home',
    title: 'Head-to-Head City Arena',
    subtitle:
      'Compete in Risk territory control or Asset Extraction pursuits across Manchester’s landmark grid.',
    accent: '#FB7185',
  },
};

export const SquadCalibrationView: React.FC = () => {
  const startSession = useGameStore((s) => s.startSession);
  const openGameTypePicker = useGameStore((s) => s.openGameTypePicker);
  const logout = useGameStore((s) => s.logout);
  const session = useGameStore((s) => s.session);
  const getActiveWaypoints = useGameStore((s) => s.getActiveWaypoints);
  const resumeSession = useGameStore((s) => s.resumeSession);
  const resetSession = useGameStore((s) => s.resetSession);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const setSoundEnabled = useGameStore((s) => s.setSoundEnabled);
  const appTheme = useGameStore((s) => s.appTheme);
  const directorModeEnabled = useGameStore((s) => s.directorModeEnabled);
  const setDirectorModeEnabled = useGameStore((s) => s.setDirectorModeEnabled);
  const preferredNarrativeMode = useGameStore((s) => s.preferredNarrativeMode);

  const [playMode, setPlayMode] = useState<PlayMode>('host');
  const [squadName, setSquadName] = useState('Vanguard Four');
  const [joinCode, setJoinCode] = useState('');
  const [selectedRole, setSelectedRole] = useState<Role>('Navigator');
  const [difficulty, setDifficulty] = useState<Difficulty>('Investigator');
  const [durationMinutes, setDurationMinutes] = useState<TrailDuration>(60);
  const [walkingRadiusMeters, setWalkingRadiusMeters] =
    useState<WalkingRadiusMeters>(2000);
  const [targetClueCount, setTargetClueCount] = useState<number | undefined>(undefined);
  const [narrativeMode, setNarrativeMode] = useState<NarrativeMode>(
    preferredNarrativeMode ?? DEFAULT_NARRATIVE_MODE
  );
  const [manchesterZone, setManchesterZone] = useState<string>(
    MANCHESTER_ALL_ZONES
  );

  useEffect(() => {
    if (preferredNarrativeMode) {
      setNarrativeMode(preferredNarrativeMode);
    }
  }, [preferredNarrativeMode]);
  const [showWalkOptions, setShowWalkOptions] = useState(true);
  const squadSetupRef = useRef<HTMLElement | null>(null);

  // Parse deep-link squad invite parameters (?session=MT-XXXX&mode=...&diff=Investigator)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const urlSession = params.get('session');
    const urlMode = params.get('mode') as NarrativeMode | null;
    const urlDiff = params.get('diff') as Difficulty | null;
    const urlRole = params.get('role') as Role | null;

    if (urlSession) {
      setJoinCode(urlSession.toUpperCase());
      setPlayMode('join');
    }
    if (urlMode && NARRATIVE_MODES.includes(urlMode)) {
      setNarrativeMode(urlMode);
    }
    if (
      urlDiff === 'Novice' ||
      urlDiff === 'Investigator' ||
      urlDiff === 'Master Sleuth'
    ) {
      setDifficulty(urlDiff);
    }
    if (
      urlRole === 'Archivist' ||
      urlRole === 'Navigator' ||
      urlRole === 'Signal Specialist'
    ) {
      setSelectedRole(urlRole);
    }
  }, []);

  const activeCategory: ModeCategory =
    MODE_CAPABILITIES[narrativeMode]?.category ?? 'mystery';
  const homeConfig = GAME_TYPE_HOME_CONFIG[activeCategory];

  const selectedTrail = TRAILS[narrativeMode];
  const journeyPreview = buildDynamicManchesterJourney({
    trail: selectedTrail,
    durationMinutes,
    walkingRadiusMeters,
    targetClueCount,
    difficulty,
    zone: manchesterZone,
  });

  const isJoining = playMode === 'join';
  const cleanedJoinCode = joinCode.trim().toUpperCase();
  const canSubmit = !isJoining || cleanedJoinCode.length >= 3;

  const requiredClueCount = useMemo(() => {
    if (typeof targetClueCount === 'number') return targetClueCount;
    if (manchesterZone === MANCHESTER_ALL_ZONES) {
      return journeyPreview.stats.clueCount;
    }
    return buildDynamicManchesterJourney({
      trail: selectedTrail,
      durationMinutes,
      walkingRadiusMeters,
      difficulty,
      zone: MANCHESTER_ALL_ZONES,
    }).stats.clueCount;
  }, [
    targetClueCount,
    manchesterZone,
    journeyPreview.stats.clueCount,
    selectedTrail,
    durationMinutes,
    walkingRadiusMeters,
    difficulty,
  ]);

  const selectedZonesList = useMemo(
    () => parseSelectedZones(manchesterZone),
    [manchesterZone]
  );

  const selectedZoneClueCapacity = useMemo(() => {
    if (selectedZonesList.length === 0) return MANCHESTER_LOCATIONS.length;
    return MANCHESTER_LOCATIONS.filter((l) =>
      selectedZonesList.includes(l.zone)
    ).length;
  }, [selectedZonesList]);

  const missingZoneClues = Math.max(0, requiredClueCount - selectedZoneClueCapacity);
  const needsMoreAreas = !isJoining && missingZoneClues > 0;
  const canStartMission = canSubmit && !needsMoreAreas;

  const handleDeploy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canStartMission) {
      if (needsMoreAreas) {
        setShowWalkOptions(true);
      }
      return;
    }
    startSession({
      sessionId: isJoining ? cleanedJoinCode : undefined,
      squadName: squadName.trim() || 'Vanguard Four',
      selectedRole,
      difficulty,
      narrativeMode,
      durationMinutes,
      walkingRadiusMeters,
      targetClueCount,
      directorModeEnabled,
      manchesterZone,
      theme: appTheme,
    });
  };

  return (
    <div className="min-h-[100dvh] bg-[#0F161D] text-slate-50 px-4 sm:px-6 safe-top safe-bottom py-6 sm:py-8 overflow-y-auto relative">
      {/* Game-Type Matched Ambient Header Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-40 left-1/2 -translate-x-1/2 w-[780px] h-[360px] rounded-full blur-[120px] opacity-20"
        style={{ backgroundColor: homeConfig.accent }}
      />
      <div className="relative z-10 max-w-5xl mx-auto">
        {/* Clean Game Home Header */}
        <header className="mb-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <UrbanGamesLogo size="sm" />
              <div
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full border font-mono text-xs font-extrabold uppercase tracking-widest"
                style={{
                  backgroundColor: `${homeConfig.accent}1A`,
                  borderColor: `${homeConfig.accent}80`,
                  color: homeConfig.accent,
                }}
              >
                <Home className="w-3.5 h-3.5" />
                <span>{homeConfig.badge}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={openGameTypePicker}
                aria-label="Change Game Type"
                className="touch-target px-3 rounded-xl bg-[#16202A] border-2 border-[#2D4255] hover:border-[#2DD4BF] text-slate-100 font-mono text-xs font-bold flex items-center gap-1.5 transition"
              >
                <ArrowLeft className="w-4 h-4 text-[#2DD4BF]" />
                <span>Game Types</span>
              </button>
              <button
                type="button"
                onClick={() => setSoundEnabled(!soundEnabled)}
                aria-label="Toggle Game Sound"
                className="touch-target px-3 rounded-xl bg-[#16202A] border-2 border-[#2D4255] hover:border-[#2DD4BF] text-slate-100 font-mono text-xs font-bold flex items-center gap-1.5 transition"
              >
                {soundEnabled ? (
                  <>
                    <Volume2 className="w-4 h-4 text-[#2DD4BF]" />
                    <span className="hidden sm:inline">Sound On</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="w-4 h-4 text-slate-400" />
                    <span className="hidden sm:inline">Muted</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={logout}
                aria-label="Back to Welcome Page"
                className="touch-target px-3.5 rounded-xl bg-[#16202A] border-2 border-[#2D4255] hover:border-rose-400 text-slate-100 font-mono text-xs font-extrabold uppercase flex items-center gap-1.5 active:scale-95 transition"
              >
                <LogOut className="w-4 h-4 text-[#2DD4BF]" />
                <span>Log Out</span>
              </button>
            </div>
          </div>
          <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            {homeConfig.title}
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
            {homeConfig.subtitle}
          </p>
        </header>

        {/* Active Mission Resume Banner (when returning to Home from a live game) */}
        {session && (
          <section className="mb-5 rounded-2xl bg-emerald-950/60 border-2 border-[#2DD4BF] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
            <div>
              <div className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-[#2DD4BF]">
                GAME IN PROGRESS · CODE {session.sessionId}
              </div>
              <div className="text-base font-extrabold text-white mt-0.5">
                {session.squadName} — {session.narrativeMode}
              </div>
              <div className="font-mono text-xs text-slate-300 mt-0.5">
                {session.selectedRole} · {session.difficulty} ·{' '}
                {session.unlockedClues.length}/{getActiveWaypoints().length} Clues Found
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={resetSession}
                title="End current game"
                aria-label="End current game"
                className="touch-target w-12 rounded-xl bg-[#0F161D] border-2 border-rose-500/60 text-rose-300 flex items-center justify-center hover:bg-rose-500/15"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={resumeSession}
                className="touch-target px-4 rounded-xl bg-[#2DD4BF] text-[#0F161D] font-extrabold text-xs uppercase tracking-wider flex items-center gap-1.5 hover:bg-[#5EEAD4]"
              >
                <Play className="w-4 h-4" />
                <span>Resume Game</span>
              </button>
            </div>
          </section>
        )}

        <form onSubmit={handleDeploy} className="flex flex-col gap-5">
          {/* STEP 1: Choose Your Story (hidden only if joining an existing friend's game) */}
          {!isJoining && (
            <GameModeSelector
              selectedMode={narrativeMode}
              lockedCategory={activeCategory}
              onSelectMode={(mode) => {
                setNarrativeMode(mode);
              }}
              selectedTrail={selectedTrail}
              clueCount={journeyPreview.stats.clueCount}
              suspectCount={journeyPreview.suspects.length}
              totalWalkMeters={journeyPreview.stats.totalWalkMeters}
              estimatedTotalMinutes={journeyPreview.stats.estimatedTotalMinutes}
              onContinueToSetup={() => {
                squadSetupRef.current?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'start',
                });
              }}
            />
          )}

          {/* STEP 2: Play Solo or With Friends */}
          <section
            ref={squadSetupRef}
            className="rounded-3xl bg-[#16202A] border-2 border-[#2D4255] p-4 sm:p-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <div className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#2DD4BF]">
                  {isJoining ? 'Step 1 · Join a Friend' : 'Step 2 · Your Team'}
                </div>
                <h2 className="mt-0.5 text-lg sm:text-xl font-extrabold text-white">
                  Solo, Host a Team, or Join a Friend?
                </h2>
              </div>
            </div>

            {/* Clear 2-Way Toggle: Start New vs Join Friend */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
              <button
                type="button"
                onClick={() => setPlayMode('host')}
                className={`touch-target text-left rounded-2xl p-3.5 border-2 transition flex items-start gap-3 ${
                  !isJoining
                    ? 'bg-[#0F161D] border-[#2DD4BF] shadow-md shadow-[#2DD4BF]/10'
                    : 'bg-[#0F161D]/50 border-[#2D4255] hover:border-slate-400'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    !isJoining
                      ? 'bg-[#2DD4BF] text-[#0F161D]'
                      : 'bg-[#16202A] text-slate-300 border border-[#2D4255]'
                  }`}
                >
                  <Users className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-sm text-white">
                      Start a New Game
                    </span>
                    {!isJoining && (
                      <Check className="w-4 h-4 text-[#2DD4BF] shrink-0" />
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-300 leading-snug">
                    Play solo or start a group game — you’ll get a code to share with friends.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPlayMode('join')}
                className={`touch-target text-left rounded-2xl p-3.5 border-2 transition flex items-start gap-3 ${
                  isJoining
                    ? 'bg-[#0F161D] border-[#2DD4BF] shadow-md shadow-[#2DD4BF]/10'
                    : 'bg-[#0F161D]/50 border-[#2D4255] hover:border-slate-400'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isJoining
                      ? 'bg-[#2DD4BF] text-[#0F161D]'
                      : 'bg-[#16202A] text-slate-300 border border-[#2D4255]'
                  }`}
                >
                  <UserPlus className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-sm text-white">
                      Join a Friend’s Game
                    </span>
                    {isJoining && (
                      <Check className="w-4 h-4 text-[#2DD4BF] shrink-0" />
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-300 leading-snug">
                    Enter your friend’s code so clues and suspects stay synced across your phones.
                  </p>
                </div>
              </button>
            </div>

            {/* Dynamic Inputs Based on Host vs Join */}
            {!isJoining ? (
              <div className="rounded-2xl bg-[#0F161D]/70 border border-[#2D4255] p-3.5">
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#2DD4BF]" />
                    Team Name
                    <span className="font-normal text-slate-400">
                      (like a pub quiz team name)
                    </span>
                  </span>
                  <input
                    type="text"
                    value={squadName}
                    onChange={(e) => setSquadName(e.target.value)}
                    maxLength={28}
                    required
                    placeholder="e.g. The Night Owls"
                    className="touch-target h-12 px-3.5 rounded-xl bg-[#0F161D] border-2 border-[#2D4255] focus:border-[#2DD4BF] focus:outline-none text-white font-semibold text-sm"
                  />
                </label>
                <p className="mt-2 text-xs text-slate-400">
                  Playing with friends? Once you start, tap the code in the top-right corner to
                  invite them onto your team.
                </p>
              </div>
            ) : (
              <div className="rounded-2xl bg-[#0F161D]/70 border border-[#2DD4BF]/40 p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5 text-[#2DD4BF]" />
                    Friend’s Game Code
                  </span>
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    maxLength={12}
                    required={isJoining}
                    placeholder="e.g. MT-7K2P"
                    className="touch-target h-12 px-3.5 rounded-xl bg-[#0F161D] border-2 border-[#2DD4BF]/70 focus:border-[#2DD4BF] focus:outline-none text-[#2DD4BF] font-mono font-extrabold text-base tracking-wider uppercase placeholder:text-slate-500 placeholder:font-sans placeholder:normal-case placeholder:tracking-normal"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#2DD4BF]" />
                    Your Name / Team Name
                  </span>
                  <input
                    type="text"
                    value={squadName}
                    onChange={(e) => setSquadName(e.target.value)}
                    maxLength={28}
                    placeholder="e.g. Alex"
                    className="touch-target h-12 px-3.5 rounded-xl bg-[#0F161D] border-2 border-[#2D4255] focus:border-[#2DD4BF] focus:outline-none text-white font-semibold text-sm"
                  />
                </label>

                <p className="sm:col-span-2 text-xs text-slate-300">
                  Ask the person who started the game for the code shown at the top of their
                  screen. You’ll automatically join their mystery and walk.
                </p>
              </div>
            )}
          </section>

          {/* STEP 3: Choose Your Role */}
          <section className="rounded-3xl bg-[#16202A] border-2 border-[#2D4255] p-4 sm:p-5">
            <div className="flex flex-wrap items-end justify-between gap-2 mb-4">
              <div>
                <div className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#2DD4BF]">
                  {isJoining ? 'Step 2 · Pick Your Role' : 'Step 3 · Pick Your Role'}
                </div>
                <h2 className="mt-0.5 text-lg sm:text-xl font-extrabold text-white">
                  Choose Your Superpower
                </h2>
                <p className="mt-0.5 text-xs sm:text-sm text-slate-300">
                  You can’t pick wrong — everyone plays the same mystery, and you can switch
                  roles anytime.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {ROLES.map((r) => {
                const active = selectedRole === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedRole(r.id)}
                    className={`touch-target text-left rounded-2xl p-4 border-2 transition flex flex-col gap-2 ${
                      active
                        ? 'bg-[#0F161D] border-[#2DD4BF] shadow-md shadow-[#2DD4BF]/10'
                        : 'bg-[#0F161D]/55 border-[#2D4255] hover:border-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`flex items-center gap-2 font-extrabold text-base ${
                          active ? 'text-[#2DD4BF]' : 'text-white'
                        }`}
                      >
                        {r.icon}
                        <span>{r.id}</span>
                      </div>
                      {active && (
                        <span className="w-5 h-5 rounded-full bg-[#2DD4BF] text-[#0F161D] flex items-center justify-center shrink-0">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                      )}
                    </div>

                    <div className="text-xs font-bold text-slate-200">
                      {r.friendlyTitle}{' '}
                      <span className="font-normal text-slate-400">· {r.bestFor}</span>
                    </div>

                    <ul className="mt-0.5 space-y-1 text-xs text-slate-300 leading-snug">
                      {r.perks.map((perk) => (
                        <li key={perk} className="flex items-start gap-1.5">
                          <span className="text-[#2DD4BF] font-bold mt-0.5">•</span>
                          <span>{perk}</span>
                        </li>
                      ))}
                    </ul>
                  </button>
                );
              })}
            </div>
          </section>

          {/* STEP 4: Difficulty & Optional Walk Customization (Host / Solo Only) */}
          {!isJoining && (
            <section className="rounded-3xl bg-[#16202A] border-2 border-[#2D4255] p-4 sm:p-5 flex flex-col gap-4">
              <div>
                <div className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#2DD4BF]">
                  Step 4 · Challenge &amp; Walk
                </div>
                <h2 className="mt-0.5 text-lg sm:text-xl font-extrabold text-white">
                  How Challenging Should It Be?
                </h2>
              </div>

              {/* Difficulty Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {DIFFICULTIES.map((d) => {
                  const active = difficulty === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        playDetentTick();
                        setDifficulty(d.id);
                      }}
                      className={`touch-target text-left rounded-2xl p-3.5 border-2 transition ${
                        active
                          ? 'bg-[#0F161D] border-[#2DD4BF]'
                          : 'bg-[#0F161D]/55 border-[#2D4255] hover:border-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-extrabold text-sm ${
                            active ? 'text-[#2DD4BF]' : 'text-white'
                          }`}
                        >
                          {d.id}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-[#16202A] border border-[#2D4255] font-mono text-[10px] font-bold text-amber-300">
                          {d.badge} · {d.multiplier}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-300 leading-snug">{d.desc}</p>
                    </button>
                  );
                })}
              </div>

              {/* Always-Visible Time & Distance Selectors */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
                {/* Time / Duration */}
                <div className="rounded-2xl bg-[#0F161D]/70 border border-[#2D4255] p-3.5">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="text-xs font-extrabold text-slate-100 flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-[#2DD4BF]" />
                      <span>How long do you want to play?</span>
                    </div>
                    <span className="font-mono text-[11px] font-bold text-[#2DD4BF]">
                      {durationMinutes} min
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {DURATIONS.map((dur) => {
                      const active = durationMinutes === dur.id;
                      return (
                        <button
                          key={dur.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            playDetentTick();
                            setDurationMinutes(dur.id);
                          }}
                          className={`touch-target rounded-xl p-2.5 border-2 text-left transition ${
                            active
                              ? 'bg-[#16202A] border-[#2DD4BF] shadow-md shadow-[#2DD4BF]/10'
                              : 'bg-[#0F161D] border-[#2D4255] hover:border-slate-400'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className={`font-mono text-sm font-extrabold ${
                                active ? 'text-[#2DD4BF]' : 'text-white'
                              }`}
                            >
                              {dur.label}
                            </span>
                            {active && (
                              <Check className="w-3.5 h-3.5 text-[#2DD4BF] shrink-0 stroke-[3]" />
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{dur.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Walking Distance */}
                <div className="rounded-2xl bg-[#0F161D]/70 border border-[#2D4255] p-3.5">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="text-xs font-extrabold text-slate-100 flex items-center gap-1.5">
                      <Footprints className="w-4 h-4 text-[#2DD4BF]" />
                      <span>How far do you want to walk?</span>
                    </div>
                    <span className="font-mono text-[11px] font-bold text-[#2DD4BF]">
                      {walkingRadiusMeters === 0
                        ? 'Any (No Limit)'
                        : `~${walkingRadiusMeters / 1000} km (±20%)`}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mb-2">
                    Indicative total walk with a little flexibility, or pick Any to let time
                    &amp; clues decide.
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {WALKING_RADII.map((rad) => {
                      const active = walkingRadiusMeters === rad.id;
                      return (
                        <button
                          key={rad.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            playDetentTick();
                            setWalkingRadiusMeters(rad.id);
                          }}
                          className={`touch-target rounded-xl p-2 border-2 text-left transition ${
                            active
                              ? 'bg-[#16202A] border-[#2DD4BF] shadow-md shadow-[#2DD4BF]/10'
                              : 'bg-[#0F161D] border-[#2D4255] hover:border-slate-400'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className={`font-mono text-xs sm:text-sm font-extrabold ${
                                active ? 'text-[#2DD4BF]' : 'text-white'
                              }`}
                            >
                              {rad.label}
                            </span>
                            {active && (
                              <Check className="w-3 h-3 text-[#2DD4BF] shrink-0 stroke-[3]" />
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5 truncate">
                            {rad.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Always-Visible Clues & Locations Selector (Up to 40 stops / 4 cipher numbers per suspect) */}
              <div className="rounded-2xl bg-[#0F161D]/70 border border-[#2D4255] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <div className="text-xs font-extrabold text-slate-100 flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4 text-[#2DD4BF]" />
                    <span>How many clues &amp; locations? (Up to 40)</span>
                  </div>
                  <span className="font-mono text-[11px] font-bold text-[#2DD4BF]">
                    {targetClueCount
                      ? `${targetClueCount} stops · up to ${journeyPreview.stats.maxCipherPartsPerSuspect} cipher #/suspect`
                      : `Auto (${journeyPreview.stats.clueCount} stops)`}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mb-2.5">
                  10 suspects in the mystery — split each suspect’s 4-number cipher across up
                  to 4 locations for up to 40 stops.
                </p>
                <div className="grid grid-cols-5 gap-2 mb-2.5">
                  {[
                    { label: 'Auto', desc: 'By time', value: undefined as number | undefined },
                    { label: '10', desc: '1 / suspect', value: 10 },
                    { label: '20', desc: '2 / suspect', value: 20 },
                    { label: '30', desc: '3 / suspect', value: 30 },
                    { label: '40 Max', desc: '4 / suspect', value: 40 },
                  ].map((preset) => {
                    const active = targetClueCount === preset.value;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          playDetentTick();
                          setTargetClueCount(preset.value);
                        }}
                        className={`touch-target rounded-xl p-2 border-2 text-left transition ${
                          active
                            ? 'bg-[#16202A] border-[#2DD4BF] shadow-md shadow-[#2DD4BF]/10'
                            : 'bg-[#0F161D] border-[#2D4255] hover:border-slate-400'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`font-mono text-xs sm:text-sm font-extrabold ${
                              active ? 'text-[#2DD4BF]' : 'text-white'
                            }`}
                          >
                            {preset.label}
                          </span>
                          {active && (
                            <Check className="w-3 h-3 text-[#2DD4BF] shrink-0 stroke-[3]" />
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5 truncate">
                          {preset.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[11px] text-slate-400">4</span>
                  <input
                    type="range"
                    min={4}
                    max={40}
                    step={1}
                    value={targetClueCount ?? journeyPreview.stats.clueCount}
                    onChange={(e) => setTargetClueCount(Number(e.target.value))}
                    aria-label="Number of clues and locations"
                    className="flex-1 accent-[#2DD4BF] cursor-pointer"
                  />
                  <span className="font-mono text-[11px] text-slate-400">40</span>
                </div>
              </div>

              {/* Director Mode (Cinematic Journey Movie) Toggle */}
              <button
                type="button"
                aria-pressed={directorModeEnabled}
                onClick={() => {
                  playDetentTick();
                  setDirectorModeEnabled(!directorModeEnabled);
                }}
                className={`touch-target w-full text-left rounded-2xl p-3.5 border-2 transition flex items-center justify-between gap-3 ${
                  directorModeEnabled
                    ? 'bg-[#0F161D] border-[#2DD4BF] shadow-md shadow-[#2DD4BF]/10'
                    : 'bg-[#0F161D]/60 border-[#2D4255] hover:border-slate-400'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      directorModeEnabled
                        ? 'bg-[#2DD4BF] text-[#0F161D]'
                        : 'bg-[#16202A] text-slate-400 border border-[#2D4255]'
                    }`}
                  >
                    <Clapperboard className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-extrabold text-sm text-white">
                        Director Mode (Journey Movie)
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-extrabold uppercase ${
                          directorModeEnabled
                            ? 'bg-[#2DD4BF]/20 text-[#2DD4BF]'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {directorModeEnabled ? 'ON' : 'OFF'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-300 leading-snug">
                      Guides you where to snap photos &amp; short videos along the walk, then
                      builds a cinematic movie of your adventure at the end.
                    </p>
                  </div>
                </div>
                <div
                  className={`w-12 h-7 rounded-full p-1 transition shrink-0 flex items-center ${
                    directorModeEnabled ? 'bg-[#2DD4BF] justify-end' : 'bg-slate-700 justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-[#0F161D] shadow" />
                </div>
              </button>

              {/* Interactive Manchester Play Area Map with Semi-Transparent Boundary Overlays */}
              <div className="rounded-2xl bg-[#0F161D]/80 border border-[#2D4255] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowWalkOptions((prev) => !prev)}
                  className="w-full touch-target px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#16202A]/60 transition"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <MapPin className="w-4 h-4 text-[#2DD4BF] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white">
                        Manchester Play Area
                      </div>
                      <div className="text-xs text-slate-400 truncate">
                        {journeyPreview.zoneLabel}
                      </div>
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-1 text-xs font-bold text-[#2DD4BF] shrink-0">
                    <span>{showWalkOptions ? 'Hide Map' : 'Show Map'}</span>
                    {showWalkOptions ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </div>
                </button>

                {showWalkOptions && (
                  <div className="px-4 pb-4 pt-3 border-t border-[#2D4255]">
                    <ManchesterZoneMapPicker
                      selectedZone={manchesterZone}
                      onSelectZone={setManchesterZone}
                      requiredClueCount={requiredClueCount}
                    />
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Friendly Ready-to-Play Summary & Primary Action Button */}
          <section
            aria-label="Ready to Play Summary"
            className={`rounded-3xl bg-[#16202A] border-2 p-4 sm:p-5 shadow-xl flex flex-col gap-4 ${
              needsMoreAreas ? 'border-amber-400/80' : 'border-[#2DD4BF]/70'
            }`}
          >
            {!isJoining ? (
              <div className="flex flex-col gap-3">
                <div className="min-w-0">
                  <div
                    className={`font-mono text-[11px] font-extrabold uppercase tracking-wider ${
                      needsMoreAreas ? 'text-amber-300' : 'text-[#2DD4BF]'
                    }`}
                  >
                    {needsMoreAreas ? 'PICK ANOTHER PLAY AREA' : 'READY TO PLAY'}
                  </div>
                  {needsMoreAreas ? (
                    <p className="mt-1 text-sm text-amber-100 leading-relaxed">
                      <strong className="text-white">{journeyPreview.zoneLabel}</strong>{' '}
                      has <strong>{selectedZoneClueCapacity} clues</strong>, but your
                      game needs <strong>{requiredClueCount} clues</strong> (
                      <strong>{missingZoneClues} more</strong>). Pick an additional
                      Manchester area above—or switch to{' '}
                      <button
                        type="button"
                        onClick={() => {
                          playDetentTick();
                          setManchesterZone(MANCHESTER_ALL_ZONES);
                        }}
                        className="underline font-extrabold text-amber-300 hover:text-amber-200"
                      >
                        All Manchester
                      </button>
                      .
                    </p>
                  ) : (
                    <p className="mt-1 text-sm sm:text-base text-slate-100 leading-relaxed">
                      <strong className="text-white">{selectedTrail.title}</strong> ({selectedTrail.mode}) ·{' '}
                      <strong className="text-[#2DD4BF]">
                        {journeyPreview.stats.clueCount} stops
                      </strong>
                      ,{' '}
                      <strong className="text-[#2DD4BF]">
                        {journeyPreview.suspects.length} suspects
                      </strong>
                      ,{' '}
                      <strong className="text-white">
                        {formatDistance(journeyPreview.stats.totalWalkMeters)}
                      </strong>{' '}
                      walk around <strong className="text-white">{journeyPreview.zoneLabel}</strong>{' '}
                      (~{journeyPreview.stats.estimatedTotalMinutes} min total).
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div>
                <div className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-[#2DD4BF]">
                  JOINING A FRIEND’S GAME
                </div>
                <p className="mt-1 text-sm text-slate-200 leading-relaxed">
                  You’ll join team{' '}
                  <strong className="text-[#2DD4BF] font-mono">
                    {cleanedJoinCode || '(enter code above)'}
                  </strong>{' '}
                  as <strong className="text-white">{selectedRole}</strong> and jump straight
                  into their live map and clue board.
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={!canStartMission}
              className="touch-target h-14 rounded-2xl bg-[#2DD4BF] disabled:bg-slate-700 disabled:text-slate-400 text-[#0F161D] font-extrabold text-base uppercase tracking-wider flex items-center justify-center gap-2.5 shadow-xl shadow-[#2DD4BF]/25 hover:bg-[#5EEAD4] active:scale-[0.99] transition"
            >
              {isJoining ? (
                <>
                  <UserPlus className="w-5 h-5" />
                  <span>
                    {cleanedJoinCode
                      ? `Join Team ${cleanedJoinCode}`
                      : 'Enter Friend’s Code to Join'}
                  </span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  <span>Start Mystery</span>
                </>
              )}
            </button>
          </section>
        </form>
      </div>
    </div>
  );
};
