import React, { useEffect, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Delete,
  Lock,
  LockOpen,
} from 'lucide-react';
import type { NarrativeMode } from '../types/mystery';
import { playDetentTick } from '../utils/tactileFeedback';

interface TactileRotorDialProps {
  narrativeMode?: NarrativeMode;
  digits: string[];
  activeSlot: number;
  onSelectSlot: (idx: number) => void;
  onSetDigit: (idx: number, value: string) => void;
  onClearDigits: () => void;
  onSubmit: () => void;
  isLockedByGeofence: boolean;
}

const DIAL_DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

interface SafeWheelTheme {
  hardwareName: string;
  centerLabel: string;
  primary: string;
  secondary: string;
  casingBg: string;
  plateBg: string;
  wheelStyle: 'vault-spokes' | 'enigma-gears' | 'occult-sigil' | 'airlock-blades' | 'cask-staves';
}

const SAFE_WHEEL_THEMES: Record<NarrativeMode, SafeWheelTheme> = {
  'Murder Mystery': {
    hardwareName: 'Victorian Brass Safe Vault',
    centerLabel: 'LOCK 4',
    primary: '#FBBF24',
    secondary: '#B45309',
    casingBg: '#181410',
    plateBg: '#120F0C',
    wheelStyle: 'vault-spokes',
  },
  'Paranormal & Ghost Hunt': {
    hardwareName: 'Spectral Seal & Planchette',
    centerLabel: 'SEAL',
    primary: '#2DD4BF',
    secondary: '#A78BFA',
    casingBg: '#0E1721',
    plateBg: '#091018',
    wheelStyle: 'occult-sigil',
  },
  'Espionage & Cold War Thriller': {
    hardwareName: 'Cold War Enigma Rotor',
    centerLabel: 'ROTOR',
    primary: '#38BDF8',
    secondary: '#64748B',
    casingBg: '#111923',
    plateBg: '#0B1118',
    wheelStyle: 'enigma-gears',
  },
  'Treasure Hunt & Cryptic Heist': {
    hardwareName: 'Guildhall Gold Combination Safe',
    centerLabel: 'VAULT',
    primary: '#F59E0B',
    secondary: '#D97706',
    casingBg: '#1A150C',
    plateBg: '#120E08',
    wheelStyle: 'vault-spokes',
  },
  'Sci-Fi Survival & Outbreak': {
    hardwareName: 'BSL-4 Containment Airlock Wheel',
    centerLabel: 'AIRLOCK',
    primary: '#34D399',
    secondary: '#059669',
    casingBg: '#0B1B17',
    plateBg: '#07120F',
    wheelStyle: 'airlock-blades',
  },
  'Culinary & Pub Crawl Quest': {
    hardwareName: 'Reserve Cask & Taproom Lock',
    centerLabel: 'CASK',
    primary: '#FB923C',
    secondary: '#9A3412',
    casingBg: '#1D140E',
    plateBg: '#140D09',
    wheelStyle: 'cask-staves',
  },
  'The Relic Hunt': {
    hardwareName: 'Ancient Astrolabe Tumbler',
    centerLabel: 'RELIC',
    primary: '#F59E0B',
    secondary: '#2DD4BF',
    casingBg: '#17140E',
    plateBg: '#100D08',
    wheelStyle: 'occult-sigil',
  },
  'The Chrono-Anomaly': {
    hardwareName: 'Chronometer Escapement Wheel',
    centerLabel: 'CHRONO',
    primary: '#2DD4BF',
    secondary: '#FBBF24',
    casingBg: '#101820',
    plateBg: '#0A1016',
    wheelStyle: 'enigma-gears',
  },
  'The Reverse Heist': {
    hardwareName: 'Laser-Grid Vault Tumbler',
    centerLabel: 'BYPASS',
    primary: '#FB7185',
    secondary: '#E11D48',
    casingBg: '#1C1014',
    plateBg: '#12090C',
    wheelStyle: 'airlock-blades',
  },
  'AR Cryptozoology': {
    hardwareName: 'Expedition Brass Compass Dial',
    centerLabel: 'BEACON',
    primary: '#34D399',
    secondary: '#FBBF24',
    casingBg: '#0E1915',
    plateBg: '#09110E',
    wheelStyle: 'occult-sigil',
  },
  Risk: {
    hardwareName: 'Command Sector Lock Wheel',
    centerLabel: 'SECTOR',
    primary: '#FB7185',
    secondary: '#9F1239',
    casingBg: '#1C1115',
    plateBg: '#130B0E',
    wheelStyle: 'vault-spokes',
  },
  'Asset Extraction': {
    hardwareName: 'Courier Briefcase Tumbler',
    centerLabel: 'CASE',
    primary: '#FB7185',
    secondary: '#64748B',
    casingBg: '#191218',
    plateBg: '#100B10',
    wheelStyle: 'enigma-gears',
  },
};

