import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Clapperboard,
  Film,
  ImagePlus,
  Play,
  Sparkles,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { getTrailForMode } from '../data/trails';
import { getDirectorMediaBlob } from '../services/directorMediaDb';
import { useGameStore } from '../store/useGameStore';
import type { DirectorCue, DirectorMediaType } from '../types/mystery';
import { buildDirectorShotList } from '../utils/directorEngine';

interface DirectorStudioModalProps {
  onClose: () => void;
  onPlayMontage: () => void;
  focusCueId?: string | null;
}

export const DirectorStudioModal: React.FC<DirectorStudioModalProps> = ({
  onClose,
  onPlayMontage,
  focusCueId,
}) => {
  const session = useGameStore((s) => s.session);
  const directorModeEnabled = useGameStore((s) => s.directorModeEnabled);
  const directorClips = useGameStore((s) => s.directorClips);
  const setDirectorModeEnabled = useGameStore((s) => s.setDirectorModeEnabled);
  const addDirectorClip = useGameStore((s) => s.addDirectorClip);
  const removeDirectorClip = useGameStore((s) => s.removeDirectorClip);
  const getActiveWaypoints = useGameStore((s) => s.getActiveWaypoints);
  const getActiveWaypoint = useGameStore((s) => s.getActiveWaypoint);

  const [activeTargetCue, setActiveTargetCue] = useState<DirectorCue | null>(null);
  const [capturingStatus, setCapturingStatus] = useState<string | null>(null);
  const [thumbUrls, setThumbUrls] = useState<Record<string, string>>({});

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const waypoints = getActiveWaypoints();
  const activeWp = getActiveWaypoint();

  const shotList = useMemo(() => {
    if (!session) return [];
    const trail = getTrailForMode(session.narrativeMode);
    return buildDirectorShotList(trail, waypoints);
  }, [session, waypoints]);

  const sessionClips = useMemo(
    () =>
      session
        ? directorClips.filter((c) => c.sessionId === session.sessionId)
        : [],
    [directorClips, session]
  );

  // Load thumbnail ObjectURLs for captured clips
  useEffect(() => {
    let cancelled = false;
    const urls: string[] = [];

    const loadThumbs = async () => {
      const map: Record<string, string> = {};
      for (const clip of sessionClips) {
        const blob = await getDirectorMediaBlob(clip.id);
        if (blob && !cancelled) {
          const u = URL.createObjectURL(blob);
          urls.push(u);
          map[clip.id] = u;
        }
      }
      if (!cancelled) setThumbUrls(map);
    };

    void loadThumbs();
    return () => {
      cancelled = true;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [sessionClips]);

  if (!session) return null;

  const triggerCapture = (
    cue: DirectorCue | null,
    mode: 'photo' | 'video' | 'gallery'
  ) => {
    setActiveTargetCue(cue);
    if (mode === 'photo') {
      photoInputRef.current?.click();
    } else if (mode === 'video') {
      videoInputRef.current?.click();
    } else {
      galleryInputRef.current?.click();
    }
  };

  const handleFileSelected = async (
    e: React.ChangeEvent<HTMLInputElement>,
    forcedType?: DirectorMediaType
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const mediaType: DirectorMediaType =
      forcedType ?? (file.type.startsWith('video/') ? 'video' : 'photo');

    const locationName =
      activeTargetCue?.locationName ??
      activeWp?.name.split('(')[0].trim() ??
      'Manchester Trail';
    const caption =
      activeTargetCue?.headline ??
      `Captured at ${locationName}`;

    setCapturingStatus(`Saving ${mediaType} to your journey reel…`);
    await addDirectorClip({
      blob: file,
      mediaType,
      locationName,
      caption,
      cueId: activeTargetCue?.id,
      waypointId: activeTargetCue?.waypointId ?? activeWp?.id,
    });
    setCapturingStatus(null);
    setActiveTargetCue(null);
  };

  const completedCueIds = new Set(
    sessionClips.map((c) => c.cueId).filter(Boolean) as string[]
  );

  return (
    <div
      className="fixed inset-0 z-[1050] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center safe-inset-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Director Studio and Journey Montage"
    >
      {/* Hidden Native Mobile Camera & Gallery Inputs */}
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => void handleFileSelected(e, 'photo')}
      />
      <input
        ref={videoInputRef}
        type="file"
        accept="video/*"
        capture="environment"
        className="hidden"
        onChange={(e) => void handleFileSelected(e, 'video')}
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*,video/*"
        className="hidden"
        onChange={(e) => void handleFileSelected(e)}
      />

      <div className="w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-3xl bg-[#121922] border border-[#263547] p-4 sm:p-5 shadow-2xl shadow-black/70 flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-2 border-b border-[#263547] pb-3">
          <div>
            <div className="font-mono text-xs font-bold text-[#2DD4BF] uppercase tracking-wider flex items-center gap-1.5">
              <Clapperboard className="w-4 h-4" />
              <span>Director Mode · Journey Movie</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white mt-0.5">
              Your Cinematic Shot List
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Snap photos &amp; short videos along the walk — we’ll weave them with your story
              artwork into a movie at the end.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Director Studio"
            className="touch-target w-11 h-11 rounded-xl bg-[#0F161D] border border-[#2D4255] text-slate-200 flex items-center justify-center hover:border-[#2DD4BF] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Play Montage CTA + Director Mode Toggle */}
        <div className="rounded-2xl bg-[#0F161D] border-2 border-[#2DD4BF]/50 p-3.5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-sm font-extrabold text-white">
                {sessionClips.length === 0
                  ? 'Ready to film your adventure'
                  : `${sessionClips.length} clip${sessionClips.length === 1 ? '' : 's'} in your journey reel`}
              </div>
              <div className="text-xs text-slate-400">
                {completedCueIds.size}/{shotList.length} director shots completed
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDirectorModeEnabled(!directorModeEnabled)}
              className={`px-3 py-1.5 rounded-xl border font-mono text-[11px] font-extrabold transition ${
                directorModeEnabled
                  ? 'bg-[#2DD4BF]/15 border-[#2DD4BF] text-[#2DD4BF]'
                  : 'bg-[#16202A] border-[#2D4255] text-slate-400'
              }`}
            >
              Cues: {directorModeEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onPlayMontage();
              }}
              className="touch-target h-12 px-4 rounded-xl bg-[#2DD4BF] hover:bg-[#5EEAD4] text-[#0F161D] font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-[#2DD4BF]/20 transition"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Play Journey Movie</span>
            </button>

            <button
              type="button"
              onClick={() => triggerCapture(null, 'gallery')}
              className="touch-target h-12 px-4 rounded-xl bg-[#16202A] border-2 border-[#2D4255] hover:border-[#2DD4BF] text-white font-bold text-xs flex items-center justify-center gap-2 transition"
            >
              <ImagePlus className="w-4 h-4 text-[#2DD4BF]" />
              <span>Add Bonus Photo / Video</span>
            </button>
          </div>

          {capturingStatus && (
            <div className="text-xs font-mono text-[#2DD4BF] animate-pulse">
              {capturingStatus}
            </div>
          )}
        </div>

        {/* Captured Clips Strip */}
        {sessionClips.length > 0 && (
          <div>
            <div className="font-mono text-[11px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1.5">
              <Film className="w-3.5 h-3.5 text-[#2DD4BF]" />
              <span>Captured Clips ({sessionClips.length})</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {sessionClips.map((clip) => {
                const url = thumbUrls[clip.id];
                return (
                  <div
                    key={clip.id}
                    className="relative rounded-xl overflow-hidden bg-[#0F161D] border border-[#2D4255] aspect-video group"
                  >
                    {url ? (
                      clip.mediaType === 'video' ? (
                        <video
                          src={url}
                          muted
                          playsInline
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <img
                          src={url}
                          alt={clip.caption}
                          className="w-full h-full object-cover"
                        />
                      )
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-500 text-[10px] font-mono">
                        {clip.mediaType.toUpperCase()}
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-1.5">
                      <div className="text-[10px] font-bold text-white truncate">
                        {clip.locationName}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void removeDirectorClip(clip.id)}
                      aria-label={`Remove clip ${clip.locationName}`}
                      className="absolute top-1.5 right-1.5 w-7 h-7 rounded-lg bg-black/75 text-rose-300 hover:bg-rose-500 hover:text-white flex items-center justify-center transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Guided Director Shot List */}
        <div>
          <div className="font-mono text-[11px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Guided Shot List</span>
          </div>
          <div className="flex flex-col gap-2.5">
            {shotList.map((cue) => {
              const done = completedCueIds.has(cue.id);
              const isFocused = focusCueId === cue.id;
              return (
                <div
                  key={cue.id}
                  className={`rounded-2xl p-3.5 border-2 transition ${
                    isFocused
                      ? 'bg-[#0F161D] border-[#2DD4BF] shadow-md shadow-[#2DD4BF]/15'
                      : done
                      ? 'bg-emerald-950/30 border-emerald-500/40'
                      : 'bg-[#0F161D]/75 border-[#2D4255]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-[#16202A] border border-[#2D4255] text-[#2DD4BF]">
                          {cue.recommendedMedia === 'video' ? 'VIDEO SHOT' : 'PHOTO SHOT'}
                        </span>
                        <span className="text-xs font-extrabold text-white">
                          {cue.headline}
                        </span>
                      </div>
                      <div className="text-[11px] font-semibold text-slate-400 mt-0.5">
                        {cue.locationName}
                      </div>
                    </div>
                    {done && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-emerald-300 shrink-0">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Filmed</span>
                      </span>
                    )}
                  </div>

                  <p className="mt-2 text-xs text-slate-200 leading-relaxed">
                    “{cue.instruction}”
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Tip: {cue.framingTip}
                  </p>

                  <div className="mt-3 grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => triggerCapture(cue, 'photo')}
                      className="min-h-[40px] px-2 rounded-xl bg-[#16202A] border border-[#2D4255] hover:border-[#2DD4BF] text-white font-bold text-[11px] flex items-center justify-center gap-1.5 transition"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#2DD4BF]" />
                      <span>Photo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerCapture(cue, 'video')}
                      className="min-h-[40px] px-2 rounded-xl bg-[#16202A] border border-[#2D4255] hover:border-[#2DD4BF] text-white font-bold text-[11px] flex items-center justify-center gap-1.5 transition"
                    >
                      <Video className="w-3.5 h-3.5 text-[#2DD4BF]" />
                      <span>Video</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerCapture(cue, 'gallery')}
                      className="min-h-[40px] px-2 rounded-xl bg-[#16202A] border border-[#2D4255] hover:border-[#2DD4BF] text-slate-200 font-bold text-[11px] flex items-center justify-center gap-1.5 transition"
                    >
                      <ImagePlus className="w-3.5 h-3.5 text-slate-300" />
                      <span>Upload</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
