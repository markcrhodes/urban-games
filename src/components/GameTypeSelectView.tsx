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
  coverImage: string;
  badge: string;
  accentBg: string;
  accentLip: string;
  accentText: string;
  icon: React.ReactNode;
}

const GAME_TYPE_CARDS: GameTypeCardMeta[] = [
  {
    category: 'mystery',
    title: 'Classic Mystery Trails',
    subtitle: '6 Story-Driven Whodunnits',
    description:
      'Follow real Manchester landmark clues, crack 4-digit safe dials, and clear suspects 1-by-1 on your live team board.',
    leadMode: 'Murder Mystery',
    coverImage: '/covers/murder-mystery.jpg',
    badge: '1 TEAM · 6 STORIES',
    accentBg: '#0EA5E9',
    accentLip: '#0369A1',
    accentText: '#FFFFFF',
    icon: <Compass className="w-5 h-5" />,
  },
  {
    category: 'adventure',
    title: 'Interactive Adventure & AR',
    subtitle: '4 Specialist Action Modes',
    description:
      'Assemble relic fragments, jump between Past & Present timelines, dodge security grids, or hunt AR cryptids!',
    leadMode: 'The Relic Hunt',
    coverImage: '/covers/treasure-heist.jpg',
    badge: '1 TEAM · 4 MODES',
    accentBg: '#FACC15',
    accentLip: '#CA8A04',
    accentText: '#14213D',
    icon: <Sparkles className="w-5 h-5" />,
  },
  {
    category: 'multi-team',
    title: 'Multi-Team Competitive',
    subtitle: '2 Head-to-Head City Modes',
    description:
      'Race rival squads across Manchester to capture territory zones in City Risk or intercept live packages in Asset Extraction.',
    leadMode: 'Risk',
    coverImage: '/covers/scifi-outbreak.jpg',
    badge: '2+ TEAMS · 2 MODES',
    accentBg: '#FF5A5F',
    accentLip: '#DC2626',
    accentText: '#FFFFFF',
    icon: <Swords className="w-5 h-5" />,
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
    <div className="min-h-[100dvh] bg-gradient-to-b from-[#182235] via-[#1B2840] to-[#131C2E] text-slate-50 px-4 sm:px-6 safe-top safe-bottom py-6 sm:py-8 overflow-y-auto relative">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 ug-halftone opacity-50" />
      <div className="relative z-10 max-w-5xl mx-auto flex flex-col gap-6">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <UrbanGamesLogo size="md" />
            <div className="min-w-0">
              <div className="font-mono text-[11px] font-extrabold uppercase tracking-widest text-[#22D3EE]">
                Urban Games · Step 1
              </div>
              <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold text-white leading-tight drop-shadow-[0_3px_0_#0B1120]">
                Pick Your Game Style!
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
                className="ug-comic-btn touch-target px-4 rounded-2xl bg-[#22C55E] text-[#0B1120] font-display font-bold text-xs sm:text-sm flex items-center gap-1.5"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Resume {session.squadName}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                playDetentTick();
                logout();
              }}
              className="ug-comic-btn touch-target px-3.5 rounded-2xl bg-[#FFFDF4] text-[#0B1120] font-display font-bold text-xs sm:text-sm flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4 text-[#0284C7]" />
              <span>Welcome</span>
            </button>
          </div>
        </header>

        <p className="text-sm sm:text-base font-semibold text-slate-200 max-w-2xl leading-relaxed">
          Choose a style below (or jump straight into any adventure pill inside) to open the{' '}
          <strong className="text-[#FACC15]">Urban Games Arcade</strong>.
        </p>

        {/* 3 Vibrant Collectible Comic Game Type Cards */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {GAME_TYPE_CARDS.map((card) => {
            const modesInType = NARRATIVE_MODES.filter(
              (m) => MODE_CAPABILITIES[m].category === card.category
            );

            return (
              <article
                key={card.category}
                className="ug-comic-card rounded-3xl overflow-hidden flex flex-col hover:-translate-y-1 transition-transform duration-200"
              >
                <button
                  type="button"
                  onClick={() => handlePickMode(card.leadMode)}
                  className="text-left group focus:outline-none"
                >
                  <div className="relative h-40 w-full overflow-hidden bg-[#0B1120] border-b-[2.5px] border-[#0B1120]">
                    <img
                      src={card.coverImage}
                      alt={card.title}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120]/80 via-transparent to-transparent" />
                    <span
                      className="absolute top-3 left-3 font-display font-bold text-xs uppercase px-3 py-1 rounded-xl border-2 border-[#0B1120] shadow-[3px_3px_0_0_#0B1120] -rotate-1"
                      style={{
                        backgroundColor: card.accentBg,
                        color: card.accentText,
                      }}
                    >
                      {card.badge}
                    </span>
                  </div>

                  <div className="p-4 pb-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-8 h-8 rounded-xl border-2 border-[#0B1120] flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: card.accentBg,
                          color: card.accentText,
                        }}
                      >
                        {card.icon}
                      </span>
                      <div>
                        <h2 className="font-display text-xl font-bold text-[#0B1120] leading-tight">
                          {card.title}
                        </h2>
                        <div className="text-xs font-extrabold text-[#0284C7]">
                          {card.subtitle}
                        </div>
                      </div>
                    </div>
                    <p className="mt-2.5 text-xs sm:text-sm font-semibold text-[#334155] leading-relaxed">
                      {card.description}
                    </p>
                  </div>
                </button>

                {/* Quick Mode Chips */}
                <div className="px-4 py-2 flex-1 flex flex-wrap content-start gap-1.5">
                  {modesInType.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => handlePickMode(m)}
                      className="px-2.5 py-1 rounded-xl bg-[#FEF9C3] border-2 border-[#0B1120] hover:bg-[#FACC15] text-[11px] font-extrabold text-[#0B1120] transition"
                    >
                      {TRAILS[m].title}
                    </button>
                  ))}
                </div>

                {/* Chunky Comic CTA Footer */}
                <div className="p-4 pt-2">
                  <button
                    type="button"
                    onClick={() => handlePickMode(card.leadMode)}
                    style={{
                      backgroundColor: card.accentBg,
                      color: card.accentText,
                    }}
                    className="ug-comic-btn touch-target w-full rounded-2xl font-display font-bold text-sm uppercase tracking-wide flex items-center justify-center gap-2"
                  >
                    <span>Explore {card.title.split(' ')[0]}</span>
                    <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      </div>
    </div>
  );
};