/**
 * Option B: Non-AR 2D Fallback — Story-Themed Mechanical Safe & Turning Cipher Wheel.
 * Adapts its hardware styling, turning spokes/gears, locking bolts, and dial markings
 * to match the active story while keeping ultra-high-contrast 48px+ tactile controls.
 */
export const TactileRotorDial: React.FC<TactileRotorDialProps> = ({
  narrativeMode = 'Murder Mystery',
  digits,
  activeSlot,
  onSelectSlot,
  onSetDigit,
  onClearDigits,
  onSubmit,
  isLockedByGeofence,
}) => {
  const dialRef = useRef<SVGSVGElement | null>(null);
  const draggingRef = useRef(false);
  const lastDigitRef = useRef<number>(Number(digits[activeSlot] || '0'));

  const theme = SAFE_WHEEL_THEMES[narrativeMode] ?? SAFE_WHEEL_THEMES['Murder Mystery'];
  const currentDigit = digits[activeSlot] === '' ? 0 : Number(digits[activeSlot]);
  const currentAngle = currentDigit * 36;
  const filledCount = digits.filter((d) => d !== '').length;

  useEffect(() => {
    lastDigitRef.current = currentDigit;
  }, [currentDigit]);

  // Keyboard support for rapid desktop/accessibility entry
  useEffect(() => {
    if (isLockedByGeofence) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (
        ev.target instanceof HTMLInputElement ||
        ev.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (/^[0-9]$/.test(ev.key)) {
        playDetentTick();
        onSetDigit(activeSlot, ev.key);
        if (activeSlot < 3) onSelectSlot(activeSlot + 1);
      } else if (ev.key === 'Backspace') {
        playDetentTick();
        if (digits[activeSlot]) {
          onSetDigit(activeSlot, '');
        } else if (activeSlot > 0) {
          onSelectSlot(activeSlot - 1);
          onSetDigit(activeSlot - 1, '');
        }
      } else if (ev.key === 'Enter' && digits.every((d) => d !== '')) {
        onSubmit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeSlot, digits, isLockedByGeofence, onSelectSlot, onSetDigit, onSubmit]);

  const computeDigitFromPointer = (clientX: number, clientY: number): number | null => {
    const svg = dialRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    if (Math.hypot(dx, dy) < rect.width * 0.16) return null;

    let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (deg < 0) deg += 360;
    return Math.round(deg / 36) % 10;
  };

  const applyDialDigit = (digitVal: number) => {
    if (isLockedByGeofence) return;
    if (digitVal !== lastDigitRef.current || digits[activeSlot] === '') {
      playDetentTick();
      lastDigitRef.current = digitVal;
    }
    onSetDigit(activeSlot, String(digitVal));
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (isLockedByGeofence) return;
    const d = computeDigitFromPointer(e.clientX, e.clientY);
    if (d === null) return;
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    applyDialDigit(d);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingRef.current || isLockedByGeofence) return;
    const d = computeDigitFromPointer(e.clientX, e.clientY);
    if (d !== null && d !== lastDigitRef.current) {
      applyDialDigit(d);
    }
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  const stepDigit = (delta: number) => {
    if (isLockedByGeofence) return;
    const base = digits[activeSlot] === '' ? 0 : Number(digits[activeSlot]);
    const next = (base + delta + 10) % 10;
    applyDialDigit(next);
  };

  const lockSlotAndAdvance = () => {
    if (isLockedByGeofence) return;
    playDetentTick();
    if (digits[activeSlot] === '') {
      onSetDigit(activeSlot, '0');
    }
    if (activeSlot < 3) {
      onSelectSlot(activeSlot + 1);
    } else if (digits.every((d) => d !== '')) {
      onSubmit();
    }
  };

  const isCodeComplete = digits.every((d) => d !== '');

  return (
    <div
      className="rounded-2xl border-2 p-4 flex flex-col items-center gap-4 shadow-2xl relative overflow-hidden"
      style={{
        backgroundColor: theme.casingBg,
        borderColor: theme.primary,
      }}
    >
      {/* Heavy Safe Corner Rivets */}
      <span
        aria-hidden="true"
        className="absolute top-2.5 left-2.5 w-2.5 h-2.5 rounded-full border"
        style={{ backgroundColor: '#0F161D', borderColor: theme.primary }}
      />
      <span
        aria-hidden="true"
        className="absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full border"
        style={{ backgroundColor: '#0F161D', borderColor: theme.primary }}
      />
      <span
        aria-hidden="true"
        className="absolute bottom-2.5 left-2.5 w-2.5 h-2.5 rounded-full border"
        style={{ backgroundColor: '#0F161D', borderColor: theme.primary }}
      />
      <span
        aria-hidden="true"
        className="absolute bottom-2.5 right-2.5 w-2.5 h-2.5 rounded-full border"
        style={{ backgroundColor: '#0F161D', borderColor: theme.primary }}
      />

      {/* Header Telemetry */}
      <div className="w-full flex items-center justify-between gap-2 px-2">
        <div
          className="flex items-center gap-2 font-mono text-xs font-extrabold uppercase tracking-wider"
          style={{ color: theme.primary }}
        >
          {isCodeComplete ? <LockOpen className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
          <span>{theme.hardwareName}</span>
        </div>
        <span className="font-mono text-xs font-bold text-slate-300 bg-[#0F161D] px-2.5 py-1 rounded-md border border-[#2D4255]">
          WHEEL {activeSlot + 1}/4 · {String(currentAngle).padStart(3, '0')}°
        </span>
      </div>

      {/* 4 Mechanical Safe Tumbler Windows */}
      <div className="w-full grid grid-cols-4 gap-2.5 px-1">
        {digits.map((digit, idx) => {
          const isSelected = idx === activeSlot;
          const isSet = digit !== '';
          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                playDetentTick();
                onSelectSlot(idx);
              }}
              aria-label={`Cipher wheel ${idx + 1}, current value ${digit || 'empty'}`}
              className={`relative h-16 rounded-xl font-mono text-3xl font-extrabold border-2 transition flex flex-col items-center justify-center ${
                isSelected ? 'scale-[1.03]' : ''
              }`}
              style={{
                backgroundColor: theme.plateBg,
                borderColor: isSelected
                  ? theme.primary
                  : isSet
                  ? `${theme.primary}88`
                  : '#2D4255',
                color: isSelected ? theme.primary : isSet ? '#F8FAFC' : '#64748B',
                boxShadow: isSelected ? `0 0 18px ${theme.primary}44` : undefined,
              }}
            >
              {/* Mechanical Bolt Indicator Bar */}
              <span
                className="w-6 h-1 rounded-full mb-0.5 transition-colors"
                style={{
                  backgroundColor: isSet ? theme.primary : '#2D4255',
                }}
              />
              <span className="leading-none">{digit === '' ? '—' : digit}</span>
              <span className="text-[9px] font-bold tracking-widest text-slate-400 mt-0.5">
                BOLT {idx + 1}
              </span>
            </button>
          );
        })}
      </div>

      {/* Story-Themed Turning Safe / Cipher Wheel SVG */}
      <div className="relative w-full max-w-[295px] aspect-square flex items-center justify-center">
        <svg
          ref={dialRef}
          viewBox="0 0 280 280"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`w-full h-full touch-none select-none ${
            isLockedByGeofence
              ? 'opacity-45 cursor-not-allowed'
              : 'cursor-grab active:cursor-grabbing'
          }`}
          role="slider"
          aria-label={`${theme.hardwareName} rotary dial`}
          aria-valuemin={0}
          aria-valuemax={9}
          aria-valuenow={currentDigit}
        >
          {/* Side Safe Locking Bolts (slide in/out as wheels are set) */}
          {[0, 1, 2, 3].map((boltIdx) => {
            const engaged = boltIdx < filledCount;
            const isLeft = boltIdx < 2;
            const yPos = boltIdx % 2 === 0 ? 96 : 168;
            const xPos = isLeft ? (engaged ? 4 : 10) : engaged ? 262 : 256;
            return (
              <rect
                key={boltIdx}
                x={xPos}
                y={yPos}
                width="14"
                height="16"
                rx="3"
                fill={engaged ? theme.primary : '#334155'}
                stroke="#0F161D"
                strokeWidth="2"
              />
            );
          })}

          {/* Outer Heavy Safe Bezel */}
          <circle
            cx="140"
            cy="140"
            r="130"
            fill={theme.plateBg}
            stroke={theme.primary}
            strokeWidth="4"
          />

          {/* Style-Specific Outer Gear Teeth or Cask Hoops */}
          {theme.wheelStyle === 'enigma-gears' &&
            Array.from({ length: 20 }).map((_, i) => {
              const deg = i * 18;
              return (
                <rect
                  key={i}
                  x="136"
                  y="4"
                  width="8"
                  height="10"
                  rx="2"
                  fill={theme.secondary}
                  transform={`rotate(${deg} 140 140)`}
                />
              );
            })}

          {theme.wheelStyle === 'cask-staves' && (
            <circle
              cx="140"
              cy="140"
              r="122"
              fill="none"
              stroke={theme.secondary}
              strokeWidth="6"
              strokeDasharray="24 8"
            />
          )}

          {theme.wheelStyle === 'occult-sigil' && (
            <polygon
              points="140,22 242,198 38,198"
              fill="none"
              stroke={theme.secondary}
              strokeWidth="1.5"
              opacity="0.45"
            />
          )}

          {theme.wheelStyle === 'airlock-blades' && (
            <circle
              cx="140"
              cy="140"
              r="122"
              fill="none"
              stroke={theme.primary}
              strokeWidth="3"
              strokeDasharray="14 10"
              opacity="0.6"
            />
          )}

          {/* Inner Turning Wheel Ring (rotates with currentAngle) */}
          <g
            style={{
              transform: `rotate(${currentAngle}deg)`,
              transformOrigin: '140px 140px',
              transition: 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <circle
              cx="140"
              cy="140"
              r="86"
              fill={theme.casingBg}
              stroke={theme.secondary}
              strokeWidth="3"
            />

            {/* Turning Spokes / Turbine Blades */}
            {(theme.wheelStyle === 'vault-spokes' ||
              theme.wheelStyle === 'cask-staves') &&
              [0, 120, 240].map((deg) => (
                <g key={deg} transform={`rotate(${deg} 140 140)`}>
                  <line
                    x1="140"
                    y1="140"
                    x2="140"
                    y2="58"
                    stroke={theme.primary}
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                  <circle cx="140" cy="60" r="6" fill="#0F161D" stroke={theme.primary} strokeWidth="2.5" />
                </g>
              ))}

            {theme.wheelStyle === 'enigma-gears' &&
              [0, 90, 180, 270].map((deg) => (
                <g key={deg} transform={`rotate(${deg} 140 140)`}>
                  <line
                    x1="140"
                    y1="140"
                    x2="140"
                    y2="56"
                    stroke={theme.primary}
                    strokeWidth="4"
                  />
                  <rect
                    x="133"
                    y="56"
                    width="14"
                    height="12"
                    rx="2"
                    fill={theme.secondary}
                    stroke={theme.primary}
                    strokeWidth="1.5"
                  />
                </g>
              ))}

            {theme.wheelStyle === 'occult-sigil' && (
              <g>
                <polygon
                  points="140,60 208,180 72,180"
                  fill="none"
                  stroke={theme.primary}
                  strokeWidth="2.5"
                />
                <polygon
                  points="140,220 208,100 72,100"
                  fill="none"
                  stroke={theme.secondary}
                  strokeWidth="2"
                  opacity="0.8"
                />
              </g>
            )}

            {theme.wheelStyle === 'airlock-blades' &&
              [0, 60, 120, 180, 240, 300].map((deg) => (
                <path
                  key={deg}
                  d="M140 140 L152 64 L128 64 Z"
                  fill={theme.primary}
                  fillOpacity="0.22"
                  stroke={theme.primary}
                  strokeWidth="2"
                  transform={`rotate(${deg} 140 140)`}
                />
              ))}

            {/* Primary Indicator Needle */}
            <line
              x1="140"
              y1="140"
              x2="140"
              y2="52"
              stroke={theme.primary}
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <polygon points="140,38 131,55 149,55" fill={theme.primary} />
          </g>

          {/* Fixed Outer 0-9 Tactile Numbered Detents */}
          {DIAL_DIGITS.map((num) => {
            const rad = ((num * 36 - 90) * Math.PI) / 180;
            const x = 140 + Math.cos(rad) * 107;
            const y = 140 + Math.sin(rad) * 107;
            const isSelected = digits[activeSlot] !== '' && currentDigit === num;
            return (
              <g key={num}>
                <circle
                  cx={x}
                  cy={y}
                  r="19"
                  fill={isSelected ? theme.primary : '#16202A'}
                  stroke={isSelected ? '#F8FAFC' : '#334155'}
                  strokeWidth={isSelected ? '3' : '2'}
                />
                <text
                  x={x}
                  y={y + 6}
                  textAnchor="middle"
                  fill={isSelected ? '#0F161D' : '#F8FAFC'}
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="17"
                  fontWeight="800"
                >
                  {num}
                </text>
              </g>
            );
          })}

          {/* Center Vault Hub */}
          <circle
            cx="140"
            cy="140"
            r="44"
            fill={theme.plateBg}
            stroke={theme.primary}
            strokeWidth="3.5"
          />
          <text
            x="140"
            y="131"
            textAnchor="middle"
            fill="#94A3B8"
            fontFamily="JetBrains Mono, monospace"
            fontSize="9"
            fontWeight="800"
          >
            {theme.centerLabel}
          </text>
          <text
            x="140"
            y="160"
            textAnchor="middle"
            fill={theme.primary}
            fontFamily="JetBrains Mono, monospace"
            fontSize="28"
            fontWeight="800"
          >
            {digits[activeSlot] === '' ? '0' : digits[activeSlot]}
          </text>
        </svg>
      </div>

      {/* Tactile Step Controls (48px+ Gloves-Friendly Targets) */}
      <div className="w-full grid grid-cols-3 gap-2">
        <button
          type="button"
          disabled={isLockedByGeofence}
          onClick={() => stepDigit(-1)}
          className="touch-target h-12 rounded-xl bg-[#0F161D] border-2 border-[#2D4255] hover:border-[#2DD4BF] text-white font-mono text-sm font-extrabold flex items-center justify-center gap-1 active:scale-95 disabled:opacity-40 transition"
        >
          <ChevronLeft className="w-5 h-5" style={{ color: theme.primary }} />
          <span>Turn -1</span>
        </button>

        <button
          type="button"
          disabled={isLockedByGeofence}
          onClick={lockSlotAndAdvance}
          className="touch-target h-12 rounded-xl border-2 font-mono text-xs font-extrabold uppercase tracking-wider active:scale-95 disabled:opacity-40 transition"
          style={{
            backgroundColor: `${theme.primary}22`,
            borderColor: theme.primary,
            color: theme.primary,
          }}
        >
          {activeSlot < 3 ? `Set Bolt ${activeSlot + 1}` : 'Lock Bolt 4'}
        </button>

        <button
          type="button"
          disabled={isLockedByGeofence}
          onClick={() => stepDigit(1)}
          className="touch-target h-12 rounded-xl bg-[#0F161D] border-2 border-[#2D4255] hover:border-[#2DD4BF] text-white font-mono text-sm font-extrabold flex items-center justify-center gap-1 active:scale-95 disabled:opacity-40 transition"
        >
          <span>Turn +1</span>
          <ChevronRight className="w-5 h-5" style={{ color: theme.primary }} />
        </button>
      </div>

      {/* Clear & Verify Submit Row */}
      <div className="w-full flex gap-2">
        <button
          type="button"
          onClick={onClearDigits}
          className="touch-target px-4 rounded-xl bg-[#0F161D] border-2 border-[#2D4255] text-slate-200 font-bold text-xs uppercase flex items-center justify-center gap-1.5 hover:border-rose-400 hover:text-rose-300"
        >
          <Delete className="w-4 h-4" />
          <span>Reset</span>
        </button>

        <button
          type="button"
          disabled={isLockedByGeofence || !isCodeComplete}
          onClick={onSubmit}
          className="flex-1 touch-target h-14 rounded-xl text-[#0F161D] font-extrabold text-sm sm:text-base uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.99] transition"
          style={{
            backgroundColor: theme.primary,
          }}
        >
          <LockOpen className="w-5 h-5" />
          <span>Unlock {theme.centerLabel}</span>
        </button>
      </div>
    </div>
  );
};
