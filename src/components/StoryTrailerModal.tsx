import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronRight,
  Clock,
  Footprints,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { formatDistance } from '../utils/geo';
import { playDetentTick } from '../utils/tactileFeedback';
import type { NarrativeMode, TrailDefinition } from '../types/mystery';

interface TrailerScript {
  genreStamp: string;
  act1Kicker: string;
  act1Headline: string;
  act2Kicker: string;
  act2Quote: string;
  act3Kicker: string;
  act3Headline: string;
  act4Tagline: string;
  baseFreq: number;
}

const TRAILER_SCRIPTS: Record<NarrativeMode, TrailerScript> = {
  'Murder Mystery': {
    genreStamp: 'GASLIT NOIR // MANCHESTER 1918',
    act1Kicker: 'TONIGHT ON THE TOWPATH',
    act1Headline: 'Fog rolls over the black canals. Gaslamps flicker. Someone never made it home.',
    act2Kicker: 'THE INCITING CRIME',
    act2Quote:
      'Arthur Blackwood is pulled lifeless from the freezing water—and the phantom known as the Canal Pusher vanishes into the mist.',
    act3Kicker: 'TEN SUSPECTS. ONE KILLER.',
    act3Headline: 'Follow four physical dead-drops, shatter false alibis, and expose who waited by the lock.',
    act4Tagline: 'Step into the mist. Drag the truth out of the depths.',
    baseFreq: 146.83, // D3 minor noir
  },
  'Paranormal & Ghost Hunt': {
    genreStamp: 'SUPERNATURAL // EMF BREACH',
    act1Kicker: 'AFTER MIDNIGHT',
    act1Headline: 'The veil between centuries is tearing open across Manchester’s oldest stone arches.',
    act2Kicker: 'THE ANOMALY',
    act2Quote:
      'EMF needles spike without a power source. Whispered EVP loops echo from crypts that have been sealed for generations.',
    act3Kicker: 'TEN ENTITIES. ONE MASTER SPIRIT.',
    act3Headline: 'Track cold spots on radar, decode 6712 Hz ultrasonic signals, and banish the true apparition.',
    act4Tagline: 'Cross the threshold. Listen to what refuses to rest.',
    baseFreq: 130.81, // C3 eerie
  },
  'Espionage & Cold War Thriller': {
    genreStamp: 'CLASSIFIED // MI5-MCR-1963',
    act1Kicker: 'EYES ONLY BRIEFING',
    act1Headline: 'Beneath rain-slicked railway viaducts, a double agent has compromised the northern grid.',
    act2Kicker: 'THE INTERCEPT',
    act2Quote:
      'A Minox micro-film negative and a rogue 7720 kHz numbers broadcast point straight to a mole inside the city.',
    act3Kicker: 'TEN OPERATIVES. ONE TRAITOR.',
    act3Headline: 'Sweep dead-drop coordinates, verify border stamps, and burn the mole before extraction.',
    act4Tagline: 'Trust no one. Every street corner has ears.',
    baseFreq: 164.81, // E3 tension
  },
  'Treasure Hunt & Cryptic Heist': {
    genreStamp: 'VAULT CAPER // GUILD MASTER KEY',
    act1Kicker: 'THE IMPOSSIBLE JOB',
    act1Headline: 'No alarm tripped. No lock was forced. Yet the Guild’s cobblestone vault stands empty.',
    act2Kicker: 'THE TRAIL OF BRASS',
    act2Quote:
      'Left behind: a single Chubb tumbler pin, a medieval salvage charter, and a clocktower chime cipher.',
    act3Kicker: 'TEN SPECIALISTS. ONE MASTERMIND.',
    act3Headline: 'Crack four mechanical dead-drops across the Medieval Quarter and reclaim the stolen key.',
    act4Tagline: 'Beat the vault. Outsmart the crew.',
    baseFreq: 196.0, // G3 caper
  },
  'Sci-Fi Survival & Outbreak': {
    genreStamp: 'BIO-THRILLER // HELIX-9 LOCKDOWN',
    act1Kicker: 'CONTAINMENT BREACH',
    act1Headline: 'Lab 4 has gone dark. Neon quarantine warnings flash above rain-soaked concrete alleys.',
    act2Kicker: 'PROTOCOL ZERO',
    act2Quote:
      'A rogue Helix-9 strain is loose in the bio-grid—and only four encrypted checkpoints hold the antidote checksum.',
    act3Kicker: 'TEN CLEARANCES. ONE SABOTEUR.',
    act3Headline: 'Override mesh relays, trace cryo-canisters, and synthesize the cure before lockdown seals.',
    act4Tagline: 'Time is ticking. Save the grid.',
    baseFreq: 138.59, // C#3 sci-fi pulse
  },
  'Culinary & Pub Crawl Quest': {
    genreStamp: 'SOCIAL QUEST // LAST ORDERS',
    act1Kicker: 'WARM LIGHTS. HIDDEN CLUES.',
    act1Headline: 'Underneath Manchester’s brick railway arches, tonight’s pub crawl hides a cheeky secret.',
    act2Kicker: 'THE CELLAR MYSTERY',
    act2Quote:
      'A missing cellar brass key, a spiced coriander ledger, and ten tipsy regulars who all swear they stayed at the bar.',
    act3Kicker: 'TEN REGULARS. ONE ESCORT.',
    act3Headline: 'Follow acoustic cask taps from tavern to tavern, clear the innocent, and find who holds the key.',
    act4Tagline: 'Grab your squad. Follow the lanterns.',
    baseFreq: 220.0, // A3 warm
  },
  'The Relic Hunt': {
    genreStamp: 'ARTIFACT EXPEDITION // CROWN OF THE IRWELL',
    act1Kicker: 'SHATTERED ACROSS MANCHESTER',
    act1Headline: 'An ancient guild astrolabe was broken into fragments and hidden inside the city’s stonework.',
    act2Kicker: 'THE RELIC TRAIL',
    act2Quote:
      'Each landmark holds one missing shard—unlock the physical cipher to claim it into your team’s vault.',
    act3Kicker: 'COLLECT. ALIGN. FORGE.',
    act3Headline: 'Gather every artifact piece and rotate them into alignment on the Relic Assembly Canvas.',
    act4Tagline: 'Find the shards. Restore the Crown.',
    baseFreq: 196.0,
  },
  'The Chrono-Anomaly': {
    genreStamp: 'DUAL-TIMELINE // 1894 ↔ PRESENT',
    act1Kicker: 'A FRACTURE IN TIME',
    act1Headline: 'Victorian Manchester is bleeding through modern streets across St Peter’s Square.',
    act2Kicker: 'PAST MEETS PRESENT',
    act2Quote:
      'Drag the archival time-slider at each landmark to uncover what stood here over a century ago.',
    act3Kicker: 'TWO TIMELINES. ONE ANCHOR.',
    act3Headline: 'Spot historical clues in the 1894 plates to extract the temporal code and seal the rift.',
    act4Tagline: 'Slide through history. Fix the timeline.',
    baseFreq: 155.56,
  },
  'The Reverse Heist': {
    genreStamp: 'STEALTH INFILTRATION // SILENT SWAP',
    act1Kicker: 'DON’T STEAL IT — PLANT IT',
    act1Headline: 'Virtual laser grids and acoustic sensors blanket the district. Your mission: slip past unseen.',
    act2Kicker: 'THREE STEALTH STRIKES',
    act2Quote:
      'Hack each sensor array at safe waypoints to open a quiet corridor before swapping the decoy.',
    act3Kicker: 'STAY SILENT. STAY SHARP.',
    act3Headline: 'Disable the security grid, avoid detection, and plant the artifact without tripping the alarm.',
    act4Tagline: 'Ghost in. Plant the decoy. Vanish.',
    baseFreq: 138.59,
  },
  'AR Cryptozoology': {
    genreStamp: 'URBAN WILDLIFE // FIELD JOURNAL',
    act1Kicker: 'HIDDEN IN PLAIN SIGHT',
    act1Headline: 'Mythical creatures roam Manchester’s canals, mills, and stone arches—invisible to the naked eye.',
    act2Kicker: 'HABITAT SIGNAL DETECTED',
    act2Quote:
      'Track radar pings to each habitat, stabilize your bio-scanner, and reveal the hidden cryptid.',
    act3Kicker: 'SCAN. CALM. CATALOG.',
    act3Headline: 'Log rare and mythic Manchester entities into your squad’s interactive Field Journal.',
    act4Tagline: 'Tune the scanner. Discover the unseen.',
    baseFreq: 174.61,
  },
  Risk: {
    genreStamp: '2-TEAM TERRITORY CONTROL // CLOUD PREVIEW',
    act1Kicker: 'TEN REGIONS. TWO TEAMS.',
    act1Headline: 'Central Manchester is divided into 10 contested districts waiting to be claimed.',
    act2Kicker: 'CAPTURE & LOCK',
    act2Quote:
      'Solve 1 sub-clue to claim a region, or finish the chain to lock it permanently—watch for tie-breaks!',
    act3Kicker: 'LOCK FIVE REGIONS TO WIN',
    act3Headline: 'Preview the live 10-region territory map and Contested speed-cipher tie-breaker in sandbox mode.',
    act4Tagline: 'Claim the streets. Lock the city.',
    baseFreq: 146.83,
  },
  'Asset Extraction': {
    genreStamp: '2+ TEAM BEACON CHASE // CLOUD PREVIEW',
    act1Kicker: 'PACKAGE DROPPED',
    act1Headline: 'An encrypted virtual asset has landed somewhere in Manchester—and every rival team is moving.',
    act2Kicker: '30-SECOND SONAR PINGS',
    act2Quote:
      'Decrypt first to take possession, obey the walking-speed safety guard, and fend off counter-cipher steals.',
    act3Kicker: 'HOLD UNTIL EXTRACTION',
    act3Headline: 'Preview the delayed sonar radar, anti-run safety guard, and counter-cipher steal demo.',
    act4Tagline: 'Track the ping. Steal the signal.',
    baseFreq: 164.81,
  },
};

