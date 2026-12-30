import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ShieldAlert,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { CHRONO_ARCHIVES } from '../../data/extendedModes';
import type { NarrativeMode, WaypointNode } from '../../types/mystery';
import { playCipherError, playCipherSuccess, playDetentTick } from '../../utils/tactileFeedback';

interface ModeMechanicPanelProps {
  mode: NarrativeMode;
  waypoint: WaypointNode;
  waypointIndex: number;
}

/**
 * Mode-specific interactive field mechanics rendered inside ClueVerifierView:
 *  - The Chrono-Anomaly: Interactive Past (1894-1967) vs. Present archival time-slider
 *  - The Reverse Heist: Stealth Integrity (3 strikes) + Laser Grid Hack mini-game
 */
export const ModeMechanicPanel: React.FC<ModeMechanicPanelProps> = ({
  mode,
  waypoint,
  waypointIndex,
}) => {
  // Chrono-Anomaly slider (0 = Present, 100 = Past Archival Plate)
  const [chronoBlend, setChronoBlend] = useState(15);

  // Reverse Heist sensor hack state
  const [stealthStrikes, setStealthStrikes] = useState(3);
  const [sensorPos, setSensorPos] = useState(15);
  const [hackedCount, setHackedCount] = useState(0);
  const [heistStatus, setHeistStatus] = useState<string | null>(null);

  useEffect(() => {
    setChronoBlend(15);
    setHackedCount(0);
    setHeistStatus(null);
  }, [waypoint.id]);

  // Smooth oscillating laser sweep for Reverse Heist
  useEffect(() => {
    if (mode !== 'The Reverse Heist' || hackedCount >= 3) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 750;
      const pos = 50 + Math.sin(t * 2.1) * 44; // 6..94
      setSensorPos(pos);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [mode, hackedCount]);

  if (mode === 'The Chrono-Anomaly') {
    const archive = CHRONO_ARCHIVES[waypointIndex % CHRONO_ARCHIVES.length];
    const pastRevealed = chronoBlend >= 60;

    return (
      <section className="rounded-2xl bg-[#16202A] border-2 border-violet-400/70 p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="font-mono text-xs font-extrabold uppercase tracking-wider text-violet-300 flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            <span>Chrono-Slider · Present ↔ {archive.pastYear}</span>
          </div>
          <span className="font-mono text-[11px] font-bold text-slate-300">
            {pastRevealed ? `ARCHIVAL ${archive.pastYear}` : 'PRESENT 2026'}
          </span>
        </div>

        {/* Dual-Layer Past vs Present Visual Window */}
        <div className="relative rounded-xl overflow-hidden border border-[#2D4255] bg-[#0F161D] p-3.5 min-h-[120px]">
          <div
            className="transition-opacity duration-200"
            style={{ opacity: Math.max(0.2, 1 - chronoBlend / 100) }}
          >
            <div className="font-mono text-[10px] uppercase text-[#2DD4BF] font-bold">
              PRESENT DAY VIEW · {waypoint.name}
            </div>
            <p className="mt-1 text-xs text-slate-200 leading-relaxed">
              {archive.presentObservation}
            </p>
          </div>

          <div
            className="mt-2 pt-2 border-t border-amber-400/30 rounded-lg transition-opacity duration-200"
            style={{
              opacity: Math.max(0.15, chronoBlend / 100),
              backgroundColor: `rgba(180, 120, 40, ${(chronoBlend / 100) * 0.16})`,
              padding: '8px',
            }}
          >
            <div className="font-mono text-[10px] uppercase text-amber-300 font-extrabold">
              ARCHIVE PLATE #{archive.pastYear} · {archive.pastTitle}
            </div>
            <p className="mt-1 text-xs text-amber-100 leading-relaxed">
              {archive.pastDescription}
            </p>
            {pastRevealed && (
              <div className="mt-2 inline-block px-2.5 py-1 rounded-md bg-amber-400/20 border border-amber-300 font-mono text-xs font-extrabold text-amber-200">
                TEMPORAL ANCHOR CODE: {waypoint.deadDropCode}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] text-[#2DD4BF] font-bold">NOW</span>
          <input
            type="range"
            min={0}
            max={100}
            value={chronoBlend}
            onChange={(e) => {
              setChronoBlend(Number(e.target.value));
              playDetentTick();
            }}
            aria-label="Past and Present timeline slider"
            className="flex-1 accent-violet-400 cursor-pointer"
          />
          <span className="font-mono text-[11px] text-amber-300 font-bold">
            {archive.pastYear}
          </span>
        </div>
        <p className="text-[11px] text-slate-400">{archive.anomalyRiddle}</p>
      </section>
    );
  }

  if (mode === 'The Reverse Heist') {
    const gridDisabled = hackedCount >= 3;
    const inSafeZone = sensorPos >= 34 && sensorPos <= 66;

    const handleHackTap = () => {
      if (gridDisabled) return;
      if (inSafeZone) {
        playCipherSuccess();
        const next = hackedCount + 1;
        setHackedCount(next);
        setHeistStatus(
          next >= 3
            ? `Laser Grid Disabled! Silent override code: ${waypoint.deadDropCode}`
            : `Node ${next}/3 bypassed cleanly — keep it quiet!`
        );
      } else {
        playCipherError();
        setStealthStrikes((s) => Math.max(0, s - 1));
        setHeistStatus('Sensor sweep grazed! 5-sec drift buffer absorbed the alert — time the green zone.');
      }
    };

    return (
      <section className="rounded-2xl bg-[#16202A] border-2 border-rose-400/70 p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="font-mono text-xs font-extrabold uppercase tracking-wider text-rose-300 flex items-center gap-1.5">
            {gridDisabled ? (
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            ) : (
              <ShieldAlert className="w-4 h-4 text-rose-400" />
            )}
            <span>Reverse Heist · Virtual Laser Grid</span>
          </div>
          <div className="flex items-center gap-1 font-mono text-[11px] font-extrabold">
            <span className="text-slate-400">STEALTH:</span>
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className={`w-2.5 h-2.5 rounded-full ${
                  i < stealthStrikes ? 'bg-emerald-400' : 'bg-rose-500/40'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Oscillating Sensor Sweep Bar */}
        <div className="relative h-8 rounded-xl bg-[#0F161D] border border-[#2D4255] overflow-hidden">
          {/* Safe Green Corridor (34%..66%) */}
          <div
            className="absolute top-0 bottom-0 bg-emerald-500/25 border-x border-emerald-400/80"
            style={{ left: '34%', width: '32%' }}
          />
          {!gridDisabled && (
            <div
              className="absolute top-1 bottom-1 w-2.5 rounded-full bg-rose-400 shadow-lg shadow-rose-500/60"
              style={{ left: `calc(${sensorPos}% - 5px)` }}
            />
          )}
          {gridDisabled && (
            <div className="absolute inset-0 flex items-center justify-center font-mono text-xs font-extrabold text-emerald-300 gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>GRID BYPASSED · CODE {waypoint.deadDropCode}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs text-slate-300">
            Sensors Hacked: <strong className="text-[#2DD4BF]">{hackedCount}/3</strong>
          </span>
          <button
            type="button"
            disabled={gridDisabled}
            onClick={handleHackTap}
            className="touch-target px-4 h-10 rounded-xl bg-rose-500 disabled:bg-emerald-900/50 disabled:text-emerald-300 hover:bg-rose-400 text-white font-extrabold text-xs uppercase tracking-wider flex items-center gap-1.5 transition"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>{gridDisabled ? 'Grid Offline' : 'Hack in Green Zone'}</span>
          </button>
        </div>

        {heistStatus && (
          <p className="text-xs font-mono text-slate-200 bg-[#0F161D] rounded-lg px-2.5 py-1.5 border border-[#2D4255]">
            {heistStatus}
          </p>
        )}
      </section>
    );
  }

  return null;
};
