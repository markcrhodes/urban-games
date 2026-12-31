import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Clapperboard,
  Clock,
  Compass,
  Film,
  Footprints,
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
  X,
} from 'lucide-react';
import { MODE_CAPABILITIES } from '../data/extendedModes';
import { DEFAULT_NARRATIVE_MODE, NARRATIVE_MODES, TRAILS } from '../data/trails';
import {
  MANCHESTER_ALL_ZONES,
  buildDynamicManchesterJourney,
} from '../data/manchesterRouteEngine';
import { MANCHESTER_LOCATIONS, MANCHESTER_ZONES } from '../data/manchesterLocations';
import { formatDistance } from '../utils/geo';
import { playDetentTick, playGeofenceLock } from '../utils/tactileFeedback';
import { useGameStore } from '../store/useGameStore';
import { StoryTrailerModal } from './StoryTrailerModal';
import { UrbanGamesLogo } from './UrbanGamesLogo';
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
  friendly: string;
  desc: string;
  color: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'Navigator',
    friendly: 'Map Leader',
    desc: 'Extra GPS & route precision',
    color: '#0EA5E9',
    icon: <Compass className="w-4 h-4" />,
  },
  {
    id: 'Archivist',
    friendly: 'Detective',
    desc: 'Suspect & landmark hints',
    color: '#F59E0B',
    icon: <BookOpen className="w-4 h-4" />,
  },
  {
    id: 'Signal Specialist',
    friendly: 'Codebreaker',
    desc: 'Cipher & signal boosts',
    color: '#22C55E',
    icon: <Radio className="w-4 h-4" />,
  },
];

const DIFFICULTIES: { id: Difficulty; tag: string; color: string }[] = [
  { id: 'Novice', tag: 'Relaxed', color: '#22C55E' },
  { id: 'Investigator', tag: 'Balanced', color: '#0EA5E9' },
  { id: 'Master Sleuth', tag: 'Challenge', color: '#8B5CF6' },
];

const DURATIONS: { id: TrailDuration; label: string }[] = [
  { id: 30, label: '30m' },
  { id: 60, label: '60m' },
  { id: 90, label: '90m' },
  { id: 120, label: '2h' },
];

const WALKING_RADII: { id: WalkingRadiusMeters; label: string }[] = [
  { id: 1000, label: '1 km' },
  { id: 2000, label: '2 km' },
  { id: 4000, label: '4 km' },
  { id: 6000, label: '6 km' },
];

const BADGE_PALETTE: Record<string, { bg: string; text: string }> = {
  'Murder Mystery': { bg: '#FACC15', text: '#14213D' },
  'Paranormal & Ghost Hunt': { bg: '#0EA5E9', text: '#FFFFFF' },
  'Espionage & Cold War Thriller': { bg: '#6366F1', text: '#FFFFFF' },
  'Treasure Hunt & Cryptic Heist': { bg: '#F59E0B', text: '#14213D' },
  'Sci-Fi Survival & Outbreak': { bg: '#22C55E', text: '#FFFFFF' },
  'Culinary & Pub Crawl Quest': { bg: '#FF5A5F', text: '#FFFFFF' },
};

