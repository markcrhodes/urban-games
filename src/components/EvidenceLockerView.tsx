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
  const activeAccent = trail.accentHex ?? '#2DD4BF';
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
    <div className="h-full overflow-y-auto px-3 sm:px-5 py-4 pb-8 bg-gradient-to-b from-[#182235] to-[#131C2E]">
      <div className="max-w-5xl mx-auto flex flex-col gap-4">
        {/* Locker Header */}
        <div className="ug-comic-card rounded-3xl p-4 sm:p-5 flex items-center justify-between gap-3">
          <div>
            <div className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#0284C7]">
              Clue Vault · {trail.caseCode}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1120] mt-0.5">
              {trail.title}
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-[#475569] mt-0.5">
              Unlock all {clues.length} clues to unmask the culprit!
            </p>
          </div>
          <div className="shrink-0 px-4 py-2 rounded-2xl bg-[#FACC15] border-2 border-[#0B1120] shadow-[3px_3px_0_0_#0B1120] text-center">
            <div className="font-mono text-2xl font-extrabold text-[#0B1120] leading-none">
              {session.unlockedClues.length}/{clues.length}
            </div>
            <div className="text-[10px] font-extrabold text-[#0B1120] uppercase mt-1">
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
                className="ug-comic-panel rounded-3xl p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-[#131C2E] border-2 border-[#0B1120] flex items-center justify-center text-[#22D3EE] shrink-0">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-mono text-[11px] font-extrabold text-[#22D3EE]">
                      STOP {String(idx + 1).padStart(2, '0')} · LOCKED
                    </div>
                    <div className="font-display text-base font-bold text-white truncate">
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
                  className="ug-comic-btn touch-target px-3.5 rounded-xl bg-[#FACC15] text-[#0B1120] font-display font-bold text-xs flex items-center gap-1.5 shrink-0"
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
              className="rounded-3xl bg-[#121922] border p-4 sm:p-5 shadow-xl shadow-black/40 flex flex-col gap-3"
              style={{ borderColor: `${activeAccent}66` }}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#090D12] border font-mono text-[11px] font-extrabold uppercase"
                      style={{
                        borderColor: `${activeAccent}66`,
                        color: activeAccent,
                      }}
                    >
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
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#090D12] border border-[#263547] font-mono text-[10px] font-extrabold text-slate-200 uppercase">
                      {solvedTier} · +{TIER_SCORE_POINTS[solvedTier]} pts
                    </span>
                  </div>
                  <h3 className="font-display mt-2 text-lg sm:text-xl font-bold text-white leading-snug">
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
