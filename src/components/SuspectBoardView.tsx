import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  Award,
  CheckCircle2,
  Clapperboard,
  Copy,
  Film,
  Gavel,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import { DEFAULT_NARRATIVE_MODE, getTrailForMode } from '../data/trails';
import { useGameStore } from '../store/useGameStore';

interface SuspectBoardViewProps {
  onPlayMontage?: () => void;
  onOpenDirectorStudio?: () => void;
}

export const SuspectBoardView: React.FC<SuspectBoardViewProps> = ({
  onPlayMontage,
  onOpenDirectorStudio,
}) => {
  const session = useGameStore((s) => s.session);
  const accusation = useGameStore((s) => s.accusation);
  const suspectNotes = useGameStore((s) => s.suspectNotes);
  const peers = useGameStore((s) => s.peers);

  const getHydratedSuspects = useGameStore((s) => s.getHydratedSuspects);
  const getActiveClues = useGameStore((s) => s.getActiveClues);
  const toggleSuspectElimination = useGameStore((s) => s.toggleSuspectElimination);
  const setSuspectNote = useGameStore((s) => s.setSuspectNote);
  const submitAccusation = useGameStore((s) => s.submitAccusation);
  const clearAccusationForRetry = useGameStore((s) => s.clearAccusationForRetry);
  const resetSession = useGameStore((s) => s.resetSession);

  const [filter, setFilter] = useState<'All' | 'Active' | 'Eliminated'>('All');
  const [confirmAccuseId, setConfirmAccuseId] = useState<string | null>(null);
  const [copiedReport, setCopiedReport] = useState(false);

  const suspects = getHydratedSuspects();
  const activeClues = getActiveClues();
  const trail = getTrailForMode(session?.narrativeMode ?? DEFAULT_NARRATIVE_MODE);

  const activeCount = suspects.filter((s) => s.status === 'Active').length;
  const eliminatedCount = suspects.filter((s) => s.status === 'Eliminated').length;

  // Map each suspect to any unlocked clue whose elimination rule clears them
  const clearedByClueMap = useMemo(() => {
    const map: Record<string, string[]> = {};
    if (!session) return map;
    for (const clueId of session.unlockedClues) {
      const clue = activeClues.find((c) => c.id === clueId);
      if (!clue) continue;
      for (const sid of clue.targetEliminationRule.suspectIdsToEliminate) {
        map[sid] = [...(map[sid] ?? []), clue.title];
      }
    }
    return map;
  }, [session, activeClues]);

  if (!session) return null;

  const visibleSuspects = suspects.filter((s) =>
    filter === 'All' ? true : s.status === filter
  );

  const accusedSuspect = accusation
    ? suspects.find((s) => s.id === accusation.accusedSuspectId) ?? null
    : null;
  const elapsedSeconds = accusation
    ? Math.max(1, Math.round((accusation.submittedAt - session.startTime) / 1000))
    : 0;
  const elapsedFormatted = `${Math.floor(elapsedSeconds / 60)}m ${elapsedSeconds % 60}s`;

  const handleCopyDebrief = async () => {
    if (!accusation || !accusedSuspect) return;
    const summary = [
      `URBAN GAMES — MISSION REPORT`,
      `Case: ${trail.title} (${trail.caseCode})`,
      `Squad: ${session.squadName} [${session.sessionId}] · Role: ${session.selectedRole}`,
      `Difficulty: ${session.difficulty}`,
      `Verdict: ${accusation.isCorrect ? 'SOLVED' : 'FALSE ACCUSATION'} (${accusedSuspect.alias})`,
      `Clues Decrypted: ${session.unlockedClues.length}/${trail.clues.length} · Time: ${elapsedFormatted} · Score: ${accusation.score}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 2500);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="h-full overflow-y-auto px-3 sm:px-5 py-3 sm:py-4 pb-8 bg-[#0F161D]">
      <div className="max-w-5xl mx-auto flex flex-col gap-3.5">
        {/* Case Closed / Accusation Resolution Banner */}
        {accusation && accusedSuspect && (
          <section
            className={`rounded-2xl p-5 border-2 shadow-2xl ${
              accusation.isCorrect
                ? 'bg-emerald-950/80 border-emerald-400'
                : 'bg-rose-950/80 border-rose-400'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 font-mono text-xs font-extrabold uppercase tracking-widest">
                {accusation.isCorrect ? (
                  <>
                    <Award className="w-5 h-5 text-emerald-300" />
                    <span className="text-emerald-300">CASE CLOSED // CULPRIT UNMASKED</span>
                  </>
                ) : (
                  <>
                    <AlertOctagon className="w-5 h-5 text-rose-300" />
                    <span className="text-rose-300">VERDICT REJECTED // INNOCENT ACCUSED</span>
                  </>
                )}
              </div>
              <span className="font-mono text-xl font-extrabold text-white">
                {accusation.score} PTS
              </span>
            </div>

            <h2 className="mt-2 text-2xl font-extrabold text-white">
              {accusation.isCorrect
                ? `${accusedSuspect.alias} — ${accusedSuspect.title}`
                : `${accusedSuspect.alias} Has a Verified Alibi`}
            </h2>

            <p className="mt-2 text-sm text-slate-100 leading-relaxed">
              {accusation.isCorrect
                ? trail.resolutionSummary
                : 'Your squad filed an accusation against an innocent party. Re-examine your decrypted clues on the Evidence Vault and cross-check every suspect trait.'}
            </p>

            <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-center">
              <div className="rounded-xl bg-[#0F161D]/85 p-2.5 border border-slate-700">
                <div className="text-[10px] text-slate-400">TIME</div>
                <div className="text-sm font-extrabold text-[#2DD4BF]">{elapsedFormatted}</div>
              </div>
              <div className="rounded-xl bg-[#0F161D]/85 p-2.5 border border-slate-700">
                <div className="text-[10px] text-slate-400">CLUES</div>
                <div className="text-sm font-extrabold text-[#2DD4BF]">
                  {session.unlockedClues.length}/{activeClues.length}
                </div>
              </div>
              <div className="rounded-xl bg-[#0F161D]/85 p-2.5 border border-slate-700">
                <div className="text-[10px] text-slate-400">DIFFICULTY</div>
                <div className="text-sm font-extrabold text-amber-300">
                  {session.difficulty}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {onPlayMontage && (
                <button
                  type="button"
                  onClick={onPlayMontage}
                  className="w-full touch-target h-13 px-4 rounded-xl bg-gradient-to-r from-[#2DD4BF] to-emerald-400 text-[#0F161D] font-extrabold text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-[#2DD4BF]/25 hover:opacity-95 transition"
                >
                  <Film className="w-5 h-5" />
                  <span>Play Cinematic Journey Movie</span>
                </button>
              )}
              {onOpenDirectorStudio && (
                <button
                  type="button"
                  onClick={onOpenDirectorStudio}
                  className="flex-1 touch-target px-4 rounded-xl bg-[#0F161D] border-2 border-amber-400/70 text-amber-300 font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-amber-400/10 transition"
                >
                  <Clapperboard className="w-4 h-4" />
                  <span>Film Finale Shot</span>
                </button>
              )}
              {!accusation.isCorrect && (
                <button
                  type="button"
                  onClick={clearAccusationForRetry}
                  className="flex-1 touch-target px-4 rounded-xl bg-amber-400 text-[#0F161D] font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reopen Board &amp; Try Again</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleCopyDebrief}
                className="flex-1 touch-target px-4 rounded-xl bg-[#0F161D] border-2 border-[#2DD4BF] text-[#2DD4BF] font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2"
              >
                <Copy className="w-4 h-4" />
                <span>{copiedReport ? 'Debrief Copied!' : 'Copy Mission Report'}</span>
              </button>
              <button
                type="button"
                onClick={resetSession}
                className="touch-target px-4 rounded-xl bg-[#2DD4BF] text-[#0F161D] font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>New Trail</span>
              </button>
            </div>
          </section>
        )}

        {/* Board Status & Filter Bar */}
        <div className="rounded-2xl bg-[#16202A] border-2 border-[#2D4255] p-3.5 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#2DD4BF]">
                SHARED SQUAD ELIMINATION BOARD
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                All eliminations &amp; field notes sync live across squad channel{' '}
                <span className="font-mono text-[#2DD4BF] font-bold">
                  {session.sessionId}
                </span>
                .
              </p>
            </div>

            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="px-2.5 py-1 rounded-lg bg-[#0F161D] border border-[#2DD4BF]/50 text-[#2DD4BF] font-extrabold">
                {activeCount} ACTIVE
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-[#0F161D] border border-rose-500/40 text-rose-300 font-extrabold">
                {eliminatedCount} CLEARED
              </span>
              {Object.keys(peers).length > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 font-bold">
                  <Users className="w-3.5 h-3.5" />+{Object.keys(peers).length} SYNCED
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(['All', 'Active', 'Eliminated'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`min-h-[42px] rounded-xl font-mono text-xs font-extrabold uppercase border-2 transition ${
                  filter === tab
                    ? 'bg-[#2DD4BF] text-[#0F161D] border-[#2DD4BF]'
                    : 'bg-[#0F161D] text-slate-300 border-[#2D4255] hover:border-slate-400'
                }`}
              >
                {tab} (
                {tab === 'All'
                  ? suspects.length
                  : tab === 'Active'
                  ? activeCount
                  : eliminatedCount}
                )
              </button>
            ))}
          </div>
        </div>

        {/* Suspect Dossier Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleSuspects.map((suspect) => {
            const meta = trail.suspectMeta[suspect.id];
            const isEliminated = suspect.status === 'Eliminated';
            const clearingClues = clearedByClueMap[suspect.id] ?? [];
            const showArchivistAssist =
              (session.selectedRole === 'Archivist' || session.difficulty === 'Novice') &&
              clearingClues.length > 0 &&
              !isEliminated;
            const isConfirmingAccuse = confirmAccuseId === suspect.id;

            return (
              <article
                key={suspect.id}
                className={`relative rounded-2xl p-4 border-2 transition flex flex-col gap-3 overflow-hidden ${
                  isEliminated
                    ? 'bg-[#121A22] border-rose-500/45 opacity-80'
                    : showArchivistAssist
                    ? 'bg-[#16202A] border-amber-400 shadow-lg'
                    : activeCount === 1
                    ? 'bg-[#16202A] border-[#2DD4BF] shadow-[0_0_24px_rgba(45,212,191,0.2)]'
                    : 'bg-[#16202A] border-[#2D4255]'
                }`}
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    {meta?.portraitImage ? (
                      <img
                        src={meta.portraitImage}
                        alt={suspect.alias}
                        className={`w-14 h-14 rounded-xl object-cover border-2 shrink-0 bg-[#0F161D] ${
                          isEliminated
                            ? 'border-rose-500/60 grayscale opacity-55'
                            : 'border-[#2DD4BF]'
                        }`}
                        loading="lazy"
                      />
                    ) : (
                      <div
                        className={`w-14 h-14 rounded-xl font-mono text-base font-extrabold flex items-center justify-center border-2 shrink-0 ${
                          isEliminated
                            ? 'bg-rose-950/60 border-rose-500/60 text-rose-300 line-through'
                            : 'bg-[#0F161D] border-[#2DD4BF] text-[#2DD4BF]'
                        }`}
                      >
                        {meta?.avatarCode ?? '??'}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-bold text-slate-400 uppercase">
                          {meta?.clearanceLevel ?? 'DOSSIER'}
                        </span>
                      </div>
                      <h3
                        className={`text-base font-extrabold leading-tight truncate ${
                          isEliminated ? 'text-slate-400 line-through' : 'text-white'
                        }`}
                      >
                        {suspect.alias}
                      </h3>
                      <div className="text-xs text-slate-300 truncate">{suspect.title}</div>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 px-2 py-1 rounded-md font-mono text-[10px] font-extrabold uppercase border ${
                      isEliminated
                        ? 'bg-rose-500/15 text-rose-300 border-rose-500/60'
                        : 'bg-[#2DD4BF]/15 text-[#2DD4BF] border-[#2DD4BF]/50'
                    }`}
                  >
                    {isEliminated ? 'CLEARED' : 'ACTIVE'}
                  </span>
                </div>

                {/* Backstory */}
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  {suspect.backstory}
                </p>

                {/* Trait Chips */}
                {meta && (
                  <div className="flex flex-wrap gap-1.5">
                    {meta.knownTraits.map((trait) => (
                      <span
                        key={trait}
                        className="px-2 py-0.5 rounded-md bg-[#0F161D] border border-[#2D4255] font-mono text-[11px] text-slate-300"
                      >
                        {trait}
                      </span>
                    ))}
                  </div>
                )}

                {/* Archivist / Novice Cross-Reference Highlight */}
                {showArchivistAssist && (
                  <div className="rounded-xl bg-amber-500/12 border border-amber-400/70 px-3 py-2 flex items-start gap-2 text-xs text-amber-200">
                    <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Evidence Match:</strong> Cleared by unlocked clue “
                      {clearingClues[0]}”.
                    </span>
                  </div>
                )}

                {/* Attribution when Eliminated via Unlocked Clue */}
                {isEliminated && clearingClues.length > 0 && (
                  <div className="rounded-lg bg-rose-950/40 border border-rose-500/30 px-2.5 py-1.5 font-mono text-[11px] text-rose-200 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    <span>Ruled out by: {clearingClues.join(', ')}</span>
                  </div>
                )}

                {/* Synced Squad Field Note */}
                <input
                  type="text"
                  value={suspectNotes[suspect.id] ?? ''}
                  onChange={(e) => setSuspectNote(suspect.id, e.target.value)}
                  placeholder="Add synced squad note..."
                  aria-label={`Field note for ${suspect.alias}`}
                  className="min-h-[42px] px-3 rounded-xl bg-[#0F161D] border border-[#2D4255] focus:border-[#2DD4BF] focus:outline-none text-xs text-slate-100 placeholder:text-slate-500"
                />

                {/* Action Buttons (48px+ touch targets) */}
                {isConfirmingAccuse ? (
                  <div className="rounded-xl bg-amber-500/15 border-2 border-amber-400 p-2.5 flex flex-col gap-2">
                    <div className="text-xs font-extrabold text-amber-200 text-center">
                      Confirm Final Accusation against {suspect.alias}?
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmAccuseId(null)}
                        className="touch-target rounded-xl bg-[#0F161D] border border-slate-500 text-slate-200 font-bold text-xs uppercase"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          submitAccusation(suspect.id);
                          setConfirmAccuseId(null);
                        }}
                        className="touch-target rounded-xl bg-amber-400 text-[#0F161D] font-extrabold text-xs uppercase"
                      >
                        File Verdict
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 mt-auto">
                    <button
                      type="button"
                      onClick={() => toggleSuspectElimination(suspect.id)}
                      className={`touch-target rounded-xl border-2 font-extrabold text-xs uppercase flex items-center justify-center gap-1.5 transition ${
                        isEliminated
                          ? 'bg-[#0F161D] border-slate-500 text-slate-200 hover:border-[#2DD4BF] hover:text-[#2DD4BF]'
                          : 'bg-[#0F161D] border-rose-500/70 text-rose-300 hover:bg-rose-500/15'
                      }`}
                    >
                      {isEliminated ? (
                        <>
                          <UserCheck className="w-4 h-4" />
                          <span>Restore</span>
                        </>
                      ) : (
                        <>
                          <UserX className="w-4 h-4" />
                          <span>Eliminate</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={isEliminated || Boolean(accusation?.isCorrect)}
                      onClick={() => setConfirmAccuseId(suspect.id)}
                      className={`touch-target rounded-xl font-extrabold text-xs uppercase flex items-center justify-center gap-1.5 transition disabled:opacity-35 disabled:cursor-not-allowed ${
                        activeCount === 1 && !isEliminated
                          ? 'bg-[#2DD4BF] text-[#0F161D] shadow-lg shadow-[#2DD4BF]/25 hover:bg-[#5EEAD4]'
                          : 'bg-[#2DD4BF]/15 border-2 border-[#2DD4BF] text-[#2DD4BF] hover:bg-[#2DD4BF] hover:text-[#0F161D]'
                      }`}
                    >
                      <Gavel className="w-4 h-4" />
                      <span>Accuse</span>
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
};
