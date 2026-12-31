import React, { useState } from 'react';
import {
  ArrowDown,
  Check,
  ChevronRight,
  Clock,
  CloudOff,
  Eye,
  Film,
  Flame,
  Footprints,
  Ghost,
  KeyRound,
  MapPin,
  Play,
  ShieldAlert,
  Sparkles,
  Users,
  Utensils,
} from 'lucide-react';
import { MODE_CAPABILITIES } from '../data/extendedModes';
import { NARRATIVE_MODES, TRAILS } from '../data/trails';
import { useGameStore } from '../store/useGameStore';
import { formatDistance } from '../utils/geo';
import { playDetentTick } from '../utils/tactileFeedback';
import { GameTypeGuideDropdown } from './GameTypeGuideDropdown';
import { StoryTrailerModal } from './StoryTrailerModal';
import type { ModeCategory, NarrativeMode, TrailDefinition } from '../types/mystery';

interface ModeVisualMeta {
  shortLabel: string;
  vibeTag: string;
  icon: React.ReactNode;
}

const MODE_VISUALS: Record<NarrativeMode, ModeVisualMeta> = {
  'Murder Mystery': {
    shortLabel: 'Murder Mystery',
    vibeTag: 'Gaslit Noir',
    icon: <Flame className="w-3.5 h-3.5" />,
  },
  'Paranormal & Ghost Hunt': {
    shortLabel: 'Paranormal',
    vibeTag: 'Supernatural',
    icon: <Ghost className="w-3.5 h-3.5" />,
  },
  'Espionage & Cold War Thriller': {
    shortLabel: 'Espionage',
    vibeTag: 'Cold War Spy',
    icon: <Eye className="w-3.5 h-3.5" />,
  },
  'Treasure Hunt & Cryptic Heist': {
    shortLabel: 'Cryptic Heist',
    vibeTag: 'Vault Caper',
    icon: <KeyRound className="w-3.5 h-3.5" />,
  },
  'Sci-Fi Survival & Outbreak': {
    shortLabel: 'Sci-Fi Outbreak',
    vibeTag: 'Bio-Thriller',
    icon: <ShieldAlert className="w-3.5 h-3.5" />,
  },
  'Culinary & Pub Crawl Quest': {
    shortLabel: 'Pub & Culinary',
    vibeTag: 'Social Quest',
    icon: <Utensils className="w-3.5 h-3.5" />,
  },
  'The Relic Hunt': {
    shortLabel: 'The Relic Hunt',
    vibeTag: 'Artifact Assembly',
    icon: <KeyRound className="w-3.5 h-3.5" />,
  },
  'The Chrono-Anomaly': {
    shortLabel: 'Chrono-Anomaly',
    vibeTag: 'Past ↔ Present',
    icon: <Clock className="w-3.5 h-3.5" />,
  },
  'The Reverse Heist': {
    shortLabel: 'Reverse Heist',
    vibeTag: 'Stealth Grid',
    icon: <ShieldAlert className="w-3.5 h-3.5" />,
  },
  'AR Cryptozoology': {
    shortLabel: 'AR Cryptozoology',
    vibeTag: 'Creature Scanner',
    icon: <Eye className="w-3.5 h-3.5" />,
  },
  Risk: {
    shortLabel: 'City Risk',
    vibeTag: '2 Teams · Preview',
    icon: <Flame className="w-3.5 h-3.5" />,
  },
  'Asset Extraction': {
    shortLabel: 'Asset Extraction',
    vibeTag: '2+ Teams · Preview',
    icon: <ShieldAlert className="w-3.5 h-3.5" />,
  },
};

interface GameModeSelectorProps {
  selectedMode: NarrativeMode;
  onSelectMode: (mode: NarrativeMode) => void;
  selectedTrail: TrailDefinition;
  clueCount: number;
  suspectCount: number;
  totalWalkMeters: number;
  estimatedTotalMinutes: number;
  lockedCategory?: ModeCategory;
  onContinueToSetup?: () => void;
}