const ACT_DURATIONS_MS = [3800, 4600, 4400, 5000];
const KB_CLASSES = [
  'animate-kb-zoom-in',
  'animate-kb-pan-right',
  'animate-kb-pan-left',
  'animate-kb-zoom-out',
];

class TrailerScoreEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;

  start(baseFreq: number): void {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    this.stop();
    try {
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.001, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0.09, ctx.currentTime + 0.8);
      master.connect(ctx.destination);
      this.ctx = ctx;
      this.master = master;

      // Deep cinematic sub-drone + fifth
      [baseFreq * 0.5, baseFreq, baseFreq * 1.498].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.value = i === 0 ? 0.35 : 0.16;
        osc.connect(gain);
        gain.connect(master);
        osc.start();
      });
    } catch {
      this.stop();
    }
  }

  pulse(freq: number): void {
    if (!this.ctx || !this.master) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.5, now + 0.45);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.52);
    } catch {
      // Ignore audio errors
    }
  }

  stop(): void {
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.master = null;
    }
  }
}

interface StoryTrailerModalProps {
  trail: TrailDefinition;
  clueCount: number;
  suspectCount: number;
  totalWalkMeters: number;
  estimatedTotalMinutes: number;
  initialMuted: boolean;
  onClose: () => void;
  onAcceptMission: () => void;
}

