import React, { useEffect, useMemo, useState } from 'react';

interface AnimatedArCharacterProps {
  characterId: string;
  characterName: string;
  accentHex: string;
  isTalking: boolean;
  pointRight?: boolean;
}

const SKIN_TONES = ['#F3C9A8', '#E2AE86', '#C6865A', '#8D5524', '#F6D7C3'];
const HAIR_COLORS = ['#1E293B', '#4A2E1B', '#7C4A27', '#94A3B8', '#2D1B14'];
const COAT_COLORS = ['#1E293B', '#273649', '#312E4A', '#1F3A3D', '#3B2828'];

function hashString(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

/**
 * Full-body animated & lip-syncing AR character standing over the live camera feed.
 * Features natural blinking, breathing, head-nodding, arm pointing gestures,
 * real-time animated mouth shapes while talking, and a live audio waveform halo.
 */
export const AnimatedArCharacter: React.FC<AnimatedArCharacterProps> = ({
  characterId,
  characterName,
  accentHex,
  isTalking,
  pointRight = true,
}) => {
  const [mouthFrame, setMouthFrame] = useState(0);

  // Rapid lip-sync frame cycling whenever the character is actively talking
  useEffect(() => {
    if (!isTalking) {
      setMouthFrame(0);
      return;
    }
    const pattern = [1, 3, 2, 4, 2, 1, 3, 2, 0, 3, 4, 1];
    let idx = 0;
    const timer = window.setInterval(() => {
      idx = (idx + 1) % pattern.length;
      setMouthFrame(pattern[idx]);
    }, 110);
    return () => window.clearInterval(timer);
  }, [isTalking]);

  const appearance = useMemo(() => {
    const h = hashString(`${characterId}-${characterName}`);
    return {
      skin: SKIN_TONES[h % SKIN_TONES.length],
      hair: HAIR_COLORS[(h >> 3) % HAIR_COLORS.length],
      coat: COAT_COLORS[(h >> 6) % COAT_COLORS.length],
      hasHat: h % 2 === 0,
      hasGlasses: (h >> 2) % 3 === 0,
    };
  }, [characterId, characterName]);

  // Mouth vertical openness (px) & width based on lip-sync frame
  const mouthOpenRy =
    mouthFrame === 0 ? 1.2 : mouthFrame === 1 ? 3.2 : mouthFrame === 2 ? 5.2 : mouthFrame === 3 ? 6.8 : 4.2;
  const mouthOpenRx =
    mouthFrame === 0 ? 6.5 : mouthFrame === 3 ? 5.2 : 7.2;

  return (
    <div className="relative flex flex-col items-center select-none">
      {/* Live Voice Waveform Bars floating above shoulder while talking */}
      {isTalking && (
        <div
          aria-hidden="true"
          className="absolute -left-2 sm:-left-6 top-16 flex items-end gap-1 px-2 py-1.5 rounded-xl bg-black/70 border border-white/15 backdrop-blur-sm"
        >
          {[0, 120, 240, 80, 180].map((delay, i) => (
            <span
              key={i}
              className="w-1 rounded-full animate-ar-wave"
              style={{
                height: i % 2 === 0 ? '16px' : '12px',
                backgroundColor: accentHex,
                animationDelay: `${delay}ms`,
              }}
            />
          ))}
        </div>
      )}

      {/* Full-Body Articulated SVG Character Standing in AR */}
      <svg
        viewBox="0 0 220 310"
        className="w-52 h-72 sm:w-60 sm:h-80 drop-shadow-[0_14px_28px_rgba(0,0,0,0.75)] animate-ar-breathe"
        role="img"
        aria-label={`Animated talking AR character ${characterName}`}
      >
        <defs>
          <linearGradient id="arCoatGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={appearance.coat} />
            <stop offset="100%" stopColor="#0B1117" />
          </linearGradient>
          <linearGradient id="arHoloscan" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accentHex} stopOpacity="0.22" />
            <stop offset="50%" stopColor={accentHex} stopOpacity="0.04" />
            <stop offset="100%" stopColor={accentHex} stopOpacity="0.28" />
          </linearGradient>
          <filter id="arRimGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor={accentHex} floodOpacity="0.55" />
          </filter>
        </defs>

        {/* Soft Ground Contact Shadow */}
        <ellipse cx="110" cy="296" rx="56" ry="10" fill="rgba(0,0,0,0.55)" />

        {/* Legs & Boots */}
        <g filter="url(#arRimGlow)">
          <path d="M86 226 L82 288 L98 288 L104 226 Z" fill="#0F172A" stroke={accentHex} strokeOpacity="0.35" strokeWidth="1.2" />
          <path d="M116 226 L122 288 L138 288 L134 226 Z" fill="#0F172A" stroke={accentHex} strokeOpacity="0.35" strokeWidth="1.2" />
          <ellipse cx="89" cy="290" rx="12" ry="5" fill="#090D14" />
          <ellipse cx="131" cy="290" rx="12" ry="5" fill="#090D14" />
        </g>

        {/* Trench Coat / Torso */}
        <g filter="url(#arRimGlow)">
          <path
            d="M72 118 Q110 106 148 118 L162 232 Q110 242 58 232 Z"
            fill="url(#arCoatGrad)"
            stroke={accentHex}
            strokeOpacity="0.7"
            strokeWidth="2"
          />
          {/* Lapels & Scarf / Tie */}
          <path d="M92 114 L110 154 L128 114 Z" fill="#0F161D" />
          <path d="M105 118 L115 118 L113 158 L107 158 Z" fill={accentHex} opacity="0.9" />
          <path d="M84 116 L108 152 L92 156 Z" fill="#1E293B" stroke={accentHex} strokeOpacity="0.45" strokeWidth="1" />
          <path d="M136 116 L112 152 L128 156 Z" fill="#1E293B" stroke={accentHex} strokeOpacity="0.45" strokeWidth="1" />
          {/* Belt */}
          <rect x="70" y="176" width="80" height="8" rx="3" fill="#0B1117" stroke={accentHex} strokeOpacity="0.55" strokeWidth="1" />
          <rect x="104" y="175" width="12" height="10" rx="2" fill={accentHex} />
        </g>

        {/* Left Arm (Relaxed at side / holding lantern or notebook) */}
        <path
          d="M74 124 Q54 156 58 192 Q64 198 72 192 L82 142 Z"
          fill={appearance.coat}
          stroke={accentHex}
          strokeOpacity="0.55"
          strokeWidth="1.6"
        />
        <circle cx="64" cy="194" r="7.5" fill={appearance.skin} />

        {/* Right Arm (Animated Pointing / Gesturing toward the next clue!) */}
        <g
          className={isTalking ? 'animate-ar-arm-gesture' : ''}
          transform={pointRight ? undefined : 'translate(220 0) scale(-1 1)'}
        >
          <path
            d="M144 126 Q172 132 192 114 Q198 122 190 130 Q168 152 142 146 Z"
            fill={appearance.coat}
            stroke={accentHex}
            strokeOpacity="0.7"
            strokeWidth="1.8"
          />
          {/* Pointing Hand */}
          <circle cx="194" cy="119" r="7.5" fill={appearance.skin} />
          <path
            d="M198 116 L211 110"
            stroke={appearance.skin}
            strokeWidth="4.2"
            strokeLinecap="round"
          />
        </g>

        {/* Neck & Articulated Talking Head */}
        <rect x="101" y="96" width="18" height="20" rx="6" fill={appearance.skin} />

        <g className={isTalking ? 'animate-ar-head-talk' : ''}>
          {/* Back Hair */}
          <ellipse cx="110" cy="68" rx="30" ry="30" fill={appearance.hair} />

          {/* Face */}
          <ellipse
            cx="110"
            cy="72"
            rx="24"
            ry="28"
            fill={appearance.skin}
            stroke={accentHex}
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />

          {/* Hair Fringe */}
          <path
            d="M86 64 Q94 42 114 44 Q130 44 134 64 Q124 54 110 55 Q96 55 86 64 Z"
            fill={appearance.hair}
          />

          {/* Optional Detective / Victorian Hat */}
          {appearance.hasHat && (
            <g>
              <ellipse cx="110" cy="48" rx="36" ry="7" fill="#0F172A" stroke={accentHex} strokeOpacity="0.65" strokeWidth="1.5" />
              <path
                d="M84 48 Q88 22 110 22 Q132 22 136 48 Z"
                fill="#1E293B"
                stroke={accentHex}
                strokeOpacity="0.65"
                strokeWidth="1.5"
              />
              <rect x="86" y="40" width="48" height="5" rx="2" fill={accentHex} opacity="0.85" />
            </g>
          )}

          {/* Expressive Eyebrows */}
          <path
            d={isTalking ? 'M94 60 Q100 57 105 60' : 'M94 62 Q100 60 105 62'}
            stroke={appearance.hair}
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d={isTalking ? 'M115 60 Q120 57 126 60' : 'M115 62 Q120 60 126 62'}
            stroke={appearance.hair}
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />

          {/* Blinking Eyes */}
          <g className="animate-ar-blink">
            <ellipse cx="100" cy="69" rx="3.4" ry="3.8" fill="#0F172A" />
            <circle cx="101.2" cy="67.8" r="1.2" fill="#FFFFFF" />
            <ellipse cx="120" cy="69" rx="3.4" ry="3.8" fill="#0F172A" />
            <circle cx="121.2" cy="67.8" r="1.2" fill="#FFFFFF" />
          </g>

          {/* Optional Glasses */}
          {appearance.hasGlasses && (
            <g stroke={accentHex} strokeWidth="1.6" fill="rgba(45,212,191,0.1)">
              <circle cx="100" cy="69" r="7" />
              <circle cx="120" cy="69" r="7" />
              <line x1="107" y1="69" x2="113" y2="69" />
            </g>
          )}

          {/* Nose */}
          <path
            d="M110 70 L108 79 L112 80"
            stroke="rgba(0,0,0,0.28)"
            strokeWidth="1.6"
            strokeLinecap="round"
            fill="none"
          />

          {/* Animated Lip-Sync Mouth */}
          {isTalking && mouthFrame > 0 ? (
            <g>
              <ellipse
                cx="110"
                cy="87"
                rx={mouthOpenRx}
                ry={mouthOpenRy}
                fill="#3B0A14"
                stroke="#7F1D1D"
                strokeWidth="1.2"
              />
              {/* Upper teeth glimpse */}
              <rect
                x={110 - mouthOpenRx * 0.55}
                y={87 - mouthOpenRy * 0.72}
                width={mouthOpenRx * 1.1}
                height="2.2"
                rx="1"
                fill="#FFFFFF"
                opacity="0.9"
              />
            </g>
          ) : (
            <path
              d="M102 86 Q110 92 118 86"
              stroke="#5A1E1E"
              strokeWidth="2.4"
              strokeLinecap="round"
              fill="none"
            />
          )}
        </g>

        {/* Subtle AR Hologram Sheen Overlay */}
        <path
          d="M58 24 L162 24 L162 290 L58 290 Z"
          fill="url(#arHoloscan)"
          opacity="0.25"
          style={{ mixBlendMode: 'screen' }}
        />
      </svg>
    </div>
  );
};
