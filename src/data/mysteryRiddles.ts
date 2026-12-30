import type { NarrativeMode, Suspect, SuspectMetadata } from '../types/mystery';

export interface ClueRiddle {
  id: string;
  prompt: string;
  displayAnswer: string;
  acceptedAnswers: string[];
  hint: string;
}

export const MYSTERY_RIDDLE_BANK: ClueRiddle[] = [
  {
    id: 'rid-01',
    prompt: 'What has a tongue, cannot speak, yet walks beside you everywhere?',
    displayAnswer: 'Shoe',
    acceptedAnswers: ['shoe', 'boot', 'sneaker', 'trainer'],
    hint: 'You are wearing a pair of these on the trail right now.',
  },
  {
    id: 'rid-02',
    prompt: 'What has hands and a face, yet cannot clap or smile?',
    displayAnswer: 'Clock',
    acceptedAnswers: ['clock', 'watch', 'timepiece'],
    hint: 'Check a tower or your wrist to tell the time.',
  },
  {
    id: 'rid-03',
    prompt: 'I have cities, rivers, and roads, yet no houses, water, or cars. What am I?',
    displayAnswer: 'Map',
    acceptedAnswers: ['map', 'atlas', 'chart'],
    hint: 'Your Navigator stares at one on the Radar tab.',
  },
  {
    id: 'rid-04',
    prompt: 'The more you take away from me, the bigger I become. What am I?',
    displayAnswer: 'Hole',
    acceptedAnswers: ['hole', 'pit', 'trench'],
    hint: 'Dig into the ground to make one.',
  },
  {
    id: 'rid-05',
    prompt: 'What has keys that open no locks, space but no room, and lets you enter without going inside?',
    displayAnswer: 'Keyboard',
    acceptedAnswers: ['keyboard', 'piano', 'typewriter'],
    hint: 'You type on one every day.',
  },
  {
    id: 'rid-06',
    prompt: 'I follow you all day long, yet vanish completely in the dark. What am I?',
    displayAnswer: 'Shadow',
    acceptedAnswers: ['shadow', 'silhouette'],
    hint: 'Look behind you when the sun or a streetlamp shines.',
  },
  {
    id: 'rid-07',
    prompt: 'What gets wetter the more it dries?',
    displayAnswer: 'Towel',
    acceptedAnswers: ['towel', 'cloth', 'rag'],
    hint: 'You reach for it right after stepping out of the shower.',
  },
  {
    id: 'rid-08',
    prompt: 'I speak without a mouth and hear without ears. I come alive with the wind. What am I?',
    displayAnswer: 'Echo',
    acceptedAnswers: ['echo', 'reverberation'],
    hint: 'Shout under a stone railway arch and listen.',
  },
  {
    id: 'rid-09',
    prompt: 'What has many teeth, yet cannot bite?',
    displayAnswer: 'Comb',
    acceptedAnswers: ['comb', 'saw', 'zipper', 'gear'],
    hint: 'Used to tidy hair—or cut wood.',
  },
  {
    id: 'rid-10',
    prompt: 'What belongs to you, yet other people use it far more than you do?',
    displayAnswer: 'Name',
    acceptedAnswers: ['name', 'your name', 'my name'],
    hint: 'People say it to get your attention.',
  },
  {
    id: 'rid-11',
    prompt: 'I am tall when I am young, and short when I am old. What am I?',
    displayAnswer: 'Candle',
    acceptedAnswers: ['candle', 'wax candle', 'pencil'],
    hint: 'Light its wick in a dark Victorian alley.',
  },
  {
    id: 'rid-12',
    prompt: 'What has a neck without a head, and wears a cap without a hat?',
    displayAnswer: 'Bottle',
    acceptedAnswers: ['bottle', 'flask'],
    hint: 'You might pour a drink out of it.',
  },
  {
    id: 'rid-13',
    prompt: 'What can travel all around the world while staying in a single corner?',
    displayAnswer: 'Stamp',
    acceptedAnswers: ['stamp', 'postage stamp'],
    hint: 'Stick it on the top-right of an envelope.',
  },
  {
    id: 'rid-14',
    prompt: 'What has an eye, yet cannot see a thing?',
    displayAnswer: 'Needle',
    acceptedAnswers: ['needle', 'storm', 'hurricane', 'potato'],
    hint: 'A tailor threads cotton through it.',
  },
  {
    id: 'rid-15',
    prompt: 'What runs all day and night along Manchester, has a bed, yet never sleeps?',
    displayAnswer: 'River',
    acceptedAnswers: ['river', 'canal', 'stream', 'water'],
    hint: 'The Irwell is a famous one.',
  },
  {
    id: 'rid-16',
    prompt: 'What breaks the moment you speak its name?',
    displayAnswer: 'Silence',
    acceptedAnswers: ['silence', 'quiet'],
    hint: 'Shhh… don’t say a word.',
  },
];

const MODE_RIDDLE_OFFSET: Record<NarrativeMode, number> = {
  'Murder Mystery': 0,
  'Paranormal & Ghost Hunt': 3,
  'Espionage & Cold War Thriller': 6,
  'Treasure Hunt & Cryptic Heist': 9,
  'Sci-Fi Survival & Outbreak': 12,
  'Culinary & Pub Crawl Quest': 2,
  'The Relic Hunt': 4,
  'The Chrono-Anomaly': 7,
  'The Reverse Heist': 10,
  'AR Cryptozoology': 13,
  Risk: 1,
  'Asset Extraction': 5,
};

export function getRiddleForClue(
  clueIndex: number,
  mode: NarrativeMode
): ClueRiddle {
  const offset = MODE_RIDDLE_OFFSET[mode] ?? 0;
  return MYSTERY_RIDDLE_BANK[(clueIndex + offset) % MYSTERY_RIDDLE_BANK.length];
}

/**
 * Forgiving answer normalizer for outdoor mobile typing:
 * strips punctuation, leading articles ("a", "an", "the", "my", "your"),
 * extra spaces, and trailing plural "s".
 */
export function normalizeRiddleAnswer(input: string): string {
  let clean = input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  clean = clean.replace(/^(a|an|the|my|your)\s+/, '').trim();
  if (clean.length > 3 && clean.endsWith('s') && !clean.endsWith('ss')) {
    clean = clean.slice(0, -1);
  }
  return clean;
}

export function isRiddleAnswerCorrect(
  riddle: ClueRiddle,
  userInput: string
): boolean {
  const normalized = normalizeRiddleAnswer(userInput);
  if (!normalized) return false;
  return riddle.acceptedAnswers.some((accepted) => {
    const normAcc = normalizeRiddleAnswer(accepted);
    return normalized === normAcc || normalized.includes(normAcc);
  });
}

/**
 * Builds a fair, indirect Master Sleuth deduction clue from the suspect's dossier
 * without revealing their alias or real name directly.
 */
export function buildMasterSleuthIndirectClue(
  suspect: Suspect | undefined,
  meta: SuspectMetadata | undefined
): string {
  if (!suspect) {
    return 'Field evidence confirms one suspect’s alibi — cross-check the Suspect Board dossiers to deduce who to clear.';
  }
  const traitSnippet =
    meta && meta.knownTraits.length > 0
      ? `known for "${meta.knownTraits[0]}"`
      : `holding the role of "${suspect.title}"`;
  const clearanceSnippet = meta?.clearanceLevel
    ? ` (${meta.clearanceLevel})`
    : '';
  return `Master Sleuth Deduction: A verified alibi clears the suspect ${traitSnippet}${clearanceSnippet}. Check the Suspect Board dossiers and eliminate the matching individual yourself.`;
}
