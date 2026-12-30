import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Film,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getTrailForMode } from '../data/trails';
import { getDirectorMediaBlob } from '../services/directorMediaDb';
import { useGameStore } from '../store/useGameStore';
import { buildJourneyStoryboard, type MontageSlide } from '../utils/directorEngine';

interface JourneyMontagePlayerProps {
  onClose: () => void;
}

/**
 * Lightweight, 100% offline Web Audio cinematic underscore pad.
 */
class CinematicUnderscore {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private timer: number | null = null;
  private chordIdx = 0;

  start(): void {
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
      master.gain.value = 0.08;
      master.connect(ctx.destination);
      this.ctx = ctx;
      this.master = master;

      const chords = [
        [220, 261.63, 329.63, 440], // Am
        [174.61, 220, 261.63, 349.23], // F
        [196, 246.94, 293.66, 392], // G
        [164.81, 220, 246.94, 329.63], // Em7
      ];

      const playChord = () => {
        if (!this.ctx || !this.master) return;
        const now = this.ctx.currentTime;
        const notes = chords[this.chordIdx % chords.length];
        this.chordIdx++;

        notes.forEach((freq) => {
          if (!this.ctx || !this.master) return;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.18, now + 0.9);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 3.8);
          osc.connect(gain);
          gain.connect(this.master);
          osc.start(now);
          osc.stop(now + 3.9);
        });
      };

      playChord();
      this.timer = window.setInterval(playChord, 3800);
    } catch {
      this.stop();
    }
  }

  stop(): void {
    if (this.timer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.master = null;
    }
  }
}

function getKenBurnsClass(variant?: MontageSlide['kenBurnsVariant']): string {
  switch (variant) {
    case 'zoom-out':
      return 'animate-kb-zoom-out';
    case 'pan-right':
      return 'animate-kb-pan-right';
    case 'pan-left':
      return 'animate-kb-pan-left';
    default:
      return 'animate-kb-zoom-in';
  }
}

