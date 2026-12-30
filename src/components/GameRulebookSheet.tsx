import React, { useState } from 'react';
import { BookOpen, ChevronDown } from 'lucide-react';
import type { ModeCategory } from '../types/mystery';
import { playDetentTick } from '../utils/tactileFeedback';

interface RulebookExampleTurn {
  roundTitle: string;
  lines: { speaker: string; text: string }[];
}

interface GameRulebookData {
  title: string;
  subtitle: string;
  intro: string;
  objective: string;
  components: string[];
  setup: string[];
  setupNote: string;
  startingTheGame: string;
  secondTurnAndBeyond: string;
  winningAndLosing: string;
  additionalRulesTitle: string;
  additionalRulesText: string;
  alternateRules: string[];
  exampleOfPlay: RulebookExampleTurn[];
}

const RULEBOOKS: Record<ModeCategory, GameRulebookData> = {
  mystery: {
    title: 'Mystery Trails',
    subtitle: 'Official Field Rules for Outdoor Deduction Games (1–6 Players)',
    intro:
      'Step into a live whodunnit played on real city streets. Working together as a detective squad, you will follow real landmarks, unlock hidden evidence, cross suspects off your board, and name the true culprit before the trail goes cold.',
    objective:
      'Uncover every physical clue along your city route, eliminate 9 innocent suspects using the evidence you collect, and make the correct final accusation to solve the case.',
    components: [
      '1 Smartphone per player (or 1 shared phone for the whole group)',
      'Your 4-character Squad Session Code to link teammates in real time',
      'The Live City Radar (guides you to each landmark checkpoint)',
      'The Clue Decoder (camera compass or easy 2D rotary dial)',
      'The Evidence Locker & 10-Suspect Elimination Board',
    ],
    setup: [
      'Log in to Field HQ, pick one of the 6 Mystery Trail stories, and choose your walking time (30–120 mins) and distance.',
      'Give your team a Squad Name and assign roles—Navigator (map leader), Archivist (suspect detective), and Signal Specialist (codebreaker)—or play all roles yourself.',
      'Share your 4-character Session Code with teammates so everyone joins the same live board before taking your first step.',
    ],
    setupNote:
      'Starting indoors or far from the city centre? Tap “Anchor Trail to My Location” on the map to build the entire route right around your current street.',
    startingTheGame:
      'Your mission opens with a short Story Briefing and your 10 Suspect Dossiers. Once you press Start, the Radar pinpoints Checkpoint 1. Walk together until you enter the glowing checkpoint circle—your phone will chime and vibrate when you arrive.',
    secondTurnAndBeyond:
      'At each landmark, inspect the real-world plaque, sign, or monument described on screen to spot the 4-digit code. Enter it using the AR camera compass or the 2D rotary dial to unlock a new piece of Evidence. Open the Suspect Board to cross off everyone ruled out by that clue, then follow the Radar to the next stop.',
    winningAndLosing:
      'You win the game when you unlock your clues, narrow the suspect list down, and submit the correct Final Accusation naming the true culprit. If you accuse the wrong suspect, the real culprit slips away—though you can review the full case solution and replay another story anytime.',
    additionalRulesTitle: 'Tall-Building GPS Drift Rule',
    additionalRulesText:
      'If narrow alleys or tall buildings cause your GPS signal to wobble, the Drift Guard automatically widens the checkpoint circle and unlocks a Manual Visual Check-In button so your squad never gets stuck.',
    alternateRules: [
      'Director Mode (Journey Movie): Turn on Director Mode during setup to receive fun photo and short-video cues at landmarks—stitched into a mini-movie recap at the end.',
      'Pub-Stop Pace: Pause the walk at any café or pub to debate alibis over a drink; your progress stays saved even if you lose signal.',
      'Timed Detective Challenge: Race the mission stopwatch and aim for zero wrong guesses to earn a Master Sleuth rating.',
    ],
    exampleOfPlay: [
      {
        roundTitle: 'Round 1 — Arriving at the First Landmark',
        lines: [
          {
            speaker: 'Maya (Navigator)',
            text: 'Guides the group down the canal towpath until the Radar chimes “Checkpoint Reached” beside the old iron archway.',
          },
          {
            speaker: 'Liam (Signal Specialist)',
            text: 'Reads the plaque prompt, spots the year “1918” cast beneath the lantern, and dials 1-9-1-8 on the rotary decoder to unlock the Gatehouse Ledger.',
          },
          {
            speaker: 'Priya (Archivist)',
            text: 'Sees the new clue pop up live on her phone, checks alibis, and crosses off three suspects who signed out before dusk.',
          },
        ],
      },
      {
        roundTitle: 'Round 2 — Closing the Net',
        lines: [
          {
            speaker: 'Maya',
            text: 'Leads the squad 150 metres to the next glowing beacon while Liam plays an intercepted Morse audio clue.',
          },
          {
            speaker: 'Priya',
            text: 'Crosses off the final alibis until only one suspect remains—and locks in the winning accusation for the squad.',
          },
        ],
      },
    ],
  },

  adventure: {
    title: 'Mixed-Reality Adventures',
    subtitle: 'Official Field Rules for Special Outdoor Quests (1–6 Players)',
    intro:
      'Go beyond classic whodunnits with four inventive street-level adventures. Depending on the title you choose, your squad will assemble lost relics, compare historic time rifts, slip past virtual stealth patrols, or track hidden AR creatures across the city.',
    objective:
      'Complete every special field objective along your route—assembling all relic pieces, stabilising time anomalies, outsmarting security grids, or logging rare creatures in your field journal.',
    components: [
      '1 Smartphone per player with browser camera & location enabled',
      'Your Squad Session Code for shared progress across phones',
      'The Live City Radar showing mission zones and special beacons',
      'Special Mode Toolkit (Relic Assembly Grid, Time-Shift Viewer, Stealth Scanner, or Cryptid Journal)',
      'The Dual AR / 2D Decoder for on-site landmark verification',
    ],
    setup: [
      'Log in to Field HQ and choose one of the 4 Mixed-Reality Adventures: The Relic Hunt, The Chrono-Anomaly, The Reverse Heist, or AR Cryptozoology.',
      'Select your preferred duration (30–120 mins), walking radius, and optional Director Mode for a Journey Movie recap.',
      'Invite teammates using your 4-character Session Code, then step outside and confirm your starting zone on the Radar.',
    ],
    setupNote:
      'Every adventure works smoothly in bright daylight—if you prefer not to hold up your camera for AR scanning, you can tap the 2D Mode toggle at any moment.',
    startingTheGame:
      'After the opening story briefing, follow the Radar to your first active beacon. When you arrive inside the checkpoint zone, your adventure’s unique mechanic activates—revealing your first relic shard, historical time-shift clue, stealth window, or hidden creature signature.',
    secondTurnAndBeyond:
      'Each completed stop unlocks the next stage of your adventure and updates your Special Mode Toolkit live for every player. Watch your surroundings, solve the on-site puzzle or scan, and chart your route to the next city landmark until the final objective unlocks.',
    winningAndLosing:
      'You win by completing all route objectives and sealing the final challenge (such as assembling the full relic, closing the chrono-rift, clearing the vault escape, or completing your cryptid field log). Take your time or race the mission clock to beat your best run.',
    additionalRulesTitle: 'Switching Between AR & 2D Mode',
    additionalRulesText:
      'All Mixed-Reality Adventures include an instant 2D fallback. If your battery is low or sunlight is bright, switch to the high-contrast 2D dial without losing a single second of progress.',
    alternateRules: [
      'Director Mode (Journey Movie): Enable Director Mode to capture candid reaction shots at every relic or creature discovery and auto-generate a shareable film.',
      'Explorer Walk: Increase your walking radius up to 2 km for a longer sightseeing adventure across multiple city districts.',
      'Family Co-Op: Hand the phone to a different player at each stop so everyone gets a turn scanning and cracking codes.',
    ],
    exampleOfPlay: [
      {
        roundTitle: 'Round 1 — Tracking a Hidden Signal',
        lines: [
          {
            speaker: 'Sam (Navigator)',
            text: 'Follows the pulsing radar ring toward Castlefield Canal until the checkpoint locks on.',
          },
          {
            speaker: 'Chloe (Signal Specialist)',
            text: 'Opens the AR Cryptozoology scanner, sweeps the bridge arch, and logs a rare “Irwell Clockwork Eel” into the squad’s shared Field Journal.',
          },
        ],
      },
      {
        roundTitle: 'Round 2 — Advancing the Quest',
        lines: [
          {
            speaker: 'Sam',
            text: 'Spots the next glowing habitat marker 200 metres north and leads the team toward St Peter’s Square.',
          },
          {
            speaker: 'Chloe',
            text: 'Captures a quick Director Mode video clip of the celebration before moving on to the final mythic sighting.',
          },
        ],
      },
    ],
  },

  'multi-team': {
    title: 'Multi-Team Competitive',
    subtitle: 'Official Field Rules for Head-to-Head City Showdowns (2+ Teams)',
    intro:
      'Split into rival squads and turn the city streets into a live competitive arena. Whether you are claiming neighbourhood zones in City Risk or racing to intercept a high-value beacon in Asset Extraction, speed, strategy, and teamwork decide the winner.',
    objective:
      'Outscore or out-manoeuvre rival teams before the match timer expires—either by holding the most city territories (City Risk) or securing and extracting the target asset to your home zone (Asset Extraction).',
    components: [
      '2 or more rival squads (1–4 players per team)',
      '1 Smartphone per player linked to your team’s Session Code',
      'The Shared Tactical City Map displaying live zone borders & beacons',
      'Checkpoint Decoders used to claim territories or secure assets',
      'Match Stopwatch & Live Scoreboard',
    ],
    setup: [
      'Divide your group into 2 or more balanced teams and pick a Team Captain for each side.',
      'Agree on your match boundary (walking radius) and total match length (typically 45–90 minutes), plus a central finish point where everyone meets afterwards.',
      'Log in to Field HQ, select City Risk or Asset Extraction, and have each team confirm their starting colour and session code before the countdown begins.',
    ],
    setupNote:
      'Safety First: All movement must be on foot following normal pedestrian crossings and street rules. Winning comes from smart routing and fast codebreaking—never sprinting across traffic.',
    startingTheGame:
      'At the start signal, all teams fan out from the starting plaza toward their chosen first landmarks. Arriving inside a landmark’s checkpoint circle lets your team crack the on-site code to claim that zone or pick up the live asset.',
    secondTurnAndBeyond:
      'Once a zone is claimed, your team decides whether to push deeper into unclaimed streets or defend key checkpoints against rival squads. In Asset Extraction, the carrying team must navigate back to their extraction point while rival teams predict their route and intercept.',
    winningAndLosing:
      'In City Risk, the team controlling the highest total territory score when the match timer hits 00:00 wins. In Asset Extraction, the first team to complete the extraction (or hold the asset at full time) claims victory.',
    additionalRulesTitle: 'Fair-Play & Cooldown Rule',
    additionalRulesText:
      'After a landmark is captured or an asset changes hands, a brief protection cooldown prevents instant back-and-forth spam so both teams must reposition tactically.',
    alternateRules: [
      'Pub Finish Finale: Set your final extraction point or post-game debrief right outside a local café or pub so both teams celebrate together.',
      'Director Mode Highlights: Have each team turn on Director Mode to compare both squads’ Journey Movies side-by-side after the match.',
      'Handicap Start: Give newer players a 3-minute head start before the chasing squad deploys.',
    ],
    exampleOfPlay: [
      {
        roundTitle: 'Round 1 — Opening Territory Grab',
        lines: [
          {
            speaker: 'Team Cyan',
            text: 'Heads east to secure two quick canal-side checkpoints, cracking both landmark codes in under four minutes.',
          },
          {
            speaker: 'Team Crimson',
            text: 'Skips the nearby stops and marches straight for the high-value central square landmark to take an early points lead.',
          },
        ],
      },
      {
        roundTitle: 'Round 2 — The Final Push',
        lines: [
          {
            speaker: 'Team Cyan',
            text: 'Splits roles—their Navigator plots a shortcut while their Signal Specialist preps the decoder before arriving.',
          },
          {
            speaker: 'Team Crimson',
            text: 'Holds the central plaza until the countdown hits 00:00, winning by a single landmark before both teams meet for drinks.',
          },
        ],
      },
    ],
  },
};

