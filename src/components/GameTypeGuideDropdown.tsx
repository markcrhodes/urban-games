import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Compass,
  FileSearch,
  Sparkles,
  Swords,
  Users,
} from 'lucide-react';
import type { ModeCategory } from '../types/mystery';
import { playDetentTick } from '../utils/tactileFeedback';

export interface GameTypeMarketingCopy {
  id: ModeCategory;
  name: string;
  headline: string;
  summary: string;
  whatYouDo: string[];
  perfectFor: string;
  groupVibe: string;
  accent: string;
  icon: React.ReactNode;
}

export const GAME_TYPE_MARKETING: Record<ModeCategory, GameTypeMarketingCopy> = {
  mystery: {
    id: 'mystery',
    name: 'Mystery Trails',
    headline: 'Step Inside a Live Whodunnit',
    summary:
      'Walk real city streets like a detective in your own gripping story. Visit local landmarks, spot hidden details right in front of you, and cross suspects off your list until you crack the case.',
    whatYouDo: [
      'Follow an easy walking map to iconic streets and hidden corners',
      'Solve fun, bite-sized clues hidden in real signs and landmarks',
      'Rule out suspects together and make the big final accusation',
    ],
    perfectFor: 'Date nights, friend groups, and fans of escape rooms or true-crime stories',
    groupVibe: '1 Team (1–6 players) · Relaxed or timed walk',
    accent: '#FBBF24',
    icon: <FileSearch className="w-4 h-4" />,
  },
  adventure: {
    id: 'adventure',
    name: 'Mixed-Reality Adventures',
    headline: 'Turn the City Into an Interactive Playground',
    summary:
      'Go beyond classic mysteries with creative outdoor quests that bring the streets to life through your phone. Piece together lost relics, compare historic scenes with today, dodge virtual patrols, or spot hidden creatures around town.',
    whatYouDo: [
      'Unlock hands-on camera, time-shift, and treasure-hunting challenges',
      'Discover surprising stories and hidden spots around the city',
      'Work together to complete bold, one-of-a-kind street missions',
    ],
    perfectFor: 'Curious explorers, families, and groups looking for something totally different',
    groupVibe: '1 Team (1–6 players) · Playful, high-discovery quest',
    accent: '#2DD4BF',
    icon: <Compass className="w-4 h-4" />,
  },
  'multi-team': {
    id: 'multi-team',
    name: 'Multi-Team Competitive',
    headline: 'Go Head-to-Head Across the City',
    summary:
      'Split into rival squads and turn the neighborhood into a real-world game board. Race to claim city zones for your side or outsmart the opposing team in a thrilling street-level chase.',
    whatYouDo: [
      'Split into 2 or more rival teams on the same city map',
      'Race to capture landmarks or protect a moving target',
      'Out-think and out-maneuver the other team before time runs out',
    ],
    perfectFor: 'Birthdays, work socials, stag/hen dos, and competitive friend groups',
    groupVibe: '2+ Rival Teams · High-energy city showdown',
    accent: '#FB7185',
    icon: <Swords className="w-4 h-4" />,
  },
};

interface GameTypeGuideDropdownProps {
  /** Which game type to explain, or 'all' to let the user expand any of the 3 types */
  category: 'all' | ModeCategory;
  /** Optional default open state */
  defaultOpen?: boolean;
  /** Compact mode for embedding inside a card */
  compact?: boolean;
}

