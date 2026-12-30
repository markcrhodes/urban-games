import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Film,
  Lock,
  RotateCw,
  Sparkles,
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { playCipherSuccess, playDetentTick } from '../../utils/tactileFeedback';

interface RelicAssemblyViewProps {
  onPlayMontage?: () => void;
}

const FRAGMENT_RUNES = ['◈', '❖', '✦', '⬡', '⟐', '✵', '❂', '⌬'];

export const RelicAssemblyView: React.FC<RelicAssemblyViewProps> = ({
  onPlayMontage,
}) => {
  const session = useGameStore((s) => s.session);
  const accusation = useGameStore((s) => s.accusation);
  const getActiveClues = useGameStore((s) => s.getActiveClues);
  const getHydratedSuspects = useGameStore((s) => s.getHydratedSuspects);
  const submitAccusation = useGameStore((s) => s.submitAccusation);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  const clues = getActiveClues();
  const suspects = getHydratedSuspects();

  // Up to 6 assembly rings/pieces representing collected relic shards
  const pieceCount = Math.min(6, Math.max(3, clues.length));
  const collectedCount = session
    ? Math.min(
        pieceCount,
        Math.round((session.unlockedClues.length / Math.max(1, clues.length)) * pieceCount)
      )
    : 0;

  const initialAngles = useMemo(
    () => Array.from({ length: pieceCount }, (_, i) => ((i + 1) * 90) % 360 || 90),
    [pieceCount]
  );
  const [angles, setAngles] = useState<number[]>(initialAngles);

  if (!session) return null;

  const allCollected = session.unlockedClues.length >= clues.length;
  const allAligned = angles.every((a) => a % 360 === 0);

  const handleRotatePiece = (index: number) => {
    if (index >= collectedCount) return;
    playDetentTick();
    setAngles((prev) =>
      prev.map((deg, idx) => (idx === index ? (deg + 90) % 360 : deg))
    );
  };

  const handleForgeRelic = () => {
    const core = suspects.find((s) => s.isGuilty) ?? suspects[0];
    if (!core) return;
    playCipherSuccess();
    submitAccusation(core.id);
  };

  return (
    <div className="h-full overflow-y-auto px-3 py-3 pb-6 bg-[#0F161D]">
      <div className="max-w-2xl mx-auto flex flex-col gap-3">
        {/* Header */}
        <div className="rounded-2xl bg-[#16202A] border-2 border-amber-400/60 p-4">
          <div className="font-mono text-xs font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            <span>The Relic Hunt · Assembly Vault</span>
          </div>
          <h2 className="mt-1 text-xl font-extrabold text-white">
            Crown of the Irwell
          </h2>
          <p className="mt-1 text-xs text-slate-300 leading-relaxed">
            Solve landmark puzzles on the map to recover each brass relic shard. Tap
            collected shards below to rotate every rune to <strong className="text-amber-300">0° (North)</strong> and forge the artifact!
          </p>
        </div>

        {/* Victory Banner */}
        {accusation?.isCorrect && (
          <div className="rounded-2xl bg-emerald-950/75 border-2 border-emerald-400 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono text-xs font-extrabold text-emerald-300 uppercase">
                <Award className="w-5 h-5" />
                <span>RELIC FORGED · EXPEDITION COMPLETE</span>
              </div>
              <span className="font-mono text-lg font-extrabold text-white">
                {accusation.score} PTS
              </span>
            </div>
            <p className="text-sm text-slate-100">
              Every shard locked into alignment — the Crown of the Irwell is whole again!
            </p>
            {onPlayMontage && (
              <button
                type="button"
                onClick={onPlayMontage}
                className="touch-target h-12 rounded-xl bg-[#2DD4BF] text-[#0F161D] font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2"
              >
                <Film className="w-4 h-4" />
                <span>Play Cinematic Journey Movie</span>
              </button>
            )}
          </div>
        )}

        {/* Interactive SVG Astrolabe Assembly Canvas */}
        <div className="rounded-2xl bg-[#16202A] border-2 border-[#2D4255] p-4 flex flex-col items-center gap-4">
          <div className="w-full flex items-center justify-between text-xs font-mono">
            <span className="text-slate-300">
              SHARDS COLLECTED: <strong className="text-amber-300">{collectedCount}/{pieceCount}</strong>
            </span>
            <span className={allAligned ? 'text-emerald-300 font-bold' : 'text-slate-400'}>
              {allAligned ? '● ALL RUNES ALIGNED' : 'TAP SHARDS TO ALIGN 0°'}
            </span>
          </div>

          <svg
            viewBox="0 0 260 260"
            className="w-56 h-56 sm:w-64 sm:h-64 select-none"
            aria-label="Relic Astrolabe Assembly Canvas"
          >
            <circle
              cx="130"
              cy="130"
              r="118"
              fill="#0B1117"
              stroke={allAligned && allCollected ? '#34D399' : '#2D4255'}
              strokeWidth="3"
            />
            {/* North Alignment Marker */}
            <polygon points="130,8 124,22 136,22" fill="#F59E0B" />
            {angles.map((deg, idx) => {
              const unlocked = idx < collectedCount;
              const aligned = deg % 360 === 0;
              const radius = 98 - idx * 13;
              return (
                <g
                  key={idx}
                  transform={`rotate(${deg} 130 130)`}
                  onClick={() => handleRotatePiece(idx)}
                  className={unlocked ? 'cursor-pointer' : 'opacity-30'}
                >
                  <circle
                    cx="130"
                    cy="130"
                    r={radius}
                    fill="none"
                    stroke={
                      !unlocked
                        ? '#334155'
                        : aligned
                        ? '#34D399'
                        : '#F59E0B'
                    }
                    strokeWidth="6"
                    strokeDasharray={unlocked ? '32 10' : '6 10'}
                  />
                  {unlocked && (
                    <circle
                      cx="130"
                      cy={130 - radius}
                      r="5.5"
                      fill={aligned ? '#34D399' : '#FBBF24'}
                    />
                  )}
                </g>
              );
            })}
            <circle
              cx="130"
              cy="130"
              r="18"
              fill={allAligned && allCollected ? '#34D399' : '#16202A'}
              stroke="#F59E0B"
              strokeWidth="2"
            />
            <text
              x="130"
              y="135"
              textAnchor="middle"
              fill={allAligned && allCollected ? '#0F161D' : '#F59E0B'}
              fontSize="14"
              fontWeight="bold"
            >
              {allAligned && allCollected ? '✓' : '◈'}
            </text>
          </svg>

          {/* Fragment Cards */}
          <div className="w-full grid grid-cols-2 sm:grid-cols-3 gap-2">
            {angles.map((deg, idx) => {
              const unlocked = idx < collectedCount;
              const aligned = deg % 360 === 0;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => handleRotatePiece(idx)}
                  className={`touch-target rounded-xl p-2.5 border-2 text-left transition flex flex-col gap-1 ${
                    !unlocked
                      ? 'bg-[#0F161D]/50 border-dashed border-[#2D4255] text-slate-500'
                      : aligned
                      ? 'bg-emerald-950/40 border-emerald-400 text-emerald-200'
                      : 'bg-[#0F161D] border-amber-400/70 text-white hover:border-amber-300'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-mono font-extrabold">
                    <span>
                      {FRAGMENT_RUNES[idx % FRAGMENT_RUNES.length]} SHARD {idx + 1}
                    </span>
                    {!unlocked ? (
                      <Lock className="w-3.5 h-3.5" />
                    ) : aligned ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <RotateCw className="w-3.5 h-3.5 text-amber-300" />
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-slate-400">
                    {!unlocked ? 'Locked on map' : aligned ? 'Aligned (0°)' : `Rotated ${deg}°`}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Forge CTA */}
          {!accusation?.isCorrect && (
            <div className="w-full flex flex-col sm:flex-row gap-2">
              {!allCollected ? (
                <button
                  type="button"
                  onClick={() => setActiveTab('map')}
                  className="flex-1 touch-target h-12 rounded-xl bg-[#0F161D] border-2 border-amber-400/70 text-amber-300 font-extrabold text-xs uppercase tracking-wider"
                >
                  Find Remaining {clues.length - session.unlockedClues.length} Shards on Map
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!allAligned}
                  onClick={handleForgeRelic}
                  className="flex-1 touch-target h-12 rounded-xl bg-amber-400 disabled:bg-slate-700 disabled:text-slate-400 text-[#0F161D] font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {allAligned
                      ? 'Forge the Crown of the Irwell'
                      : 'Rotate All Shards to 0° to Forge'}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