export const GameModeSelector: React.FC<GameModeSelectorProps> = ({
  selectedMode,
  onSelectMode,
  selectedTrail,
  clueCount,
  suspectCount,
  totalWalkMeters,
  estimatedTotalMinutes,
  lockedCategory,
  onContinueToSetup,
}) => {
  const [trailerOpen, setTrailerOpen] = useState(false);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const [categoryFilter, setCategoryFilter] = useState<'all' | ModeCategory>(
    lockedCategory ?? 'all'
  );
  const effectiveCategory = lockedCategory ?? categoryFilter;
  const activeAccent = selectedTrail.accentHex ?? '#2DD4BF';
  const activeVisual = MODE_VISUALS[selectedMode];
  const activeCapability = MODE_CAPABILITIES[selectedMode];

  const visibleModes = NARRATIVE_MODES.filter((mode) =>
    effectiveCategory === 'all'
      ? true
      : MODE_CAPABILITIES[mode].category === effectiveCategory
  );

  const handleSelect = (mode: NarrativeMode) => {
    playDetentTick();
    onSelectMode(mode);
    setTrailerOpen(true);
  };

  return (
    <section
      aria-label="Game Type and Mystery Trail Selection"
      className="rounded-3xl bg-[#121922] border border-[#263547] p-4 sm:p-6 shadow-2xl shadow-black/50"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
        <div>
          <div className="inline-flex items-center gap-2 font-mono text-xs font-extrabold uppercase tracking-widest text-[#2DD4BF]">
            <span>Step 1 · Pick Your Game Mode</span>
            <span className="px-2 py-0.5 rounded-full bg-[#2DD4BF]/15 border border-[#2DD4BF]/40 text-[10px]">
              {visibleModes.length} MODES
            </span>
          </div>
          <h2 className="font-display mt-1.5 text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Choose Your Adventure
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-300">
            Pick a theme below — each one turns Manchester into a different story, cast of suspects, and walking trail.
          </p>
        </div>

        <div
          className="inline-flex items-center gap-2 self-start sm:self-auto px-3 py-1.5 rounded-xl bg-[#0B1117] border font-mono text-xs font-bold shrink-0"
          style={{
            borderColor: `${activeAccent}66`,
            color: activeAccent,
          }}
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>CLUES &amp; SUSPECTS SCALE WITH DURATION &amp; DISTANCE</span>
        </div>
      </div>

      {/* Category Filter Pills (shown only when not locked to a specific Game Type Home) */}
      {!lockedCategory && (
        <div className="flex flex-wrap items-center gap-2 mb-4">
          {[
            { id: 'all' as const, label: 'All Modes (12)' },
            { id: 'mystery' as const, label: 'Mystery Stories (6)' },
            { id: 'adventure' as const, label: 'Special Modes (4)' },
            { id: 'multi-team' as const, label: 'Multi-Team Preview (2)' },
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
                className={`min-h-[38px] px-3 rounded-xl border font-mono text-xs font-extrabold transition ${
                  active
                    ? 'bg-[#2DD4BF] text-[#0F161D] border-[#2DD4BF]'
                    : 'bg-[#0B1117] text-slate-300 border-[#2D4255] hover:border-slate-400'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Marketing-Style Non-Technical Game Type Guide Dropdown */}
      <GameTypeGuideDropdown key={effectiveCategory} category={effectiveCategory} />

      {/* Full-Bleed Cinematic Poster Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {visibleModes.map((mode, index) => {
          const trail = TRAILS[mode];
          const active = selectedMode === mode;
          const accent = trail.accentHex ?? '#2DD4BF';
          const visual = MODE_VISUALS[mode];
          const capability = MODE_CAPABILITIES[mode];
          const cardNumber = String(index + 1).padStart(2, '0');

          return (
            <button
              key={mode}
              type="button"
              aria-pressed={active}
              onClick={() => handleSelect(mode)}
              style={{
                borderColor: active ? accent : undefined,
                boxShadow: active
                  ? `0 14px 36px -10px ${accent}55, 0 0 0 1px ${accent}55`
                  : undefined,
              }}
              className={`group touch-target relative min-h-[248px] sm:min-h-[268px] w-full text-left rounded-2xl overflow-hidden border-2 transition-all duration-300 flex flex-col justify-between focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 active:scale-[0.985] ${
                active
                  ? '-translate-y-0.5 bg-[#0A0F15]'
                  : 'border-[#2D4255] bg-[#0B1117] hover:border-slate-400 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-black/50'
              }`}
            >
              {/* Full-Bleed Cover Artwork */}
              {trail.coverImage && (
                <img
                  src={trail.coverImage}
                  alt={trail.title}
                  loading="lazy"
                  className={`absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out ${
                    active
                      ? 'scale-[1.04] brightness-100'
                      : 'scale-100 brightness-[0.82] group-hover:scale-[1.06] group-hover:brightness-95'
                  }`}
                />
              )}

              {/* Atmospheric Scrims for Effortless Sunlight Contrast */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#080D12]/80 via-[#080D12]/15 to-[#080D12]/95"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-[#080D12] via-[#080D12]/85 to-transparent"
              />

              {/* Subtle Accent Glow Wash when Active or Hovered */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
                  active ? 'opacity-100' : 'opacity-0 group-hover:opacity-60'
                }`}
                style={{
                  background: `radial-gradient(circle at 85% 15%, ${accent}2E 0%, transparent 55%), linear-gradient(to top, ${accent}22 0%, transparent 45%)`,
                }}
              />

              {/* Glowing Top Accent Bar on Selected Card */}
              {active && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-1 z-20"
                  style={{
                    backgroundColor: accent,
                    boxShadow: `0 0 14px ${accent}`,
                  }}
                />
              )}

              {/* Card Top Row: Genre Pill & Active/Index Badge */}
              <div className="relative z-10 p-3.5 flex items-center justify-between gap-2">
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#080D12]/80 backdrop-blur-md border font-mono text-[10px] font-extrabold uppercase tracking-wider shadow-md"
                  style={{
                    color: accent,
                    borderColor: `${accent}88`,
                  }}
                >
                  {visual.icon}
                  <span>{visual.shortLabel}</span>
                </span>

                {active ? (
                  <span
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#080D12] shadow-lg"
                    style={{ backgroundColor: accent }}
                  >
                    <Check className="w-3 h-3 stroke-[3]" />
                    <span>Selected</span>
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-[#080D12]/70 backdrop-blur-md border border-white/15 font-mono text-[10px] font-bold text-slate-300">
                    {cardNumber}
                  </span>
                )}
              </div>

              {/* Card Bottom Content: Title, Subtitle & District Footer */}
              <div className="relative z-10 p-4 pt-8 flex flex-col">
                <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-widest">
                  <span style={{ color: accent }}>{visual.vibeTag}</span>
                  {capability.status === 'cloud-placeholder' && (
                    <CloudOff className="w-3 h-3 text-amber-300 shrink-0" />
                  )}
                  <span className="text-slate-500">·</span>
                  <span className="text-slate-300/90 truncate">{trail.caseCode}</span>
                </div>

                <h3 className="font-display mt-1 text-xl sm:text-[22px] font-bold text-white leading-tight tracking-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
                  {trail.title}
                </h3>

                <p className="mt-1 text-xs text-slate-200/90 leading-snug line-clamp-2">
                  {trail.subtitle}
                </p>

                <div className="mt-3 pt-2.5 border-t border-white/15 flex items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1 text-slate-300 min-w-0">
                    <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
                    <span className="truncate">{trail.districtName}</span>
                  </span>

                  <span
                    className={`inline-flex items-center gap-1 font-mono text-[10px] font-extrabold uppercase tracking-wider shrink-0 transition-transform duration-200 ${
                      active ? '' : 'text-slate-200 group-hover:translate-x-0.5'
                    }`}
                    style={{ color: active ? accent : undefined }}
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>{active ? 'Trailer' : 'Watch'}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Featured Selected Mission Dossier Spotlight */}
      <div
        className="mt-5 relative rounded-2xl overflow-hidden border-2 bg-[#0B1117] transition-all duration-300"
        style={{
          borderColor: `${activeAccent}88`,
          boxShadow: `0 12px 32px -12px ${activeAccent}35`,
        }}
      >
        {/* Subtle Ambient Cover Backdrop on Desktop Right Side */}
        {selectedTrail.coverImage && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-full sm:w-3/5 opacity-25 sm:opacity-35"
          >
            <img
              src={selectedTrail.coverImage}
              alt=""
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0B1117] via-[#0B1117]/80 to-[#0B1117]/30" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B1117] via-transparent to-[#0B1117]/60" />
          </div>
        )}

        <div className="relative z-10 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-mono text-[10px] font-extrabold uppercase tracking-widest text-[#080D12]"
                style={{ backgroundColor: activeAccent }}
              >
                {activeVisual.icon}
                <span>Selected Mission Briefing</span>
              </span>
              <span className="font-mono text-[11px] font-bold text-slate-300">
                {selectedTrail.mode}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playDetentTick();
                  setTrailerOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#16202A]/90 border hover:border-white/60 text-xs font-bold text-white transition active:scale-95"
                style={{ borderColor: `${activeAccent}80` }}
              >
                <Film className="w-3.5 h-3.5" style={{ color: activeAccent }} />
                <span>Watch Trailer</span>
              </button>

              {onContinueToSetup && (
                <button
                  type="button"
                  onClick={onContinueToSetup}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#16202A]/90 border border-[#2D4255] hover:border-white/50 text-xs font-bold text-white transition active:scale-95"
                >
                  <span>Next: Team &amp; Role</span>
                  <ArrowDown className="w-3.5 h-3.5" style={{ color: activeAccent }} />
                </button>
              )}
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-2">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                {selectedTrail.title}
              </h3>
              <span className="font-mono text-xs text-slate-400">
                {selectedTrail.caseCode}
              </span>
            </div>

            <p
              className="text-sm sm:text-[15px] text-slate-200 leading-relaxed pl-3.5 border-l-2 max-w-3xl"
              style={{ borderColor: activeAccent }}
            >
              {selectedTrail.briefing}
            </p>
            {activeCapability.placeholderNote && (
              <div className="mt-2 rounded-xl bg-amber-950/60 border border-amber-400/60 px-3 py-2 text-xs text-amber-200 flex items-center gap-2 max-w-3xl">
                <CloudOff className="w-4 h-4 shrink-0 text-amber-300" />
                <span>{activeCapability.placeholderNote}</span>
              </div>
            )}
          </div>

          {/* Quick Mission Telemetry Pills */}
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-xl bg-[#141E28]/90 backdrop-blur-sm border border-[#2D4255] px-3 py-2 flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 shrink-0" style={{ color: activeAccent }} />
              <div className="min-w-0">
                <div className="font-mono text-[10px] uppercase text-slate-400">
                  Clues (By Distance)
                </div>
                <div className="font-mono text-xs sm:text-sm font-extrabold text-white truncate">
                  {clueCount} Clues
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#141E28]/90 backdrop-blur-sm border border-[#2D4255] px-3 py-2 flex items-center gap-2.5">
              <Users className="w-4 h-4 shrink-0" style={{ color: activeAccent }} />
              <div className="min-w-0">
                <div className="font-mono text-[10px] uppercase text-slate-400">
                  Cast (By Duration)
                </div>
                <div className="font-mono text-xs sm:text-sm font-extrabold text-white truncate">
                  {suspectCount} Suspects
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#141E28]/90 backdrop-blur-sm border border-[#2D4255] px-3 py-2 flex items-center gap-2.5">
              <Footprints className="w-4 h-4 shrink-0" style={{ color: activeAccent }} />
              <div className="min-w-0">
                <div className="font-mono text-[10px] uppercase text-slate-400">Trail Walk</div>
                <div className="font-mono text-xs sm:text-sm font-extrabold text-white truncate">
                  {formatDistance(totalWalkMeters)}
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#141E28]/90 backdrop-blur-sm border border-[#2D4255] px-3 py-2 flex items-center gap-2.5">
              <Clock className="w-4 h-4 shrink-0" style={{ color: activeAccent }} />
              <div className="min-w-0">
                <div className="font-mono text-[10px] uppercase text-slate-400">Est. Time</div>
                <div className="font-mono text-xs sm:text-sm font-extrabold text-white truncate">
                  ~{estimatedTotalMinutes} min
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {trailerOpen && (
        <StoryTrailerModal
          trail={selectedTrail}
          clueCount={clueCount}
          suspectCount={suspectCount}
          totalWalkMeters={totalWalkMeters}
          estimatedTotalMinutes={estimatedTotalMinutes}
          initialMuted={!soundEnabled}
          onClose={() => setTrailerOpen(false)}
          onAcceptMission={() => {
            setTrailerOpen(false);
            onContinueToSetup?.();
          }}
        />
      )}
    </section>
  );
};
