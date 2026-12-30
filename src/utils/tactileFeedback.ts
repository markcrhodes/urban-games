// Synthesized Web Audio & Haptic Feedback for sunlight-first tactile ergonomics

let sharedAudioCtx: AudioContext | null = null;
let soundEnabledFlag = true;

export function setTactileSoundEnabled(enabled: boolean): void {
  soundEnabledFlag = enabled;
}

function getAudioContext(): AudioContext | null {
  if (!soundEnabledFlag || typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function vibrate(pattern: number | number[]): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore unsupported environments
    }
  }
}

export function playDetentTick(): void {
  vibrate(8);
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1120, now);
  osc.frequency.exponentialRampToValueAtTime(420, now + 0.025);

  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.035);
}

export function playGeofenceLock(): void {
  vibrate([35, 50, 75]);
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  [660, 990].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = now + idx * 0.11;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.11, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.15);
  });
}

export function playCipherSuccess(): void {
  vibrate([40, 40, 120]);
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = now + i * 0.075;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.12, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.24);
  });
}

export function playCipherError(): void {
  vibrate([90, 45, 90]);
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  [210, 165].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = now + i * 0.11;
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.09, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.13);
  });
}

const MORSE_MAP: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.',
  G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..',
  M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.',
  S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..', '0': '-----', '1': '.----', '2': '..---',
  '3': '...--', '4': '....-', '5': '.....', '6': '-....', '7': '--...',
  '8': '---..', '9': '----.',
};

/**
 * Synthesizes an authentic short wireless telegraph Morse clip for Audio Evidence clues.
 */
export function playMorseSnippet(text: string): () => void {
  const ctx = getAudioContext();
  if (!ctx) return () => {};

  const unit = 0.055;
  let cursor = ctx.currentTime + 0.03;
  const activeNodes: OscillatorNode[] = [];
  const clipped = text.toUpperCase().slice(0, 18);

  for (const ch of clipped) {
    if (ch === ' ') {
      cursor += unit * 4;
      continue;
    }
    const code = MORSE_MAP[ch];
    if (!code) continue;

    for (const sym of code) {
      const dur = sym === '-' ? unit * 3 : unit;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(740, cursor);
      gain.gain.setValueAtTime(0.001, cursor);
      gain.gain.linearRampToValueAtTime(0.11, cursor + 0.008);
      gain.gain.setValueAtTime(0.11, cursor + dur - 0.008);
      gain.gain.linearRampToValueAtTime(0.001, cursor + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(cursor);
      osc.stop(cursor + dur + 0.01);
      activeNodes.push(osc);
      cursor += dur + unit;
    }
    cursor += unit * 2;
  }

  return () => {
    for (const node of activeNodes) {
      try {
        node.stop();
      } catch {
        // already stopped
      }
    }
  };
}
