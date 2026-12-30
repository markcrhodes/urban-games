import React, { useState } from 'react';
import {
  CloudOff,
  Flag,
  Lock,
  Radio,
  ShieldAlert,
  Swords,
  Zap,
} from 'lucide-react';
import type { NarrativeMode } from '../../types/mystery';
import { playCipherSuccess, playDetentTick } from '../../utils/tactileFeedback';

interface MultiTeamModePlaceholderViewProps {
  mode: NarrativeMode;
}

interface RiskRegionState {
  id: number;
  name: string;
  owner: 'Neutral' | 'Team Alpha' | 'Team Bravo' | 'Contested';
  subCluesSolved: number; // 0..5 (1 = temp claim, 5 = locked)
  locked: boolean;
}

const INITIAL_RISK_REGIONS: RiskRegionState[] = [
  { id: 1, name: "Civic Core & St Peter's", owner: 'Team Alpha', subCluesSolved: 5, locked: true },
  { id: 2, name: 'Northern Quarter', owner: 'Contested', subCluesSolved: 3, locked: false },
  { id: 3, name: 'Castlefield Canals', owner: 'Team Bravo', subCluesSolved: 5, locked: true },
  { id: 4, name: 'Medieval Quarter', owner: 'Team Alpha', subCluesSolved: 2, locked: false },
  { id: 5, name: 'Ancoats Mills', owner: 'Neutral', subCluesSolved: 0, locked: false },
  { id: 6, name: 'Deansgate & King St', owner: 'Team Bravo', subCluesSolved: 1, locked: false },
  { id: 7, name: 'Spinningfields', owner: 'Neutral', subCluesSolved: 0, locked: false },
  { id: 8, name: 'Piccadilly Basin', owner: 'Neutral', subCluesSolved: 0, locked: false },
  { id: 9, name: 'Oxford Road Arches', owner: 'Neutral', subCluesSolved: 0, locked: false },
  { id: 10, name: 'New Islington Marina', owner: 'Neutral', subCluesSolved: 0, locked: false },
];

export const MultiTeamModePlaceholderView: React.FC<
  MultiTeamModePlaceholderViewProps
