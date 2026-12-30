import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Play,
  Sparkles,
  Swords,
} from 'lucide-react';
import { MODE_CAPABILITIES } from '../data/extendedModes';
import { NARRATIVE_MODES, TRAILS } from '../data/trails';
import { useGameStore } from '../store/useGameStore';
import type { ModeCategory, NarrativeMode } from '../types/mystery';
import { playDetentTick, playGeofenceLock } from '../utils/tactileFeedback';
import { UrbanGamesLogo } from './UrbanGamesLogo';

interface GameTypeCardMeta {
  category: ModeCategory;
  title: string;
  subtitle: string;
  description: string;
  leadMode: NarrativeMode;
  accent: string;
  badge: string;
  icon: React.ReactNode;
}

const GAME_TYPE_CARDS: GameTypeCardMeta[] = [
  {
    category: 'mystery',
    title: 'Classic Mystery Trails',
    subtitle: '6 Story-Driven Investigations',
    description:
      'Follow Manchester landmark clues, crack 4-digit monument ciphers, and rule out suspects 1-for-1 on your shared Elimination Board.',
    leadMode: 'Murder Mystery',
    accent: '#2DD4BF',
    badge: '1 TEAM · 6 STORIES',
    icon: <Compass className="w-6 h-6" />,
  },
  {
    category: 'adventure',
    title: 'Interactive Adventure & AR',
    subtitle: '4 Specialist Mechanics',
    description:
      'Assemble relic fragments, slide between Past & Present timelines, dodge security grids, or scan habitats for AR cryptids.',
    leadMode: 'The Relic Hunt',
    accent: '#FBBF24',
    badge: '1 TEAM · 4 MODES',
    icon: <Sparkles className="w-6 h-6" />,
  },
  {
    category: 'multi-team',
    title: 'Multi-Team Competitive',
    subtitle: '2 Head-to-Head City Modes',
    description:
      'Race rival squads across Manchester to capture territory zones in City Risk or intercept live packages in Asset Extraction.',
    leadMode: 'Risk',
    accent: '#FB7185',
    badge: '2+ TEAMS · 2 MODES',
    icon: <Swords className="w-6 h-6" />,
  },
];

export const GameTypeSelectView: React.FC = () => {
  const selectGameType = useGameStore((s) => s.selectGameType);
  const logout = useGameStore((s) => s.logout);
  const session = useGameStore((s) => s.session);
  const resumeSession = useGameStore((s) => s.resumeSession);

  const handlePickMode = (mode: NarrativeMode) => {
    playGeofenceLock();
    selectGameType(mode);
  };

  return (
    <div className="min-h-[100dvh] bg-[#0F161D] text-slate-50 px-4 sm:px-6 safe-top safe-bottom py-6 sm:py-8 overflow-y-auto">
      <div className="max-w-5xl mx-auto flex flex-col gap-6">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <UrbanGamesLogo size="md" />
            <div className="min-w-0">
              <div className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-[#2DD4BF]">
                URBAN GAMES // SELECT GAME TYPE
              </div>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-white leading-tight">
                What Kind of Adventure Are You Playing?
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {session && (
              <button
                type="button"
                onClick={() => {
                  playDetentTick();
                  resumeSession();
                }}
                className="touch-target px-4 rounded-xl bg-[#2DD4BF] text-[#0F161D] font-extrabold text-xs uppercase tracking-wider flex items-center gap-1.5 hover:bg-[#5EEAD4]"
              >
                <Play className="w-4 h-4" />
                <span>Resume {session.squadName}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                playDetentTick();
                logout();
              }}
              className="touch-target px-3.5 rounded-xl bg-[#16202A] border-2 border-[#2D4255] hover:border-[#2DD4BF] text-slate-200 font-mono text-xs font-extrabold uppercase flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4 text-[#2DD4BF]" />
              <span>Welcome</span>
            </button>
          </div>
        </header>

        <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
          Pick a <strong className="text-white">Game Type</strong> below (or tap any specific
          experience inside it) to open the <strong className="text-[#2DD4BF]">Game Home</strong>{' '}
          and configure your squad, duration, and walking radius.
        </p>

        {/* 3 Game Type Cards — 1-col mobile, 2-col tablet portrait, 3-col tablet landscape/desktop */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {GAME_TYPE_CARDS.map((card) => {
            const modesInType = NARRATIVE_MODES.filter(
              (m) => MODE_CAPABILITIES[m].category === card.category
            );
            const leadTrail = TRAILS[card.leadMode];

            return (
              <article
                key={card.category}
                className="rounded-2xl bg-[#16202A] border-2 border-[#2D4255] hover:border-[#2DD4BF] transition overflow-hidden flex flex-col shadow-xl"
              >
                {/* Clickable Top Game-Type Banner */}
                <button
                  type="button"
                  onClick={() => handlePickMode(card.leadMode)}
                  className="text-left group focus:outline-none"
                >
                  {leadTrail.coverImage && (
                    <div className="relative h-36 w-full overflow-hidden bg-[#0B1117]">
                      <img
                        src={leadTrail.coverImage}
                        alt={card.title}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#16202A] via-[#16202A]/40 to-transparent" />
                      <span
                        className="absolute top-3 left-3 font-mono text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-lg bg-[#0F161D]/90 border"
                        style={{ color: card.accent, borderColor: card.accent }}
                      >
                        {card.badge}
                      </span>
                    </div>
                  )}

                  <div className="p-4 pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className="w-10 h-10 rounded-xl bg-[#0F161D] border flex items-center justify-center shrink-0"
                        style={{ color: card.accent, borderColor: card.accent }}
                      >
                        {card.icon}
                      </div>
                      <span
                        className="inline-flex items-center gap-1 font-mono text-xs font-extrabold uppercase group-hover:translate-x-0.5 transition-transform"
                        style={{ color: card.accent }}
                      >
                        Select Type <ArrowRight className="w-4 h-4" />
                      </span>
                    </div>
                    <h2 className="mt-3 text-lg font-extrabold text-white group-hover:text-[#2DD4BF] transition-colors">
                      {card.title}
                    </h2>
                    <div className="font-mono text-[11px] font-bold text-slate-400">
                      {card.subtitle}
                    </div>
                    <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                      {card.description}
                    </p>
                  </div>
                </button>

                {/* Specific Games Inside This Type */}
                <div className="p-4 pt-2 mt-auto border-t border-[#2D4255]/70">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Or jump straight to a game:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {modesInType.map((mode) => {
                      const trail = TRAILS[mode];
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => handlePickMode(mode)}
                          className="min-h-[38px] px-2.5 py-1 rounded-lg bg-[#0F161D] border border-[#2D4255] hover:border-[#2DD4BF] hover:text-[#2DD4BF] text-xs font-bold text-slate-200 transition text-left"
                          title={trail.title}
                        >
                          {mode}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      </div>
    </div>
  );
};