export const SquadCalibrationView: React.FC = () => {
  const startSession = useGameStore((s) => s.startSession);
  const logout = useGameStore((s) => s.logout);
  const openGameTypePicker = useGameStore((s) => s.openGameTypePicker);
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

  const initialCategory: ModeCategory =
    MODE_CAPABILITIES[preferredNarrativeMode ?? DEFAULT_NARRATIVE_MODE]?.category ??
    'mystery';

  const [categoryFilter, setCategoryFilter] = useState<'all' | ModeCategory>(
    initialCategory
  );
  const [narrativeMode, setNarrativeMode] = useState<NarrativeMode>(
    preferredNarrativeMode ?? DEFAULT_NARRATIVE_MODE
  );
  const [playMode, setPlayMode] = useState<'host' | 'join'>('host');
  const [squadName, setSquadName] = useState('The Night Owls');
  const [joinCode, setJoinCode] = useState('');
  const [selectedRole, setSelectedRole] = useState<Role>('Navigator');
  const [difficulty, setDifficulty] = useState<Difficulty>('Investigator');
  const [durationMinutes, setDurationMinutes] = useState<TrailDuration>(60);
  const [walkingRadiusMeters, setWalkingRadiusMeters] =
    useState<WalkingRadiusMeters>(1000);
  const [manchesterZone, setManchesterZone] = useState<string>(MANCHESTER_ALL_ZONES);

  const [launchSheetOpen, setLaunchSheetOpen] = useState(false);
  const [trailerOpen, setTrailerOpen] = useState(false);

  // Sync preferred mode & deep-link invite codes
  useEffect(() => {
    if (preferredNarrativeMode) {
      setNarrativeMode(preferredNarrativeMode);
      const cat = MODE_CAPABILITIES[preferredNarrativeMode]?.category;
      if (cat) setCategoryFilter(cat);
    }
  }, [preferredNarrativeMode]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const urlSession = params.get('session');
    const urlMode = params.get('mode') as NarrativeMode | null;
    if (urlSession) {
      setJoinCode(urlSession.toUpperCase());
      setPlayMode('join');
      setLaunchSheetOpen(true);
    }
    if (urlMode && NARRATIVE_MODES.includes(urlMode)) {
      setNarrativeMode(urlMode);
    }
  }, []);

  const visibleModes = useMemo(() => {
    if (categoryFilter === 'all') return NARRATIVE_MODES;
    return NARRATIVE_MODES.filter(
      (m) => MODE_CAPABILITIES[m]?.category === categoryFilter
    );
  }, [categoryFilter]);

  const selectedTrail = TRAILS[narrativeMode];
  const journeyPreview = useMemo(
    () =>
      buildDynamicManchesterJourney({
        trail: selectedTrail,
        durationMinutes,
        walkingRadiusMeters,
        difficulty,
        zone: manchesterZone,
      }),
    [selectedTrail, durationMinutes, walkingRadiusMeters, difficulty, manchesterZone]
  );

  const isJoining = playMode === 'join';
  const cleanedJoinCode = joinCode.trim().toUpperCase();
  const canStart = !isJoining || cleanedJoinCode.length >= 3;

  const handleOpenQuickLaunch = (mode: NarrativeMode) => {
    playDetentTick();
    setNarrativeMode(mode);
    setPlayMode('host');
    setLaunchSheetOpen(true);
  };

  const handleOpenTrailer = (mode: NarrativeMode) => {
    playDetentTick();
    setNarrativeMode(mode);
    setTrailerOpen(true);
  };

  const handleDeploy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canStart) return;
    playGeofenceLock();
    startSession({
      sessionId: isJoining ? cleanedJoinCode : undefined,
      squadName: squadName.trim() || 'The Night Owls',
      selectedRole,
      difficulty,
      narrativeMode,
      durationMinutes,
      walkingRadiusMeters,
      directorModeEnabled,
      manchesterZone,
      theme: appTheme,
    });
  };

  return (
    <div className="min-h-[100dvh] bg-gradient-to-b from-[#182235] via-[#1B2840] to-[#131C2E] text-slate-50 px-4 sm:px-6 safe-top safe-bottom py-5 sm:py-7 overflow-y-auto relative">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 ug-halftone opacity-50" />
      <div className="relative z-10 max-w-6xl mx-auto flex flex-col gap-5">
        {/* Illustrated Twilight Arcade Header */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <UrbanGamesLogo size="md" />
            <div className="min-w-0">
              <div className="font-mono text-[11px] font-extrabold uppercase tracking-widest text-[#22D3EE]">
                Urban Games Arcade
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight truncate drop-shadow-[0_3px_0_#0B1120]">
                Pick Your Adventure!
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playDetentTick();
                setPlayMode('join');
                setLaunchSheetOpen(true);
              }}
              className="ug-comic-btn touch-target px-3.5 rounded-2xl bg-[#22D3EE] text-[#0B1120] font-display font-bold text-xs sm:text-sm flex items-center gap-1.5"
            >
              <UserPlus className="w-4 h-4" />
              <span>Join Friend</span>
            </button>

            <button
              type="button"
              onClick={openGameTypePicker}
              className="ug-comic-btn touch-target px-3 rounded-2xl bg-[#FFFDF4] text-[#0B1120] font-display font-bold text-xs flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4 text-[#0284C7]" />
              <span className="hidden sm:inline">Styles</span>
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              aria-label="Toggle Game Sound"
              className="ug-comic-btn touch-target w-11 rounded-2xl bg-[#FFFDF4] text-[#0B1120] flex items-center justify-center"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#16A34A]" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
            </button>

            <button
              type="button"
              onClick={logout}
              aria-label="Log Out to Welcome"
              className="ug-comic-btn touch-target w-11 rounded-2xl bg-[#FFFDF4] text-[#0B1120] flex items-center justify-center"
            >
              <LogOut className="w-4 h-4 text-rose-600" />
            </button>
          </div>
        </header>

        {/* Active Game Resume Card */}
        {session && (
          <section className="ug-comic-card rounded-3xl bg-[#FEF9C3] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="font-mono text-xs font-extrabold uppercase text-[#0B1120]">
                GAME IN PROGRESS · {session.sessionId}
              </div>
              <div className="font-display text-lg font-bold text-[#0B1120]">
                {session.squadName} — {session.narrativeMode}
              </div>
              <div className="text-xs font-bold text-[#334155]">
                {session.selectedRole} · {session.unlockedClues.length}/
                {getActiveWaypoints().length} Clues Found
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={resetSession}
                aria-label="Discard active game"
                className="ug-comic-btn touch-target w-11 rounded-2xl bg-[#FFFDF4] text-rose-600 flex items-center justify-center"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={resumeSession}
                className="ug-comic-btn touch-target px-5 rounded-2xl bg-[#22C55E] text-[#0B1120] font-display font-bold text-sm flex items-center gap-1.5"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Resume Game</span>
              </button>
            </div>
          </section>
        )}

        {/* Comic Category Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { id: 'all' as const, label: `All Games (${NARRATIVE_MODES.length})` },
            { id: 'mystery' as const, label: 'Mystery Trails (6)' },
            { id: 'adventure' as const, label: 'AR & Action (4)' },
            { id: 'multi-team' as const, label: 'Multi-Team (2)' },
          ].map((tab) => {
            const active = categoryFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  playDetentTick();
                  setCategoryFilter(tab.id);
                }}
                className={`ug-comic-btn shrink-0 min-h-[42px] px-4 rounded-2xl font-display font-bold text-xs sm:text-sm ${
                  active
                    ? 'bg-[#FACC15] text-[#0B1120]'
                    : 'bg-[#1E2B42] text-slate-100 hover:bg-[#263654]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Illustrated Cream Comic Adventure Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 pb-6">
          {visibleModes.map((mode) => {
            const trail = TRAILS[mode];
            const badge = BADGE_PALETTE[mode] ?? {
              bg: '#22D3EE',
              text: '#0B1120',
            };
            const isSelected = narrativeMode === mode;

            return (
              <article
                key={mode}
                className={`ug-comic-card rounded-3xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-1 ${
                  isSelected ? 'ring-4 ring-[#FACC15]' : ''
                }`}
              >
                {/* Cover Artwork (tap opens Quick-Launch) */}
                <button
                  type="button"
                  onClick={() => handleOpenQuickLaunch(mode)}
                  className="relative h-44 w-full overflow-hidden bg-[#0B1120] border-b-[2.5px] border-[#0B1120] text-left group focus:outline-none"
                >
                  {trail.coverImage && (
                    <img
                      src={trail.coverImage}
                      alt={trail.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120]/90 via-transparent to-transparent" />
                  <span
                    className="absolute top-3 left-3 px-3 py-1 rounded-xl font-display font-bold text-xs border-2 border-[#0B1120] shadow-[3px_3px_0_0_#0B1120] -rotate-1"
                    style={{ backgroundColor: badge.bg, color: badge.text }}
                  >
                    {mode}
                  </span>
                  <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                    <h2 className="font-display text-xl font-bold leading-tight drop-shadow-[0_2px_0_#0B1120]">
                      {trail.title}
                    </h2>
                  </div>
                </button>

                {/* Card Body + 2 Clear Comic Actions */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <p className="text-xs sm:text-sm font-semibold text-[#334155] leading-snug line-clamp-2">
                      {trail.subtitle}
                    </p>
                    <div className="mt-2 flex items-center gap-1.5 text-xs font-bold text-[#475569]">
                      <MapPin className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                      <span className="truncate">{trail.districtName}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => handleOpenTrailer(mode)}
                      className="ug-comic-btn min-h-[44px] rounded-xl bg-[#22D3EE] text-[#0B1120] font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5"
                    >
                      <Film className="w-4 h-4" />
                      <span>Trailer</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenQuickLaunch(mode)}
                      className="ug-comic-btn min-h-[44px] rounded-xl bg-[#FACC15] text-[#0B1120] font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>Play!</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      </div>

      {/* ================================================================
          PLAYFUL "READY TO PLAY?" QUICK-LAUNCH SHEET (ZERO LONG FORMS!)
         ================================================================ */}
      {launchSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Quick Launch Adventure"
          className="fixed inset-0 z-[1050] bg-[#14213D]/60 backdrop-blur-sm flex items-end sm:items-center justify-center safe-inset-modal"
        >
          <div
            aria-hidden="true"
            onClick={() => setLaunchSheetOpen(false)}
            className="absolute inset-0"
          />

          <form
            onSubmit={handleDeploy}
            className="relative z-10 w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-3xl bg-white border-2 border-[#14213D] shadow-[0_12px_40px_rgba(20,33,61,0.35)] flex flex-col"
          >
            {/* Colourful Sheet Header with Cover Art */}
            <div className="relative h-32 w-full overflow-hidden bg-slate-900 shrink-0">
              {selectedTrail.coverImage && (
                <img
                  src={selectedTrail.coverImage}
                  alt={selectedTrail.title}
                  className="w-full h-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#14213D]/95 via-[#14213D]/40 to-transparent" />
              <button
                type="button"
                onClick={() => setLaunchSheetOpen(false)}
                aria-label="Close Quick Launch"
                className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/95 text-[#14213D] flex items-center justify-center shadow-md hover:scale-105 transition"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="absolute bottom-3 left-4 right-14 text-white">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#FACC15]">
                  {isJoining ? 'Join a Friend’s Squad' : selectedTrail.mode}
                </div>
                <h2 className="font-display text-2xl font-bold leading-tight truncate">
                  {isJoining ? 'Enter Friend’s Code' : selectedTrail.title}
                </h2>
              </div>
            </div>

            {/* Compact Bite-Sized Controls */}
            <div className="p-4 sm:p-5 flex flex-col gap-4">
              {/* Solo/Host vs Join 2-Way Toggle */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#F4F7FB] border-2 border-[#DCE6F2]">
                <button
                  type="button"
                  onClick={() => {
                    playDetentTick();
                    setPlayMode('host');
                  }}
                  className={`min-h-[42px] rounded-xl font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition ${
                    !isJoining
                      ? 'bg-[#0EA5E9] text-white shadow'
                      : 'text-[#4A5D7A] hover:text-[#14213D]'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>Start New Game</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playDetentTick();
                    setPlayMode('join');
                  }}
                  className={`min-h-[42px] rounded-xl font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition ${
                    isJoining
                      ? 'bg-[#0EA5E9] text-white shadow'
                      : 'text-[#4A5D7A] hover:text-[#14213D]'
                  }`}
                >
                  <Link2 className="w-4 h-4" />
                  <span>Join With Code</span>
                </button>
              </div>

              {/* Team Name or Friend Code */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {isJoining && (
                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-extrabold text-[#334155]">
                      Friend’s Code
                    </span>
                    <input
                      type="text"
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      maxLength={12}
                      required={isJoining}
                      placeholder="e.g. MT-7K2P"
                      className="h-12 px-3.5 rounded-2xl bg-[#F4F7FB] border-2 border-[#0EA5E9] focus:outline-none font-mono font-extrabold text-[#0284C7] uppercase"
                    />
                  </label>
                )}

                <label className={`flex flex-col gap-1 ${isJoining ? '' : 'sm:col-span-2'}`}>
                  <span className="text-xs font-extrabold text-[#334155]">
                    {isJoining ? 'Your Name' : 'Team Name'}
                  </span>
                  <input
                    type="text"
                    value={squadName}
                    onChange={(e) => setSquadName(e.target.value)}
                    maxLength={28}
                    required
                    placeholder="e.g. The Night Owls"
                    className="h-12 px-3.5 rounded-2xl bg-[#F4F7FB] border-2 border-[#DCE6F2] focus:border-[#0EA5E9] focus:outline-none font-bold text-[#14213D]"
                  />
                </label>
              </div>

              {/* Time & Distance Chunky Pills (Host / Solo) */}
              {!isJoining && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="text-xs font-extrabold text-[#334155] flex items-center gap-1.5 mb-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#0EA5E9]" />
                      <span>Play Time</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {DURATIONS.map((d) => {
                        const active = durationMinutes === d.id;
                        return (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => {
                              playDetentTick();
                              setDurationMinutes(d.id);
                            }}
                            className={`min-h-[42px] rounded-xl font-mono text-xs font-extrabold border-2 transition ${
                              active
                                ? 'bg-[#0EA5E9] text-white border-[#0369A1] shadow-sm'
                                : 'bg-[#F4F7FB] text-[#334155] border-[#DCE6F2] hover:border-[#0EA5E9]'
                            }`}
                          >
                            {d.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-extrabold text-[#334155] flex items-center gap-1.5 mb-1.5">
                      <Footprints className="w-3.5 h-3.5 text-[#22C55E]" />
                      <span>Walk Distance</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {WALKING_RADII.map((r) => {
                        const active = walkingRadiusMeters === r.id;
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => {
                              playDetentTick();
                              setWalkingRadiusMeters(r.id);
                            }}
                            className={`min-h-[42px] rounded-xl font-mono text-xs font-extrabold border-2 transition ${
                              active
                                ? 'bg-[#22C55E] text-white border-[#15803D] shadow-sm'
                                : 'bg-[#F4F7FB] text-[#334155] border-[#DCE6F2] hover:border-[#22C55E]'
                            }`}
                          >
                            {r.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Your Role */}
              <div>
                <div className="text-xs font-extrabold text-[#334155] mb-1.5">
                  Your Superpower Role
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {ROLES.map((r) => {
                    const active = selectedRole === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          playDetentTick();
                          setSelectedRole(r.id);
                        }}
                        className={`p-2.5 rounded-2xl border-2 text-left transition flex flex-col gap-1 ${
                          active
                            ? 'bg-[#E0F2FE] border-[#0EA5E9] shadow-sm'
                            : 'bg-[#F4F7FB] border-[#DCE6F2] hover:border-[#0EA5E9]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span style={{ color: r.color }}>{r.icon}</span>
                          {active && <Check className="w-3.5 h-3.5 text-[#0284C7] stroke-[3]" />}
                        </div>
                        <div className="font-display font-bold text-xs text-[#14213D] leading-tight">
                          {r.friendly}
                        </div>
                        <div className="text-[10px] font-semibold text-[#4A5D7A] leading-tight">
                          {r.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Difficulty & Manchester Area (Host / Solo) */}
              {!isJoining && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="text-xs font-extrabold text-[#334155] mb-1.5">
                      Difficulty
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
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
                            className={`min-h-[42px] px-1.5 rounded-xl border-2 text-center transition ${
                              active
                                ? 'bg-[#14213D] text-white border-[#14213D]'
                                : 'bg-[#F4F7FB] text-[#334155] border-[#DCE6F2]'
                            }`}
                          >
                            <div className="text-[11px] font-extrabold leading-tight">
                              {d.id.split(' ')[0]}
                            </div>
                            <div className="text-[9px] opacity-80">{d.tag}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-extrabold text-[#334155] mb-1.5">
                      Manchester Area
                    </div>
                    <select
                      value={manchesterZone}
                      onChange={(e) => setManchesterZone(e.target.value)}
                      aria-label="Manchester Area"
                      className="w-full h-[42px] px-3 rounded-xl bg-[#F4F7FB] border-2 border-[#DCE6F2] focus:border-[#0EA5E9] focus:outline-none text-xs font-extrabold text-[#14213D]"
                    >
                      <option value={MANCHESTER_ALL_ZONES}>
                        All Manchester ({MANCHESTER_LOCATIONS.length} sites)
                      </option>
                      {MANCHESTER_ZONES.map((z) => (
                        <option key={z} value={z}>
                          {z}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* Fun Director Movie Toggle */}
              {!isJoining && (
                <button
                  type="button"
                  onClick={() => {
                    playDetentTick();
                    setDirectorModeEnabled(!directorModeEnabled);
                  }}
                  className={`rounded-2xl p-3 border-2 flex items-center justify-between gap-2 text-left transition ${
                    directorModeEnabled
                      ? 'bg-[#FEF9C3] border-[#FACC15]'
                      : 'bg-[#F4F7FB] border-[#DCE6F2]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Clapperboard className="w-5 h-5 text-[#CA8A04] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-[#14213D]">
                        Director Mode Journey Movie
                      </div>
                      <div className="text-[11px] font-semibold text-[#4A5D7A] truncate">
                        Snap fun photos &amp; clips along the walk to auto-make a movie!
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full font-mono text-[10px] font-extrabold shrink-0 ${
                      directorModeEnabled
                        ? 'bg-[#22C55E] text-white'
                        : 'bg-slate-300 text-slate-700'
                    }`}
                  >
                    {directorModeEnabled ? 'ON' : 'OFF'}
                  </span>
                </button>
              )}

              {/* Live Route Summary + Giant Chunky 3D LET'S GO! Button */}
              {!isJoining && (
                <div className="rounded-2xl bg-[#F0F9FF] border-2 border-[#BAE6FD] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-extrabold text-[#0369A1]">
                  <span>
                    {journeyPreview.stats.clueCount} Stops ·{' '}
                    {journeyPreview.suspects.length} Suspects
                  </span>
                  <span className="font-mono">
                    {formatDistance(journeyPreview.stats.totalWalkMeters)} · ~
                    {journeyPreview.stats.estimatedTotalMinutes}m
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={!canStart}
                style={
                  canStart
                    ? ({
                        '--ug-lip': '#15803D',
                        boxShadow: '0 5px 0 0 #15803D',
                      } as React.CSSProperties)
                    : undefined
                }
                className="ug-btn-3d touch-target h-14 rounded-2xl bg-[#22C55E] hover:bg-[#16A34A] disabled:bg-slate-300 disabled:text-slate-500 text-white font-display font-bold text-lg tracking-wide flex items-center justify-center gap-2"
              >
                <Sparkles className="w-5 h-5" />
                <span>{isJoining ? 'JOIN SQUAD!' : 'LET’S GO!'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 4-Act Story Trailer Modal */}
      {trailerOpen && (
        <StoryTrailerModal
          trail={selectedTrail}
          clueCount={journeyPreview.stats.clueCount}
          suspectCount={journeyPreview.suspects.length}
          totalWalkMeters={journeyPreview.stats.totalWalkMeters}
          estimatedTotalMinutes={journeyPreview.stats.estimatedTotalMinutes}
          initialMuted={!soundEnabled}
          onClose={() => setTrailerOpen(false)}
          onAcceptMission={() => {
            setTrailerOpen(false);
            setPlayMode('host');
            setLaunchSheetOpen(true);
          }}
        />
      )}
    </div>
  );
};