> = ({ mode }) => {
  // Risk local sandbox state
  const [regions, setRegions] = useState<RiskRegionState[]>(INITIAL_RISK_REGIONS);
  const [tieBreakMessage, setTieBreakMessage] = useState<string | null>(null);

  // Asset Extraction local sandbox state
  const [carrier, setCarrier] = useState<'Dropped' | 'Your Team' | 'Rival Team'>('Dropped');
  const [sonarSeconds, setSonarSeconds] = useState(30);
  const [stealLog, setStealLog] = useState<string>(
    'Virtual asset dropped at Piccadilly Basin. Reach the geofence & decrypt first to take possession.'
  );

  const alphaLocked = regions.filter((r) => r.owner === 'Team Alpha' && r.locked).length;
  const bravoLocked = regions.filter((r) => r.owner === 'Team Bravo' && r.locked).length;

  const handleSimulateRiskSolve = (regionId: number) => {
    playDetentTick();
    setRegions((prev) =>
      prev.map((r) => {
        if (r.id !== regionId || r.locked) return r;
        if (r.owner === 'Contested') {
          playCipherSuccess();
          setTieBreakMessage(
            `Tie-break speed cipher won in ${r.name}! Team Alpha takes control (4/5 sub-clues).`
          );
          return { ...r, owner: 'Team Alpha', subCluesSolved: 4, locked: false };
        }
        const nextCount = Math.min(5, r.subCluesSolved + 1);
        const nowLocked = nextCount >= 5;
        if (nowLocked) playCipherSuccess();
        return {
          ...r,
          owner: 'Team Alpha',
          subCluesSolved: nextCount,
          locked: nowLocked,
        };
      })
    );
  };

  if (mode === 'Risk') {
    return (
      <div className="h-full overflow-y-auto px-3 py-3 pb-6 bg-[#0F161D]">
        <div className="max-w-3xl mx-auto flex flex-col gap-3">
          {/* Honest Cloud Backend Placeholder Banner */}
          <div className="rounded-2xl bg-amber-950/50 border-2 border-amber-400/70 p-4 flex items-start gap-3">
            <CloudOff className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
            <div>
              <div className="font-mono text-xs font-extrabold uppercase tracking-wider text-amber-300">
                MULTI-TEAM CLOUD SYNC PLACEHOLDER · LOCAL SANDBOX
              </div>
              <p className="mt-1 text-xs text-slate-200 leading-relaxed">
                Live 2-team <strong>City Risk</strong> needs a shared cloud backend (e.g.
                Firebase / Firestore) for real-time polygon shading, contested alerts, and
                cross-phone sync. Use this interactive preview below to test the 10-region
                capture &amp; tie-break rules!
              </p>
            </div>
          </div>

          {/* Scoreboard */}
          <div className="rounded-2xl bg-[#16202A] border-2 border-[#2D4255] p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-mono text-xs font-extrabold uppercase text-[#2DD4BF] flex items-center gap-1.5">
                <Flag className="w-4 h-4" />
                <span>Risk · Lock 5 of 10 Regions to Win</span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Tap any unlocked region to simulate solving a sub-clue (1 = Claim, 5 = Lock).
              </p>
            </div>
            <div className="flex items-center gap-2 font-mono text-xs font-extrabold">
              <span className="px-2.5 py-1.5 rounded-xl bg-cyan-950/70 border border-[#2DD4BF] text-[#2DD4BF]">
                ALPHA: {alphaLocked}/5 LOCKED
              </span>
              <span className="px-2.5 py-1.5 rounded-xl bg-rose-950/70 border border-rose-400 text-rose-300">
                BRAVO: {bravoLocked}/5 LOCKED
              </span>
            </div>
          </div>

          {tieBreakMessage && (
            <div className="rounded-xl bg-emerald-950/60 border border-emerald-400 px-3.5 py-2.5 text-xs font-mono text-emerald-200">
              {tieBreakMessage}
            </div>
          )}

          {/* 10 Geofenced Regions Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {regions.map((reg) => {
              const colorClass =
                reg.owner === 'Team Alpha'
                  ? 'border-[#2DD4BF] bg-[#16202A]'
                  : reg.owner === 'Team Bravo'
                  ? 'border-rose-400/80 bg-rose-950/20'
                  : reg.owner === 'Contested'
                  ? 'border-amber-400 bg-amber-950/25'
                  : 'border-[#2D4255] bg-[#16202A]/70';

              return (
                <button
                  key={reg.id}
                  type="button"
                  disabled={reg.locked}
                  onClick={() => handleSimulateRiskSolve(reg.id)}
                  className={`touch-target text-left rounded-2xl p-3.5 border-2 transition flex flex-col gap-2 ${colorClass}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-sm text-white">
                      {String(reg.id).padStart(2, '0')} · {reg.name}
                    </span>
                    {reg.locked ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-extrabold text-emerald-300">
                        <Lock className="w-3.5 h-3.5" />
                        LOCKED
                      </span>
                    ) : reg.owner === 'Contested' ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-extrabold text-amber-300">
                        <Swords className="w-3.5 h-3.5" />
                        TIE-BREAK
                      </span>
                    ) : (
                      <span className="font-mono text-[10px] text-slate-400">
                        {reg.owner.toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((pip) => (
                      <span
                        key={pip}
                        className={`flex-1 h-2 rounded-full ${
                          pip <= reg.subCluesSolved
                            ? reg.owner === 'Team Bravo'
                              ? 'bg-rose-400'
                              : reg.owner === 'Contested'
                              ? 'bg-amber-400'
                              : 'bg-[#2DD4BF]'
                            : 'bg-[#0F161D]'
                        }`}
                      />
                    ))}
                    <span className="ml-2 font-mono text-[11px] font-bold text-slate-300">
                      {reg.subCluesSolved}/5
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Asset Extraction Placeholder Preview
  return (
    <div className="h-full overflow-y-auto px-3 py-3 pb-6 bg-[#0F161D]">
      <div className="max-w-2xl mx-auto flex flex-col gap-3">
        {/* Honest Cloud Backend Placeholder Banner */}
        <div className="rounded-2xl bg-amber-950/50 border-2 border-amber-400/70 p-4 flex items-start gap-3">
          <CloudOff className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
          <div>
            <div className="font-mono text-xs font-extrabold uppercase tracking-wider text-amber-300">
              MULTI-TEAM CLOUD SYNC PLACEHOLDER · LOCAL SANDBOX
            </div>
            <p className="mt-1 text-xs text-slate-200 leading-relaxed">
              Live 2+ team <strong>Asset Extraction</strong> requires a real-time cloud
              database (e.g. Firebase / Firestore) for cross-team carrier beacons and
              anti-cheat cooldowns. Test the 30-second sonar ping &amp; counter-cipher steal
              mechanics below!
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#16202A] border-2 border-sky-400/70 p-4 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="font-mono text-xs font-extrabold uppercase text-sky-300 flex items-center gap-1.5">
              <Radio className="w-4 h-4" />
              <span>Asset Extraction · Hot-Potato Beacon</span>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-[#0F161D] border border-sky-400/50 font-mono text-xs font-extrabold text-sky-300">
              HOLDER: {carrier.toUpperCase()}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 font-mono text-xs">
            <div className="rounded-xl bg-[#0F161D] border border-[#2D4255] p-3">
              <div className="text-[10px] text-slate-400">DELAYED SONAR PING</div>
              <div className="text-lg font-extrabold text-sky-300 mt-0.5">
                Every {sonarSeconds}s
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                Prevents unsafe street sprinting
              </div>
            </div>
            <div className="rounded-xl bg-[#0F161D] border border-[#2D4255] p-3">
              <div className="text-[10px] text-slate-400">STREET SAFETY GUARD</div>
              <div className="text-lg font-extrabold text-emerald-300 mt-0.5 flex items-center gap-1">
                <ShieldAlert className="w-4 h-4" />
                ≤ 7 km/h
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                30m safe steal radius
              </div>
            </div>
          </div>

          <p className="text-xs font-mono text-slate-200 bg-[#0F161D] rounded-xl p-3 border border-[#2D4255]">
            {stealLog}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                playCipherSuccess();
                setCarrier('Your Team');
                setSonarSeconds(30);
                setStealLog(
                  'Counter-cipher solved! Your team secured the virtual asset. 60-second anti-steal cooldown active.'
                );
              }}
              className="touch-target h-12 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#0F161D] font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition"
            >
              <Zap className="w-4 h-4" />
              <span>Decrypt &amp; Claim Asset</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playDetentTick();
                setCarrier('Rival Team');
                setSonarSeconds(15);
                setStealLog(
                  'Rival squad entered 30m proximity and stole the asset! Track their next delayed sonar ping.'
                );
              }}
              className="touch-target h-12 rounded-xl bg-[#0F161D] border-2 border-rose-400/70 text-rose-300 font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition"
            >
              <Swords className="w-4 h-4" />
              <span>Simulate Rival Steal</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
