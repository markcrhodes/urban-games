import React, { useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Fingerprint,
  KeyRound,
  Lock,
  MapPin,
  Radio,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { buildMasterSleuthIndirectClue } from '../data/mysteryRiddles';
import { getTrailForMode } from '../data/trails';
import { useGameStore } from '../store/useGameStore';
import type { ClueItem } from '../types/mystery';
import { playMorseSnippet } from '../utils/tactileFeedback';
import { TIER_SCORE_POINTS } from '../utils/tierTimerEngine';

function getEvidenceIcon(type: ClueItem['evidenceType']) {
  switch (type) {
    case 'Physical':
      return <Fingerprint className="w-4 h-4" />;
    case 'Document':
      return <FileText className="w-4 h-4" />;
    case 'Audio':
      return <Radio className="w-4 h-4" />;
    case 'Cipher':
      return <KeyRound className="w-4 h-4" />;
  }
}

export const EvidenceLockerView: React.FC = () => {
  const session = useGameStore((s) => s.session);
  const clueSolveTiers = useGameStore((s) => s.clueSolveTiers);
  const getActiveWaypoints = useGameStore((s) => s.getActiveWaypoints);
  const getActiveClues = useGameStore((s) => s.getActiveClues);
  const getActiveFieldIntel = useGameStore((s) => s.getActiveFieldIntel);
  const applyClueEliminationRule = useGameStore((s) => s.applyClueEliminationRule);
  const selectWaypointIndex = useGameStore((s) => s.selectWaypointIndex);
  const setActiveTab = useGameStore((s) => s.setActiveTab);
  const [playingClueId, setPlayingClueId] = useState<string | null>(null);

  if (!session) return null;

  const trail = getTrailForMode(session.narrativeMode);
  const waypoints = getActiveWaypoints();
  const clues = getActiveClues();

  const handlePlayAudioClue = (clue: ClueItem) => {
    const morse = getActiveFieldIntel(clue.waypointId)?.audioMorseText;
    if (!morse) return;
    setPlayingClueId(clue.id);
    playMorseSnippet(morse);
    window.setTimeout(() => {
      setPlayingClueId((prev) => (prev === clue.id ? null : prev));
    }, 3200);
  };

  return (
    <div className="h-full overflow-y-auto px-3 sm:px-5 py-3 sm:py-4 pb-8 bg-[#0F161D]">
      <div className="max-w-5xl mx-auto flex flex-col gap-3.5">
        {/* Locker Header */}
        <div className="rounded-2xl bg-[#16202A] border-2 border-[#2D4255] p-4 flex items-center justify-between gap-3">
          <div>
            <div className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#2DD4BF]">
              {trail.caseCode} // EVIDENCE VAULT
            </div>
            <h2 className="text-lg font-extrabold text-white mt-0.5">{trail.title}</h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Decrypt all {clues.length} dead drops to isolate the single guilty suspect.
            </p>
          </div>
          <div className="shrink-0 px-3 py-2 rounded-xl bg-[#0F161D] border-2 border-[#2DD4BF]/60 text-center">
            <div className="font-mono text-2xl font-extrabold text-[#2DD4BF] leading-none">
              {session.unlockedClues.length}/{clues.length}
            </div>
            <div className="font-mono text-[10px] font-bold text-slate-400 mt-1">
              CLUES
            </div>
          </div>
        </div>

        {/* Clue Cards — 1-col on mobile, 2-col Vault grid on tablet & desktop */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {clues.map((clue, idx) => {
          const unlocked = session.unlockedClues.includes(clue.id);
          const wp = waypoints.find((w) => w.id === clue.waypointId);
          const isCulpritConfirmClue =
            clue.targetEliminationRule.suspectIdsToEliminate.length === 0;
          const allTargetsCleared =
            !isCulpritConfirmClue &&
            clue.targetEliminationRule.suspectIdsToEliminate.every((id) =>
              session.eliminatedSuspectIds.includes(id)
            );
          const targetAliases = clue.targetEliminationRule.suspectIdsToEliminate
            .map((id) => trail.suspects.find((s) => s.id === id)?.alias)
            .filter(Boolean);
          const solvedTier = clueSolveTiers[clue.id] ?? session.difficulty;
          const isMasterSolved = solvedTier === 'Master Sleuth';
          const primaryTargetId = clue.targetEliminationRule.suspectIdsToEliminate[0];
          const primaryTargetSuspect = primaryTargetId
            ? trail.suspects.find((s) => s.id === primaryTargetId)
            : undefined;
          const masterIndirectClue =
            isMasterSolved && primaryTargetId
              ? buildMasterSleuthIndirectClue(
                  primaryTargetSuspect,
                  trail.suspectMeta[primaryTargetId]
                )
              : null;

          if (!unlocked) {
            return (
              <div
                key={clue.id}
                className="rounded-2xl bg-[#16202A]/60 border-2 border-dashed border-[#2D4255] p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-[#0F161D] border border-[#2D4255] flex items-center justify-center text-slate-500 shrink-0">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-bold text-slate-400">
                      STOP {String(idx + 1).padStart(2, '0')} · {clue.evidenceType.toUpperCase()} LOCKED
                    </div>
                    <div className="text-sm font-bold text-slate-300 truncate">
                      {wp?.name ?? `Waypoint ${idx + 1}`}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    selectWaypointIndex(idx);
                    setActiveTab('map');
                  }}
                  className="touch-target px-3 rounded-xl bg-[#0F161D] border-2 border-[#2D4255] hover:border-[#2DD4BF] text-[#2DD4BF] font-mono text-xs font-extrabold flex items-center gap-1.5 shrink-0"
                >
                  <MapPin className="w-4 h-4" />
                  <span>Track</span>
                </button>
              </div>
            );
          }

          return (
            <article
              key={clue.id}
              className="rounded-2xl bg-[#16202A] border-2 border-[#2DD4BF]/70 p-4 shadow-lg flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#2DD4BF]/15 border border-[#2DD4BF]/50 font-mono text-[11px] font-extrabold text-[#2DD4BF] uppercase">
                      {getEvidenceIcon(clue.evidenceType)}
                      <span>
                        STOP {String(idx + 1).padStart(2, '0')} · {clue.evidenceType}
                      </span>
                    </div>
                    {clue.cipherFragment && clue.cipherFragment.totalParts > 1 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/50 font-mono text-[11px] font-extrabold text-amber-300">
                        CIPHER {clue.cipherFragment.partNumber}/{clue.cipherFragment.totalParts} · #{clue.cipherFragment.digitValue}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0F161D] border border-[#2D4255] font-mono text-[10px] font-extrabold text-slate-200 uppercase">
                      {solvedTier} · +{TIER_SCORE_POINTS[solvedTier]} pts
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-base sm:text-lg font-extrabold text-white">
                    {clue.title}
                  </h3>
                </div>
                {allTargetsCleared && (
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-extrabold text-emerald-300 bg-emerald-950/70 border border-emerald-500/50 px-2 py-1 rounded-lg shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    APPLIED
                  </span>
                )}
              </div>

              <p className="text-sm text-slate-200 leading-relaxed">
                {masterIndirectClue ?? clue.narrativeExcerpt}
              </p>

              {/* Audio Playback for Audio Clues */}
              {clue.evidenceType === 'Audio' && (
                <button
                  type="button"
                  onClick={() => handlePlayAudioClue(clue)}
                  className="touch-target w-full rounded-xl bg-[#0F161D] border-2 border-[#2DD4BF] text-[#2DD4BF] font-mono text-xs font-extrabold flex items-center justify-center gap-2 hover:bg-[#2DD4BF]/10 transition"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>
                    {playingClueId === clue.id
                      ? 'TRANSMITTING INTERCEPTED MORSE SIGNAL...'
                      : 'PLAY INTERCEPTED WIRELESS BURST'}
                  </span>
                </button>
              )}

              {/* Deductive Elimination Rule Box */}
              <div className="rounded-xl bg-[#0F161D] border-l-4 border-[#2DD4BF] p-3">
                <div className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  {masterIndirectClue
                    ? 'MASTER SLEUTH INDIRECT CLUE'
                    : 'DEDUCTIVE ELIMINATION RULE'}
                </div>
                <div className="mt-0.5 text-sm font-bold text-[#2DD4BF]">
                  {masterIndirectClue
                    ? 'Deduce the matching suspect from their traits on the Suspect Board.'
                    : `Clear suspects matching: ${clue.targetEliminationRule.attributeToClear}`}
                </div>

                {!isMasterSolved && targetAliases.length > 0 && (
                  <div className="mt-1 text-xs font-mono text-slate-300">
                    Suspect revealed: {targetAliases.join(', ')}
                  </div>
                )}
              </div>

              {/* Action Row */}
              {isCulpritConfirmClue ? (
                <button
                  type="button"
                  onClick={() => setActiveTab('suspects')}
                  className="touch-target w-full rounded-xl bg-amber-400 text-[#0F161D] font-extrabold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-amber-300 transition"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Final Culprit Confirmed — Open Board to Accuse →</span>
                </button>
              ) : !isMasterSolved ? (
                <button
                  type="button"
                  disabled={allTargetsCleared}
                  onClick={() => {
                    applyClueEliminationRule(clue.id);
                    setActiveTab('suspects');
                  }}
                  className="touch-target w-full rounded-xl bg-[#2DD4BF] text-[#0F161D] font-extrabold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-45 disabled:bg-emerald-950 disabled:text-emerald-300 disabled:border disabled:border-emerald-500/40 hover:bg-[#5EEAD4] transition"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {allTargetsCleared
                      ? 'Suspects Already Cleared on Squad Board'
                      : 'Apply Rule to Shared Suspect Board'}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveTab('suspects')}
                  className="touch-target w-full rounded-xl bg-[#0F161D] border-2 border-[#2DD4BF] text-[#2DD4BF] font-extrabold text-xs uppercase tracking-wider"
                >
                  Cross-Reference Manually on Suspect Board (Master Sleuth) →
                </button>
              )}
            </article>
          );
        })}
        </div>
      </div>
    </div>
  );
};