export const JourneyMontagePlayer: React.FC<JourneyMontagePlayerProps> = ({
  onClose,
}) => {
  const session = useGameStore((s) => s.session);
  const directorClips = useGameStore((s) => s.directorClips);
  const accusation = useGameStore((s) => s.accusation);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const getActiveWaypoints = useGameStore((s) => s.getActiveWaypoints);
  const getActiveClues = useGameStore((s) => s.getActiveClues);
  const getHydratedSuspects = useGameStore((s) => s.getHydratedSuspects);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [musicOn, setMusicOn] = useState(soundEnabled);
  const [progress, setProgress] = useState(0);
  const [mediaUrls, setMediaUrls] = useState<Record<string, string>>({});

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const underscoreRef = useRef<CinematicUnderscore | null>(null);

  const slides = useMemo(() => {
    if (!session) return [];
    const trail = getTrailForMode(session.narrativeMode);
    return buildJourneyStoryboard({
      session,
      trail,
      waypoints: getActiveWaypoints(),
      clues: getActiveClues(),
      suspects: getHydratedSuspects(),
      clips: directorClips,
      accusation,
    });
  }, [
    session,
    directorClips,
    accusation,
    getActiveWaypoints,
    getActiveClues,
    getHydratedSuspects,
  ]);

  // Load user photo/video blobs from IndexedDB into ObjectURLs
  useEffect(() => {
    let cancelled = false;
    const createdUrls: string[] = [];

    const loadAll = async () => {
      const nextMap: Record<string, string> = {};
      for (const slide of slides) {
        if (!slide.clipId) continue;
        const blob = await getDirectorMediaBlob(slide.clipId);
        if (blob && !cancelled) {
          const url = URL.createObjectURL(blob);
          createdUrls.push(url);
          nextMap[slide.clipId] = url;
        }
      }
      if (!cancelled) {
        setMediaUrls(nextMap);
      }
    };

    void loadAll();
    return () => {
      cancelled = true;
      createdUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [slides]);

  // Cinematic underscore audio lifecycle
  useEffect(() => {
    if (!underscoreRef.current) {
      underscoreRef.current = new CinematicUnderscore();
    }
    if (isPlaying && musicOn) {
      underscoreRef.current.start();
    } else {
      underscoreRef.current.stop();
    }
    return () => {
      underscoreRef.current?.stop();
    };
  }, [isPlaying, musicOn]);

  const currentSlide = slides[currentIndex];
  const isFinished = currentIndex >= slides.length - 1 && progress >= 1;

  // Slide progress ticker
  useEffect(() => {
    if (!currentSlide || !isPlaying) return;

    setProgress(0);
    const duration = currentSlide.durationMs;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / duration);
      setProgress(ratio);

      if (ratio >= 1) {
        if (currentIndex < slides.length - 1) {
          setCurrentIndex((i) => i + 1);
        } else {
          setIsPlaying(false);
        }
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [currentIndex, currentSlide, isPlaying, slides.length]);

  // Sync HTML5 video play/pause
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (isPlaying) {
      void vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [isPlaying, currentIndex, mediaUrls]);

  if (!session || !currentSlide) return null;

  const resolvedMediaUrl = currentSlide.clipId
    ? mediaUrls[currentSlide.clipId]
    : currentSlide.imageUrl;

  const handlePrev = () => {
    setProgress(0);
    setCurrentIndex((i) => Math.max(0, i - 1));
    setIsPlaying(true);
  };

  const handleNext = () => {
    setProgress(0);
    if (currentIndex < slides.length - 1) {
      setCurrentIndex((i) => i + 1);
      setIsPlaying(true);
    } else {
      setIsPlaying(false);
      setProgress(1);
    }
  };

  const handleReplay = () => {
    setCurrentIndex(0);
    setProgress(0);
    setIsPlaying(true);
  };

  return (
    <div
      className="fixed inset-0 z-[1200] bg-black flex flex-col text-white select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Cinematic Journey Montage"
    >
      {/* Top Stories-Style Progress Bar + Controls */}
      <div className="relative z-20 px-3 pt-3 pb-2 bg-gradient-to-b from-black/90 via-black/60 to-transparent">
        <div className="max-w-3xl mx-auto flex flex-col gap-2.5">
          {/* Progress segments */}
          <div className="flex items-center gap-1">
            {slides.map((s, idx) => {
              const fill =
                idx < currentIndex ? 100 : idx === currentIndex ? progress * 100 : 0;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Jump to scene ${idx + 1}`}
                  onClick={() => {
                    setCurrentIndex(idx);
                    setProgress(0);
                    setIsPlaying(true);
                  }}
                  className="flex-1 h-1.5 rounded-full bg-white/25 overflow-hidden"
                >
                  <div
                    className="h-full rounded-full transition-[width] duration-75"
                    style={{
                      width: `${fill}%`,
                      backgroundColor: currentSlide.accentHex,
                    }}
                  />
                </button>
              );
            })}
          </div>

          {/* Header Bar */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                style={{ backgroundColor: `${currentSlide.accentHex}26`, color: currentSlide.accentHex }}
              >
                <Film className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="font-mono text-[10px] uppercase tracking-widest text-slate-300 truncate">
                  {session.squadName} · Scene {currentIndex + 1}/{slides.length}
                </div>
                <div className="text-xs font-extrabold text-white truncate">
                  {currentSlide.badge ?? 'JOURNEY MONTAGE'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setMusicOn((m) => !m)}
                aria-label={musicOn ? 'Mute soundtrack' : 'Unmute soundtrack'}
                className="touch-target w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition"
              >
                {musicOn ? (
                  <Volume2 className="w-4 h-4 text-[#2DD4BF]" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-300" />
                )}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close movie player"
                className="touch-target w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Cinema Stage */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden">
        {/* Background Media Layer */}
        <div
          key={currentSlide.id}
          className="absolute inset-0 flex items-center justify-center overflow-hidden"
        >
          {currentSlide.kind === 'user-video' && resolvedMediaUrl ? (
            <video
              ref={videoRef}
              src={resolvedMediaUrl}
              playsInline
              autoPlay
              muted={!musicOn}
              onEnded={handleNext}
              className="w-full h-full object-cover"
            />
          ) : resolvedMediaUrl ? (
            <img
              src={resolvedMediaUrl}
              alt={currentSlide.title}
              className={`w-full h-full ${
                currentSlide.kind === 'suspect-cleared' ||
                currentSlide.kind === 'culprit-reveal'
                  ? 'object-contain bg-[#0B1117] p-8 sm:p-14'
                  : 'object-cover'
              } ${getKenBurnsClass(currentSlide.kenBurnsVariant)}`}
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#0F161D] via-[#16202A] to-black" />
          )}

          {/* Cinematic Vignette & Letterbox Gradient */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-black/60 pointer-events-none" />
        </div>

        {/* Dramatic CLEARED / UNMASKED Stamp Overlay */}
        {currentSlide.kind === 'suspect-cleared' && (
          <div
            key={`stamp-${currentSlide.id}`}
            className="relative z-10 pointer-events-none animate-stamp-slam px-6 py-2 rounded-xl border-4 border-rose-400 bg-rose-950/75 text-rose-200 font-mono text-2xl sm:text-4xl font-extrabold uppercase tracking-widest shadow-2xl"
          >
            CLEARED
          </div>
        )}

        {currentSlide.kind === 'culprit-reveal' && (
          <div
            key={`reveal-${currentSlide.id}`}
            className="relative z-10 pointer-events-none animate-stamp-slam px-6 py-2 rounded-xl border-4 border-emerald-400 bg-emerald-950/80 text-emerald-200 font-mono text-xl sm:text-3xl font-extrabold uppercase tracking-widest shadow-2xl"
          >
            CULPRIT UNMASKED
          </div>
        )}

        {/* Credits Stats Card Centerpiece */}
        {currentSlide.kind === 'credits' && currentSlide.stats && (
          <div
            key={`credits-${currentSlide.id}`}
            className="relative z-10 w-full max-w-md mx-4 rounded-3xl bg-[#0F161D]/85 backdrop-blur-md border-2 p-6 text-center shadow-2xl animate-fade-slide-up"
            style={{ borderColor: currentSlide.accentHex }}
          >
            <div
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-mono text-[11px] font-extrabold uppercase tracking-widest mb-3"
              style={{
                backgroundColor: `${currentSlide.accentHex}22`,
                color: currentSlide.accentHex,
              }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{currentSlide.badge}</span>
            </div>
            <h2 className="text-3xl font-extrabold text-white tracking-tight">
              {currentSlide.title}
            </h2>
            {currentSlide.subtitle && (
              <p className="mt-1 text-sm text-slate-300 font-semibold">
                {currentSlide.subtitle}
              </p>
            )}

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              {currentSlide.stats.map((st) => (
                <div
                  key={st.label}
                  className="rounded-xl bg-[#16202A]/90 border border-[#2D4255] p-3"
                >
                  <div className="font-mono text-[10px] text-slate-400">{st.label}</div>
                  <div
                    className="font-mono text-lg font-extrabold mt-0.5"
                    style={{ color: currentSlide.accentHex }}
                  >
                    {st.value}
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleReplay}
              className="mt-5 w-full touch-target h-12 rounded-xl font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 text-[#0F161D] transition hover:opacity-90"
              style={{ backgroundColor: currentSlide.accentHex }}
            >
              <RotateCcw className="w-4 h-4" />
              <span>Replay Journey Movie</span>
            </button>
          </div>
        )}

        {/* Bottom Caption Overlay (for all non-credits slides) */}
        {currentSlide.kind !== 'credits' && (
          <div
            key={`caption-${currentSlide.id}`}
            className="absolute bottom-4 left-0 right-0 z-10 px-4 sm:px-8 animate-fade-slide-up"
          >
            <div className="max-w-2xl mx-auto">
              {currentSlide.badge && (
                <span
                  className="inline-block px-2.5 py-0.5 rounded-full font-mono text-[10px] font-extrabold uppercase tracking-widest mb-2"
                  style={{
                    backgroundColor: `${currentSlide.accentHex}28`,
                    color: currentSlide.accentHex,
                    border: `1px solid ${currentSlide.accentHex}88`,
                  }}
                >
                  {currentSlide.badge}
                </span>
              )}
              <h2 className="text-2xl sm:text-4xl font-extrabold text-white drop-shadow-lg leading-tight">
                {currentSlide.title}
              </h2>
              {currentSlide.subtitle && (
                <div className="mt-1 text-sm sm:text-base font-bold text-slate-200">
                  {currentSlide.subtitle}
                </div>
              )}
              {currentSlide.caption && (
                <p className="mt-1.5 text-xs sm:text-sm text-slate-200/95 leading-relaxed max-w-xl drop-shadow">
                  {currentSlide.caption}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Playback Transport Bar */}
      <div className="relative z-20 px-4 py-3 bg-black/90 border-t border-white/10">
        <div className="max-w-md mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handlePrev}
            disabled={currentIndex === 0}
            aria-label="Previous scene"
            className="touch-target px-4 h-12 rounded-xl bg-white/10 disabled:opacity-35 hover:bg-white/20 flex items-center justify-center gap-1 text-xs font-bold transition"
          >
            <ChevronLeft className="w-5 h-5" />
            <span>Prev</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (isFinished) {
                handleReplay();
              } else {
                setIsPlaying((p) => !p);
              }
            }}
            aria-label={isFinished ? 'Replay' : isPlaying ? 'Pause' : 'Play'}
            className="touch-target flex-1 h-12 rounded-xl font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 text-[#0F161D] transition"
            style={{ backgroundColor: currentSlide.accentHex }}
          >
            {isFinished ? (
              <>
                <RotateCcw className="w-4 h-4" />
                <span>Replay</span>
              </>
            ) : isPlaying ? (
              <>
                <Pause className="w-4 h-4" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                <span>Play</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleNext}
            disabled={currentIndex >= slides.length - 1}
            aria-label="Next scene"
            className="touch-target px-4 h-12 rounded-xl bg-white/10 disabled:opacity-35 hover:bg-white/20 flex items-center justify-center gap-1 text-xs font-bold transition"
          >
            <span>Next</span>
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