export const StoryTrailerModal: React.FC<StoryTrailerModalProps> = ({
  trail,
  clueCount,
  suspectCount,
  totalWalkMeters,
  estimatedTotalMinutes,
  initialMuted,
  onClose,
  onAcceptMission,
}) => {
  const [actIdx, setActIdx] = useState(0);
  const [actProgress, setActProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(initialMuted);

  const scoreRef = useRef<TrailerScoreEngine | null>(null);
  const accent = trail.accentHex ?? '#2DD4BF';
  const script = TRAILER_SCRIPTS[trail.mode];

  const featuredSuspects = useMemo(() => {
    return trail.suspects.slice(0, 4).map((s) => ({
      ...s,
      meta: trail.suspectMeta[s.id],
    }));
  }, [trail]);

  // Manage synthesized trailer score lifecycle
  useEffect(() => {
    if (isMuted || !isPlaying) {
      scoreRef.current?.stop();
      scoreRef.current = null;
      return;
    }
    const engine = new TrailerScoreEngine();
    engine.start(script.baseFreq);
    scoreRef.current = engine;

    return () => {
      engine.stop();
      scoreRef.current = null;
    };
  }, [isMuted, isPlaying, script.baseFreq]);

  // Pulse subtly on act transition
  useEffect(() => {
    if (!isMuted && isPlaying) {
      scoreRef.current?.pulse(script.baseFreq * (1 + actIdx * 0.12));
    }
  }, [actIdx, isMuted, isPlaying, script.baseFreq]);

  // Escape key to close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  // Smooth act progression timer
  useEffect(() => {
    if (!isPlaying) return;
    const duration = ACT_DURATIONS_MS[actIdx];
    const startAt = performance.now() - (actProgress / 100) * duration;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startAt;
      const pct = Math.min(100, (elapsed / duration) * 100);
      setActProgress(pct);

      if (elapsed >= duration) {
        if (actIdx < ACT_DURATIONS_MS.length - 1) {
          setActIdx((prev) => prev + 1);
          setActProgress(0);
        } else {
          setIsPlaying(false);
          setActProgress(100);
        }
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [actIdx, isPlaying]); // eslint-disable-line react-hooks/exhaustive-deps

  const jumpToAct = (idx: number) => {
    playDetentTick();
    setActIdx(idx);
    setActProgress(0);
    setIsPlaying(true);
  };

  const handleReplay = () => {
    playDetentTick();
    setActIdx(0);
    setActProgress(0);
    setIsPlaying(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${trail.title} Story Trailer`}
      className="fixed inset-0 z-50 bg-[#05080C]/95 backdrop-blur-xl flex items-center justify-center safe-inset-modal"
    >
      {/* Clickable backdrop to close */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0"
      />

      {/* Cinema Frame Container */}
      <div
        className="relative z-10 w-full max-w-4xl max-h-[92dvh] overflow-y-auto rounded-3xl bg-[#070B10] border-2 shadow-[0_30px_90px_rgba(0,0,0,0.9)] flex flex-col"
        style={{
          borderColor: `${accent}80`,
          boxShadow: `0 24px 80px -12px ${accent}45`,
        }}
      >
        {/* Top Letterbox Bar + Act Scrubber */}
        <div className="relative z-30 bg-[#05080C] px-4 sm:px-6 pt-3 pb-2.5 border-b border-white/10">
          {/* 4-Act Story Progress Bars */}
          <div className="grid grid-cols-4 gap-1.5 mb-2.5">
            {ACT_DURATIONS_MS.map((_, i) => {
              const fill = i < actIdx ? 100 : i === actIdx ? actProgress : 0;
              return (
                <button
                  key={i}
                  type="button"
                  aria-label={`Jump to Act ${i + 1}`}
                  onClick={() => jumpToAct(i)}
                  className="h-2 rounded-full bg-white/15 overflow-hidden hover:bg-white/25 transition"
                >
                  <div
                    className="h-full rounded-full transition-[width] duration-75"
                    style={{
                      width: `${fill}%`,
                      backgroundColor: accent,
                    }}
                  />
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2 h-2 rounded-full animate-pulse shrink-0"
                style={{ backgroundColor: accent }}
              />
              <span
                className="font-mono text-[10px] sm:text-xs font-extrabold uppercase tracking-widest truncate"
                style={{ color: accent }}
              >
                {script.genreStamp}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  playDetentTick();
                  if (actIdx === 3 && actProgress >= 100) {
                    handleReplay();
                  } else {
                    setIsPlaying((p) => !p);
                  }
                }}
                aria-label={isPlaying ? 'Pause trailer' : 'Play trailer'}
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </button>

              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                aria-label={isMuted ? 'Unmute trailer audio' : 'Mute trailer audio'}
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition"
              >
                {isMuted ? (
                  <VolumeX className="w-4 h-4 text-slate-400" />
                ) : (
                  <Volume2 className="w-4 h-4" style={{ color: accent }} />
                )}
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Skip and close trailer"
                className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 font-mono text-[11px] font-bold uppercase tracking-wider flex items-center gap-1 transition"
              >
                <span className="hidden sm:inline">Skip</span>
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Main Widescreen Cinema Stage */}
        <div className="relative min-h-[300px] sm:min-h-[410px] w-full overflow-hidden flex items-center justify-center shrink-0">
          {/* Animated Ken Burns Cover Backdrop */}
          {trail.coverImage && (
            <img
              key={actIdx}
              src={trail.coverImage}
              alt={trail.title}
              className={`absolute inset-0 h-full w-full object-cover ${KB_CLASSES[actIdx]}`}
            />
          )}

          {/* Theatrical Vignette & Scrims */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05080C] via-[#05080C]/55 to-[#05080C]/75"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(circle at 50% 45%, ${accent}20 0%, rgba(5,8,12,0.82) 78%)`,
            }}
          />

          {/* Subtle Cinema Viewfinder Corners */}
          <div className="pointer-events-none absolute top-4 left-4 w-5 h-5 border-t-2 border-l-2 border-white/35" />
          <div className="pointer-events-none absolute top-4 right-4 w-5 h-5 border-t-2 border-r-2 border-white/35" />
          <div className="pointer-events-none absolute bottom-4 left-4 w-5 h-5 border-b-2 border-l-2 border-white/35" />
          <div className="pointer-events-none absolute bottom-4 right-4 w-5 h-5 border-b-2 border-r-2 border-white/35" />

          {/* ACT I: THE SETTING */}
          {actIdx === 0 && (
            <div
              key="act-0"
              className="animate-fade-slide-up relative z-10 max-w-2xl mx-auto px-6 sm:px-10 text-center"
            >
              <div
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#05080C]/80 border font-mono text-[11px] font-extrabold uppercase tracking-[0.2em]"
                style={{ borderColor: `${accent}70`, color: accent }}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>{script.act1Kicker}</span>
              </div>
              <h3 className="font-display mt-4 text-2xl sm:text-4xl font-bold text-white tracking-tight leading-[1.15] drop-shadow-[0_4px_20px_rgba(0,0,0,0.9)]">
                {script.act1Headline}
              </h3>
              <p className="mt-4 font-mono text-xs text-slate-300 uppercase tracking-widest">
                SETTING // {trail.districtName}
              </p>
            </div>
          )}

          {/* ACT II: THE INCITING INCIDENT */}
          {actIdx === 1 && (
            <div
              key="act-1"
              className="animate-fade-slide-up relative z-10 max-w-2xl mx-auto px-6 sm:px-10 text-center"
            >
              <div
                className="font-mono text-xs font-extrabold uppercase tracking-[0.25em]"
                style={{ color: accent }}
              >
                {script.act2Kicker}
              </div>
              <blockquote
                className="mt-4 text-lg sm:text-2xl font-bold text-slate-100 leading-relaxed pl-4 sm:pl-6 border-l-4 text-left bg-[#05080C]/65 backdrop-blur-sm rounded-r-2xl p-4 sm:p-5 shadow-2xl"
                style={{ borderColor: accent }}
              >
                “{script.act2Quote}”
              </blockquote>
            </div>
          )}

          {/* ACT III: THE SUSPECT CAST & HUNT */}
          {actIdx === 2 && (
            <div
              key="act-2"
              className="animate-fade-slide-up relative z-10 w-full max-w-3xl mx-auto px-5 sm:px-8 text-center"
            >
              <div
                className="font-mono text-xs font-extrabold uppercase tracking-[0.24em]"
                style={{ color: accent }}
              >
                {script.act3Kicker}
              </div>
              <h3 className="font-display mt-2 text-xl sm:text-3xl font-bold text-white tracking-tight leading-snug">
                {script.act3Headline}
              </h3>

              {/* Suspect Cast Mugshot Strip */}
              <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {featuredSuspects.map((sus) => (
                  <div
                    key={sus.id}
                    className="rounded-2xl bg-[#0B1117]/90 border border-white/15 p-2.5 flex flex-col items-center text-center shadow-xl"
                  >
                    {sus.meta?.portraitImage ? (
                      <img
                        src={sus.meta.portraitImage}
                        alt={sus.alias}
                        className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-cover border border-white/20 bg-[#141E28]"
                      />
                    ) : (
                      <div
                        className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl flex items-center justify-center font-mono font-extrabold text-sm border border-white/20 bg-[#141E28]"
                        style={{ color: accent }}
                      >
                        {sus.meta?.avatarCode ?? '??'}
                      </div>
                    )}
                    <div className="mt-2 text-xs font-extrabold text-white line-clamp-1">
                      {sus.meta?.realName ?? sus.alias}
                    </div>
                    <div className="font-mono text-[10px] text-slate-400 line-clamp-1">
                      {sus.alias}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ACT IV: THEATRICAL TITLE CARD & MISSION ACCEPT */}
          {actIdx === 3 && (
            <div
              key="act-3"
              className="animate-fade-slide-up relative z-10 w-full max-w-2xl mx-auto px-6 sm:px-10 text-center"
            >
              <div
                className="animate-stamp-slam inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#05080C]/90 border-2 font-mono text-[11px] font-extrabold uppercase tracking-widest mb-3"
                style={{ borderColor: accent, color: accent }}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>CASE FILE // {trail.caseCode}</span>
              </div>

              <h2 className="font-display text-3xl sm:text-5xl font-bold text-white tracking-tight leading-[1.06] drop-shadow-[0_6px_28px_rgba(0,0,0,0.95)]">
                {trail.title}
              </h2>
              <p
                className="mt-2 font-mono text-xs sm:text-sm font-bold uppercase tracking-wider"
                style={{ color: accent }}
              >
                {trail.subtitle}
              </p>
              <p className="mt-3 text-sm sm:text-base text-slate-200 italic">
                “{script.act4Tagline}”
              </p>

              {/* Telemetry Pills */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2 font-mono text-xs">
                <span className="px-3 py-1.5 rounded-xl bg-[#0B1117]/90 border border-white/15 text-white inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" style={{ color: accent }} />
                  {clueCount} Clues
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-[#0B1117]/90 border border-white/15 text-white inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" style={{ color: accent }} />
                  {suspectCount} Suspects
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-[#0B1117]/90 border border-white/15 text-white inline-flex items-center gap-1.5">
                  <Footprints className="w-3.5 h-3.5" style={{ color: accent }} />
                  {formatDistance(totalWalkMeters)}
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-[#0B1117]/90 border border-white/15 text-white inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" style={{ color: accent }} />
                  ~{estimatedTotalMinutes} min
                </span>
              </div>
            </div>
          )}

          {/* Tap right side to advance act quickly */}
          {actIdx < 3 && (
            <button
              type="button"
              onClick={() => jumpToAct(actIdx + 1)}
              aria-label="Next trailer scene"
              className="absolute bottom-4 right-4 z-20 px-3 py-1.5 rounded-xl bg-[#05080C]/80 border border-white/20 hover:border-white/50 text-xs font-mono font-bold text-slate-200 inline-flex items-center gap-1 transition"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Bottom Letterbox Action Bar */}
        <div className="relative z-30 bg-[#05080C] px-4 sm:px-6 py-3.5 border-t border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <div className="flex items-center justify-between sm:justify-start gap-3">
            <span className="font-mono text-[11px] font-bold text-slate-400">
              ACT 0{actIdx + 1} / 04
            </span>
            <button
              type="button"
              onClick={handleReplay}
              className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-mono font-bold text-slate-200 inline-flex items-center gap-1.5 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Replay Trailer</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              playDetentTick();
              onAcceptMission();
            }}
            style={{ backgroundColor: accent }}
            className="touch-target h-12 px-6 rounded-xl text-[#05080C] font-extrabold text-sm uppercase tracking-wider inline-flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition shadow-lg"
          >
            <Check className="w-4 h-4 stroke-[3]" />
            <span>Choose This Story &amp; Configure</span>
          </button>
        </div>
      </div>
    </div>
  );
};
