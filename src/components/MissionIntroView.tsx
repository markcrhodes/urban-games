import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Clock,
  Compass,
  Footprints,
  Home,
  MapPin,
  ShieldAlert,
  SkipForward,
  Users,
} from 'lucide-react';
import { DEFAULT_NARRATIVE_MODE, getTrailForMode } from '../data/trails';
import { useGameStore } from '../store/useGameStore';

export const MissionIntroView: React.FC = () => {
  const session = useGameStore((s) => s.session);
  const introStage = useGameStore((s) => s.introStage);
  const setIntroStage = useGameStore((s) => s.setIntroStage);
  const goHome = useGameStore((s) => s.goHome);
  const getActiveWaypoints = useGameStore((s) => s.getActiveWaypoints);
  const getHydratedSuspects = useGameStore((s) => s.getHydratedSuspects);

  if (!session) return null;

  const trail = getTrailForMode(session.narrativeMode ?? DEFAULT_NARRATIVE_MODE);
  const waypoints = getActiveWaypoints();
  const journeySuspects = getHydratedSuspects();

  return (
    <div className="h-full w-full flex flex-col bg-[#0F161D]/80 text-slate-50 overflow-hidden">
      {/* Top Briefing Bar */}
      <header className="shrink-0 bg-[#16202A] border-b-2 border-[#2D4255] px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goHome}
              aria-label="Back to Game Home"
              className="touch-target px-3 rounded-xl bg-[#0F161D] border-2 border-[#2D4255] hover:border-[#2DD4BF] text-[#2DD4BF] font-mono text-xs font-extrabold flex items-center gap-1.5"
            >
              <Home className="w-4 h-4" />
              <span className="hidden sm:inline">Home</span>
            </button>
            <div className="font-mono text-xs font-extrabold text-[#2DD4BF] uppercase tracking-wider">
              {introStage === 'story'
                ? 'STEP 1 OF 2 // THE STORY'
                : 'STEP 2 OF 2 // MEET THE SUSPECTS'}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIntroStage('complete')}
            className="touch-target px-3 rounded-xl bg-[#0F161D] border border-[#2D4255] hover:border-[#2DD4BF] text-slate-300 font-mono text-xs font-bold flex items-center gap-1.5"
          >
            <SkipForward className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Skip Intro</span>
          </button>
        </div>
      </header>

      {/* Main Intro Content */}
      <main className="flex-1 overflow-y-auto px-4 py-6">
        <div className="max-w-3xl mx-auto flex flex-col gap-5">
          {introStage === 'story' ? (
            <>
              {/* Story & Mission Briefing Card */}
              <section className="rounded-3xl bg-[#16202A] border-2 border-[#2DD4BF] overflow-hidden shadow-2xl">
                {trail.coverImage && (
                  <div className="relative h-48 sm:h-60 w-full bg-[#0B1117]">
                    <img
                      src={trail.coverImage}
                      alt={trail.title}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#16202A] via-[#16202A]/40 to-transparent" />
                  </div>
                )}
                <div className="p-5 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                  <span className="px-2.5 py-1 rounded-lg bg-[#2DD4BF]/15 border border-[#2DD4BF]/50 text-[#2DD4BF] font-extrabold uppercase">
                    {trail.mode}
                  </span>
                  <span className="text-slate-400 font-bold">{trail.caseCode}</span>
                </div>

                <h1 className="mt-3 text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
                  {trail.title}
                </h1>
                <p className="mt-1 text-sm sm:text-base font-semibold text-[#2DD4BF]">
                  {trail.subtitle}
                </p>

                <div className="mt-5 rounded-2xl bg-[#0F161D] border-l-4 border-[#2DD4BF] p-4 sm:p-5">
                  <div className="flex items-center gap-2 font-mono text-xs font-extrabold uppercase tracking-wider text-[#2DD4BF] mb-2">
                    <BookOpen className="w-4 h-4" />
                    <span>Mission Story &amp; Briefing</span>
                  </div>
                  <p className="text-sm sm:text-base text-slate-100 leading-relaxed">
                    {trail.briefing}
                  </p>
                </div>

                {/* Deployment Summary Pills */}
                <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono text-xs">
                  <div className="rounded-xl bg-[#0F161D] border border-[#2D4255] p-3">
                    <div className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Users className="w-3 h-3 text-[#2DD4BF]" /> SQUAD
                    </div>
                    <div className="font-extrabold text-white mt-0.5 truncate">
                      {session.squadName}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#0F161D] border border-[#2D4255] p-3">
                    <div className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Compass className="w-3 h-3 text-[#2DD4BF]" /> ROLE
                    </div>
                    <div className="font-extrabold text-[#2DD4BF] mt-0.5 truncate">
                      {session.selectedRole}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#0F161D] border border-[#2D4255] p-3">
                    <div className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#2DD4BF]" /> DURATION
                    </div>
                    <div className="font-extrabold text-white mt-0.5">
                      {session.durationMinutes ?? 60} min
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#0F161D] border border-[#2D4255] p-3">
                    <div className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Footprints className="w-3 h-3 text-[#2DD4BF]" /> RADIUS
                    </div>
                    <div className="font-extrabold text-white mt-0.5">
                      {session.walkingRadiusMeters ?? 500}m
                    </div>
                  </div>
                </div>

                {/* First Manchester Waypoint Preview */}
                {waypoints[0] && (
                  <div className="mt-4 rounded-xl bg-[#0F161D] border border-[#2D4255] p-3.5 flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-[#2DD4BF] shrink-0 mt-0.5" />
                    <div className="text-xs text-slate-200 leading-relaxed">
                      <span className="font-mono font-bold text-[#2DD4BF] uppercase">
                        OPENING MANCHESTER RENDEZVOUS:
                      </span>{' '}
                      <strong>{waypoints[0].name}</strong> —{' '}
                      {session.manchesterZone ?? 'Manchester City Centre'}
                    </div>
                  </div>
                )}
                </div>
              </section>

              <button
                type="button"
                onClick={() => setIntroStage('suspects')}
                className="touch-target h-14 rounded-2xl bg-[#2DD4BF] text-[#0F161D] font-extrabold text-base uppercase tracking-wider flex items-center justify-center gap-2 shadow-xl shadow-[#2DD4BF]/25 hover:bg-[#5EEAD4] active:scale-[0.99] transition"
              >
                <span>Meet the {journeySuspects.length} Suspects</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </>
          ) : (
            <>
              {/* Step 2: Introduce the Suspects */}
              <section className="rounded-2xl bg-[#16202A] border-2 border-[#2D4255] p-4 sm:p-5">
                <div className="flex items-center gap-2 font-mono text-xs font-extrabold uppercase tracking-wider text-[#2DD4BF]">
                  <ShieldAlert className="w-4 h-4" />
                  <span>DOSSIER LINEUP // {journeySuspects.length} PERSONS OF INTEREST</span>
                </div>
                <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-white">
                  Introduce the Suspects
                </h1>
                <p className="mt-1 text-sm text-slate-300 leading-relaxed">
                  Review each suspect’s background, clearance, and alibi before you hit the
                  streets. Each of the {waypoints.length} clues you unlock in Manchester
                  clears 1 innocent suspect until only the culprit remains.
                </p>
              </section>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {journeySuspects.map((suspect) => {
                  const meta = trail.suspectMeta[suspect.id];
                  return (
                    <article
                      key={suspect.id}
                      className="rounded-2xl bg-[#16202A] border-2 border-[#2D4255] p-4 flex flex-col gap-2.5"
                    >
                      <div className="flex items-center gap-3">
                        {meta?.portraitImage ? (
                          <img
                            src={meta.portraitImage}
                            alt={suspect.alias}
                            className="w-16 h-16 rounded-xl object-cover border-2 border-[#2DD4BF] shrink-0 bg-[#0F161D]"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-16 h-16 rounded-xl bg-[#0F161D] border-2 border-[#2DD4BF] text-[#2DD4BF] font-mono text-base font-extrabold flex items-center justify-center shrink-0">
                            {meta?.avatarCode ?? '??'}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-mono text-[10px] font-bold text-[#2DD4BF] uppercase">
                            {meta?.clearanceLevel ?? 'PERSON OF INTEREST'}
                          </div>
                          <h2 className="text-base font-extrabold text-white leading-tight truncate">
                            {suspect.alias}
                          </h2>
                          <div className="text-xs text-slate-300 truncate">
                            {suspect.title}
                          </div>
                        </div>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                        {suspect.backstory}
                      </p>

                      {meta && (
                        <>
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
                          <div className="text-[11px] font-mono text-slate-400 bg-[#0F161D] rounded-lg px-2.5 py-1.5 border border-[#2D4255]">
                            <strong className="text-slate-200">ALIBI:</strong>{' '}
                            {meta.alibiSummary}
                          </div>
                        </>
                      )}
                    </article>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pb-4">
                <button
                  type="button"
                  onClick={() => setIntroStage('story')}
                  className="touch-target h-14 px-5 rounded-2xl bg-[#16202A] border-2 border-[#2D4255] hover:border-[#2DD4BF] text-slate-100 font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2"
                >
                  <ArrowLeft className="w-4 h-4 text-[#2DD4BF]" />
                  <span>Back to Story</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIntroStage('complete')}
                  className="flex-1 touch-target h-14 rounded-2xl bg-[#2DD4BF] text-[#0F161D] font-extrabold text-base uppercase tracking-wider flex items-center justify-center gap-2 shadow-xl shadow-[#2DD4BF]/25 hover:bg-[#5EEAD4] active:scale-[0.99] transition"
                >
                  <span>Begin Trail Navigation</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
};
