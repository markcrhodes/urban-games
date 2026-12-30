import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Film,
  Lock,
  Radio,
  Sparkles,
} from 'lucide-react';
import { MANCHESTER_CRYPTIDS } from '../../data/extendedModes';
import { useGameStore } from '../../store/useGameStore';
import { playCipherSuccess, playDetentTick } from '../../utils/tactileFeedback';

interface CryptidJournalViewProps {
  onPlayMontage?: () => void;
}

export const CryptidJournalView: React.FC<CryptidJournalViewProps> = ({
  onPlayMontage,
}) => {
  const session = useGameStore((s) => s.session);
  const accusation = useGameStore((s) => s.accusation);
  const getActiveClues = useGameStore((s) => s.getActiveClues);
  const getHydratedSuspects = useGameStore((s) => s.getHydratedSuspects);
  const submitAccusation = useGameStore((s) => s.submitAccusation);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  const [scanPulse, setScanPulse] = useState(0);

  if (!session) return null;

  const clues = getActiveClues();
  const suspects = getHydratedSuspects();
  const discoveredCount = Math.min(
    MANCHESTER_CRYPTIDS.length,
    session.unlockedClues.length
  );
  const allLogged = session.unlockedClues.length >= clues.length;

  const handleStabilizePulse = () => {
    playDetentTick();
    setScanPulse((p) => (p >= 100 ? 0 : Math.min(100, p + 34)));
  };

  const handleCompleteJournal = () => {
    const apex = suspects.find((s) => s.isGuilty) ?? suspects[0];
    if (!apex) return;
    playCipherSuccess();
    submitAccusation(apex.id);
  };

  return (
    <div className="h-full overflow-y-auto px-3 py-3 pb-6 bg-[#0F161D]">
      <div className="max-w-2xl mx-auto flex flex-col gap-3">
        {/* Header */}
        <div className="rounded-2xl bg-[#16202A] border-2 border-emerald-400/60 p-4 flex items-center justify-between gap-3">
          <div>
            <div className="font-mono text-xs font-extrabold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4" />
              <span>AR Cryptozoology · Field Journal</span>
            </div>
            <h2 className="mt-1 text-xl font-extrabold text-white">
              Hidden Beasts of Manchester
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              Scan landmarks on the Radar &amp; Verify tabs to reveal camouflaged urban
              cryptids and fill your Field Journal.
            </p>
          </div>
          <div className="shrink-0 px-3 py-2 rounded-xl bg-[#0F161D] border-2 border-emerald-400/60 text-center">
            <div className="font-mono text-2xl font-extrabold text-emerald-300 leading-none">
              {discoveredCount}/{MANCHESTER_CRYPTIDS.length}
            </div>
            <div className="font-mono text-[10px] text-slate-400 mt-1">LOGGED</div>
          </div>
        </div>

        {/* Victory Banner */}
        {accusation?.isCorrect && (
          <div className="rounded-2xl bg-emerald-950/75 border-2 border-emerald-400 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-mono text-xs font-extrabold text-emerald-300 uppercase">
                <Award className="w-5 h-5" />
                <span>FIELD JOURNAL COMPLETE</span>
              </div>
              <span className="font-mono text-lg font-extrabold text-white">
                {accusation.score} PTS
              </span>
            </div>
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

        {/* Quick 2D Bio-Scanner Calibration Widget */}
        <div className="rounded-2xl bg-[#16202A] border border-[#2D4255] p-3.5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-emerald-300 font-bold flex items-center gap-1.5">
              <Radio className="w-4 h-4" />
              2D BIO-SCANNER CALIBRATION
            </span>
            <span className="text-slate-300">{scanPulse}% LOCK</span>
          </div>
          <div className="h-2.5 rounded-full bg-[#0F161D] overflow-hidden border border-[#2D4255]">
            <div
              className="h-full bg-emerald-400 transition-all duration-300"
              style={{ width: `${scanPulse}%` }}
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] text-slate-400">
              Tap to emit a calming harmonic pulse before scanning a habitat.
            </p>
            <button
              type="button"
              onClick={handleStabilizePulse}
              className="min-h-[38px] px-3 rounded-xl bg-emerald-400/15 border border-emerald-400 text-emerald-300 font-mono text-xs font-extrabold shrink-0"
            >
              {scanPulse >= 100 ? 'Signal Locked ✓' : 'Emit Pulse'}
            </button>
          </div>
        </div>

        {/* Cryptid Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {MANCHESTER_CRYPTIDS.map((cry, idx) => {
            const discovered = idx < discoveredCount;
            return (
              <article
                key={cry.id}
                className={`rounded-2xl p-3.5 border-2 transition flex flex-col gap-2 ${
                  discovered
                    ? 'bg-[#16202A] border-emerald-400/70'
                    : 'bg-[#16202A]/50 border-dashed border-[#2D4255]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className="inline-block font-mono text-[10px] font-extrabold uppercase px-2 py-0.5 rounded"
                      style={{
                        backgroundColor: discovered ? `${cry.accentHex}22` : '#0F161D',
                        color: discovered ? cry.accentHex : '#64748B',
                      }}
                    >
                      {cry.rarity} · {cry.habitatZone}
                    </span>
                    <h3 className="mt-1 text-base font-extrabold text-white">
                      {discovered ? cry.name : `Undiscovered Entity #${idx + 1}`}
                    </h3>
                    <div className="font-mono text-[11px] italic text-slate-400">
                      {discovered ? cry.species : 'Scan habitat geofence to reveal'}
                    </div>
                  </div>
                  {discovered ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  ) : (
                    <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {discovered
                    ? cry.lore
                    : `Audio signature detected: ${cry.soundCue}. Visit the next habitat stop on your radar.`}
                </p>
              </article>
            );
          })}
        </div>

        {/* Bottom Action */}
        {!accusation?.isCorrect && (
          <button
            type="button"
            onClick={allLogged ? handleCompleteJournal : () => setActiveTab('map')}
            className="touch-target h-12 rounded-xl bg-emerald-400 text-[#0F161D] font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>
              {allLogged
                ? 'Submit Complete Field Journal'
                : 'Track Next Habitat on Radar'}
            </span>
          </button>
        )}
      </div>
    </div>
  );
};