interface GameRulebookSheetProps {
  category: ModeCategory;
  defaultOpen?: boolean;
}

export const GameRulebookSheet: React.FC<GameRulebookSheetProps> = ({
  category,
  defaultOpen = true,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const book = RULEBOOKS[category];

  return (
    <section
      aria-label={`Official Game Instructions for ${book.title}`}
      className="mb-8"
    >
      {/* Toggle Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-[#111A24] border border-[#2DD4BF]/60 text-[#2DD4BF] flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" />
          </span>
          <div>
            <div className="font-mono text-[11px] font-extrabold uppercase tracking-widest text-[#2DD4BF]">
              OFFICIAL GAME INSTRUCTIONS
            </div>
            <div className="text-xs text-slate-400">
              Traditional 2-page rulebook spread — plain-English guide to playing{' '}
              {book.title}
            </div>
          </div>
        </div>

        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => {
            playDetentTick();
            setIsOpen((prev) => !prev);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#111A24] border border-[#2D4255] hover:border-[#2DD4BF] font-mono text-xs font-bold text-slate-200 hover:text-white transition"
        >
          <span>{isOpen ? 'Hide Rulebook' : 'Open Rulebook'}</span>
          <ChevronDown
            className={`w-4 h-4 text-[#2DD4BF] transition-transform duration-200 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </button>
      </div>

      {/* 2-Page Rulebook Spread — Styled to Match Dark Tactical App Theme */}
      {isOpen && (
        <div className="rounded-3xl bg-[#111A24] text-slate-100 border-2 border-[#2D4255] shadow-2xl shadow-black/60 overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[#2D4255] relative">
            {/* ============================================================
                PAGE 1 OF 2
               ============================================================ */}
            <div className="p-6 sm:p-8 flex flex-col justify-between bg-gradient-to-br from-[#131F2C] via-[#111A24] to-[#0C131B]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-7">
                {/* Page 1 · Left Column */}
                <div className="space-y-4">
                  <div className="border-b border-[#2D4255] pb-3">
                    <h2 className="text-2xl sm:text-[1.75rem] font-extrabold tracking-tight text-white leading-tight">
                      {book.title}
                    </h2>
                    <p className="mt-1 font-mono text-[11px] font-bold text-[#2DD4BF]">
                      {book.subtitle}
                    </p>
                  </div>

                  <p className="text-xs sm:text-[13px] leading-relaxed text-slate-300">
                    {book.intro}
                  </p>

                  <div>
                    <h3 className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#2DD4BF] mb-1">
                      Objective
                    </h3>
                    <p className="text-xs sm:text-[13px] leading-relaxed text-slate-300">
                      {book.objective}
                    </p>
                  </div>

                  <div>
                    <h3 className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#2DD4BF] mb-1.5">
                      Components
                    </h3>
                    <ul className="space-y-1.5 text-xs leading-snug text-slate-300 list-disc pl-4 marker:text-[#2DD4BF]">
                      {book.components.map((comp) => (
                        <li key={comp}>{comp}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#2DD4BF] mb-1.5">
                      Setup
                    </h3>
                    <div className="space-y-2 text-xs leading-relaxed text-slate-300">
                      {book.setup.map((step, i) => (
                        <p key={i}>{step}</p>
                      ))}
                      <p className="rounded-xl bg-[#090E14] border border-[#2DD4BF]/40 border-l-2 border-l-[#2DD4BF] px-3 py-2.5 text-[11.5px] text-slate-200">
                        <strong className="font-mono font-extrabold text-[#2DD4BF]">
                          NOTE:
                        </strong>{' '}
                        {book.setupNote}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Page 1 · Right Column */}
                <div className="space-y-4">
                  <div>
                    <h3 className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#2DD4BF] mb-1">
                      Starting The Game
                    </h3>
                    <p className="text-xs sm:text-[13px] leading-relaxed text-slate-300">
                      {book.startingTheGame}
                    </p>
                  </div>

                  <div>
                    <h3 className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#2DD4BF] mb-1">
                      The Second Turn And Beyond
                    </h3>
                    <p className="text-xs sm:text-[13px] leading-relaxed text-slate-300">
                      {book.secondTurnAndBeyond}
                    </p>
                  </div>

                  <div>
                    <h3 className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#2DD4BF] mb-1">
                      Winning And Losing The Game
                    </h3>
                    <p className="text-xs sm:text-[13px] leading-relaxed text-slate-300">
                      {book.winningAndLosing}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#090E14]/80 border border-[#2D4255] p-3.5">
                    <h3 className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#FBBF24] mb-1">
                      Additional Instructions
                    </h3>
                    <p className="text-xs font-bold text-white mb-1">
                      {book.additionalRulesTitle}
                    </p>
                    <p className="text-xs leading-relaxed text-slate-300">
                      {book.additionalRulesText}
                    </p>
                  </div>
                </div>
              </div>

              {/* Page 1 Footer */}
              <div className="mt-6 pt-3 border-t border-[#2D4255] flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <span>Rules for {book.title}</span>
                <span className="text-[#2DD4BF]">Page 1 of 2</span>
              </div>
            </div>

            {/* ============================================================
                PAGE 2 OF 2
               ============================================================ */}
            <div className="p-6 sm:p-8 flex flex-col justify-between bg-gradient-to-bl from-[#131F2C] via-[#111A24] to-[#0C131B]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-7">
                {/* Page 2 · Left Column */}
                <div className="space-y-4">
                  <div>
                    <h3 className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#2DD4BF] mb-1.5">
                      Alternate Rules
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-400 mb-2">
                      Once you know the basic trail, spice up your outing with these
                      optional field rules:
                    </p>
                    <ul className="space-y-2 text-xs leading-relaxed text-slate-300">
                      {book.alternateRules.map((rule) => {
                        const [lead, ...rest] = rule.split(':');
                        return (
                          <li key={rule}>
                            <strong className="font-bold text-white">
                              {lead}:
                            </strong>
                            {rest.join(':')}
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  <div>
                    <h3 className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#2DD4BF] mb-2">
                      An Example Of Play
                    </h3>
                    <div className="space-y-3">
                      {book.exampleOfPlay.map((round) => (
                        <div
                          key={round.roundTitle}
                          className="rounded-xl bg-[#090E14]/80 border border-[#2D4255] p-3 space-y-1.5"
                        >
                          <div className="font-mono text-[11px] font-extrabold text-[#FBBF24]">
                            {round.roundTitle}
                          </div>
                          {round.lines.map((line, idx) => (
                            <p
                              key={idx}
                              className="text-xs leading-relaxed text-slate-300"
                            >
                              <strong className="font-bold text-white">
                                {line.speaker}:
                              </strong>{' '}
                              {line.text}
                            </p>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Page 2 · Right Column */}
                <div className="space-y-5">
                  <div>
                    <h3 className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#2DD4BF] mb-1.5">
                      Choosing Who Goes First
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-300 mb-2">
                      Everyone plays simultaneously on their own phone, or if sharing
                      one device, pick your opening Lead Detective:
                    </p>
                    <ul className="space-y-1.5 text-xs leading-relaxed text-slate-300 list-disc pl-4 marker:text-[#2DD4BF]">
                      <li>The player who knows the city streets least goes first.</li>
                      <li>
                        The player who last solved a mystery or escape room takes the
                        first clue.
                      </li>
                      <li>
                        Rotate the Navigator role at every second landmark so everyone
                        leads the walk.
                      </li>
                    </ul>
                  </div>

                  <div className="rounded-xl bg-[#090E14]/80 border border-[#2D4255] p-3.5">
                    <h3 className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#2DD4BF] mb-2">
                      Credits
                    </h3>
                    <div className="text-xs leading-relaxed text-slate-300 space-y-1.5">
                      <div className="flex justify-between gap-2">
                        <span className="font-mono text-[11px] text-slate-400">
                          Game Engine:
                        </span>
                        <span className="font-semibold text-white text-right">
                          Digital Mystery Trail
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="font-mono text-[11px] text-slate-400">
                          Format:
                        </span>
                        <span className="font-semibold text-white text-right">
                          Outdoor MR PWA
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="font-mono text-[11px] text-slate-400">
                          City Setting:
                        </span>
                        <span className="font-semibold text-white text-right">
                          Manchester &amp; Live GPS
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="font-mono text-[11px] text-slate-400">
                          Extras:
                        </span>
                        <span className="font-semibold text-white text-right">
                          Director Mode · Trailers
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#2D4255]">
                    <h3 className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-slate-300 mb-1">
                      Field Notice
                    </h3>
                    <p className="text-[11.5px] leading-relaxed text-slate-400">
                      Digital Mystery Trail © Urban Games. All rights reserved. Please
                      stay aware of traffic, cyclists, and pedestrians while exploring
                      city streets.
                    </p>
                  </div>
                </div>
              </div>

              {/* Page 2 Footer */}
              <div className="mt-6 pt-3 border-t border-[#2D4255] flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <span>Rules for {book.title}</span>
                <span className="text-[#2DD4BF]">Page 2 of 2</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