export const GameTypeGuideDropdown: React.FC<GameTypeGuideDropdownProps> = ({
  category,
  defaultOpen = false,
  compact = false,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [expandedAllId, setExpandedAllId] = useState<ModeCategory>('mystery');

  const toggleOpen = () => {
    playDetentTick();
    setIsOpen((prev) => !prev);
  };

  if (category === 'all') {
    const activeCopy = GAME_TYPE_MARKETING[expandedAllId];
    return (
      <div className="mb-5 rounded-2xl bg-gradient-to-br from-[#121D28] to-[#0B1219] border border-[#2D4255] overflow-hidden shadow-lg shadow-black/25">
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={toggleOpen}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] transition"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-[#2DD4BF]/15 border border-[#2DD4BF]/40 text-[#2DD4BF] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-extrabold text-white">
                New here? See what each Game Type is like
              </div>
              <div className="text-xs text-slate-400">
                Plain-English guide to Mystery Trails, Mixed-Reality Adventures &amp; Multi-Team games
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#090E14] border border-[#2D4255] font-mono text-[11px] font-bold text-[#2DD4BF] shrink-0">
            <span>{isOpen ? 'Hide Guide' : 'Read Guide'}</span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                isOpen ? 'rotate-180' : ''
              }`}
            />
          </span>
        </button>

        {isOpen && (
          <div className="px-4 pb-4 pt-1 border-t border-[#2D4255]/70">
            {/* Sub-tabs for the 3 Game Types */}
            <div className="flex flex-wrap gap-2 my-3">
              {(['mystery', 'adventure', 'multi-team'] as ModeCategory[]).map((catId) => {
                const item = GAME_TYPE_MARKETING[catId];
                const active = expandedAllId === catId;
                return (
                  <button
                    key={catId}
                    type="button"
                    onClick={() => {
                      playDetentTick();
                      setExpandedAllId(catId);
                    }}
                    style={{
                      borderColor: active ? item.accent : undefined,
                      color: active ? item.accent : undefined,
                      backgroundColor: active ? `${item.accent}18` : undefined,
                    }}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 transition ${
                      active
                        ? ''
                        : 'bg-[#090E14] border-[#2D4255] text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {item.icon}
                    <span>{item.name}</span>
                  </button>
                );
              })}
            </div>

            <MarketingCardBody copy={activeCopy} />
          </div>
        )}
      </div>
    );
  }

  const copy = GAME_TYPE_MARKETING[category];

  return (
    <div
      className={`rounded-2xl bg-[#0B121A]/90 border transition-colors overflow-hidden ${
        compact ? 'mt-3' : 'mb-5'
      }`}
      style={{ borderColor: isOpen ? `${copy.accent}75` : '#2D4255' }}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={(e) => {
          e.stopPropagation();
          toggleOpen();
        }}
        className={`w-full flex items-center justify-between gap-2 text-left hover:bg-white/[0.03] transition ${
          compact ? 'px-3 py-2.5' : 'px-4 py-3.5'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-7 h-7 rounded-lg bg-[#090E14] border flex items-center justify-center shrink-0"
            style={{ borderColor: `${copy.accent}60`, color: copy.accent }}
          >
            <Sparkles className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-extrabold text-white truncate">
              {compact
                ? `What is ${copy.name}?`
                : `About ${copy.name}: ${copy.headline}`}
            </div>
            {!compact && (
              <div className="text-xs text-slate-400">
                Tap to see how this game type plays &amp; who it’s best for
              </div>
            )}
          </div>
        </div>

        <span
          className="inline-flex items-center gap-1 font-mono text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider shrink-0"
          style={{ color: copy.accent }}
        >
          <span>{isOpen ? 'Less' : 'Details'}</span>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </span>
      </button>

      {isOpen && (
        <div
          className={`border-t border-[#2D4255]/70 ${
            compact ? 'px-3 pb-3 pt-2.5' : 'px-4 pb-4 pt-3'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          <MarketingCardBody copy={copy} compact={compact} />
        </div>
      )}
    </div>
  );
};

const MarketingCardBody: React.FC<{
  copy: GameTypeMarketingCopy;
  compact?: boolean;
}> = ({ copy, compact }) => (
  <div className="space-y-3">
    <div>
      <div
        className="text-xs font-extrabold uppercase tracking-wider"
        style={{ color: copy.accent }}
      >
        {copy.headline}
      </div>
      <p
        className={`mt-1 text-slate-200 leading-relaxed ${
          compact ? 'text-xs' : 'text-sm'
        }`}
      >
        {copy.summary}
      </p>
    </div>

    <div className="space-y-1.5">
      <div className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
        What you’ll experience
      </div>
      <ul className="space-y-1.5">
        {copy.whatYouDo.map((point) => (
          <li
            key={point}
            className={`flex items-start gap-2 text-slate-200 ${
              compact ? 'text-xs' : 'text-sm'
            }`}
          >
            <CheckCircle2
              className="w-4 h-4 shrink-0 mt-0.5"
              style={{ color: copy.accent }}
            />
            <span>{point}</span>
          </li>
        ))}
      </ul>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
      <div className="rounded-xl bg-[#090E14] border border-[#2D4255]/80 px-3 py-2">
        <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Perfect For
        </div>
        <div className="text-xs text-slate-200 mt-0.5 leading-snug">
          {copy.perfectFor}
        </div>
      </div>
      <div className="rounded-xl bg-[#090E14] border border-[#2D4255]/80 px-3 py-2">
        <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
          <Users className="w-3 h-3" style={{ color: copy.accent }} />
          <span>Group Vibe</span>
        </div>
        <div className="text-xs text-slate-200 mt-0.5 leading-snug">
          {copy.groupVibe}
        </div>
      </div>
    </div>
  </div>
);
