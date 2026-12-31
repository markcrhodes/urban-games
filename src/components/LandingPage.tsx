import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Clapperboard,
  Clock,
  Compass,
  Crosshair,
  Disc,
  Eye,
  FileSearch,
  Film,
  Flame,
  Ghost,
  Image as ImageIcon,
  KeyRound,
  Lock,
  LogIn,
  MapPin,
  Radio,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Users,
  Utensils,
  WifiOff,
} from 'lucide-react';
import { MODE_CAPABILITIES } from '../data/extendedModes';
import { NARRATIVE_MODES, TRAILS } from '../data/trails';
import { useGameStore } from '../store/useGameStore';
import type { ModeCategory, NarrativeMode, Role } from '../types/mystery';
import { playDetentTick, playGeofenceLock } from '../utils/tactileFeedback';
import { GameRulebookSheet } from './GameRulebookSheet';
import { GAME_TYPE_MARKETING } from './GameTypeGuideDropdown';

interface GameTypeNavMeta {
  id: ModeCategory;
  name: string;
  tagline: string;
  accent: string;
  badge: string;
  icon: React.ReactNode;
}

const GAME_TYPES: GameTypeNavMeta[] = [
  {
    id: 'mystery',
    name: 'Mystery Trails',
    tagline: 'Deduction, Alibis & Suspect Boards',
    accent: '#FBBF24',
    badge: '6 GAMES',
    icon: <FileSearch className="w-4 h-4" />,
  },
  {
    id: 'adventure',
    name: 'Mixed-Reality Adventures',
    tagline: 'AR Scanners, Stealth Grids & Relics',
    accent: '#2DD4BF',
    badge: '4 GAMES',
    icon: <Compass className="w-4 h-4" />,
  },
  {
    id: 'multi-team',
    name: 'Multi-Team Competitive',
    tagline: 'Head-to-Head Territory & Extraction',
    accent: '#FB7185',
    badge: '2 GAMES',
    icon: <Swords className="w-4 h-4" />,
  },
];

interface ModeVisualMeta {
  shortLabel: string;
  vibe: string;
  icon: React.ReactNode;
}

const MODE_META: Record<NarrativeMode, ModeVisualMeta> = {
  'Murder Mystery': {
    shortLabel: 'Murder Mystery',
    vibe: 'Gaslit Noir',
    icon: <Flame className="w-3.5 h-3.5" />,
  },
  'Paranormal & Ghost Hunt': {
    shortLabel: 'Paranormal & Ghost Hunt',
    vibe: 'Supernatural',
    icon: <Ghost className="w-3.5 h-3.5" />,
  },
  'Espionage & Cold War Thriller': {
    shortLabel: 'Espionage Thriller',
    vibe: 'Cold War Spy',
    icon: <Eye className="w-3.5 h-3.5" />,
  },
  'Treasure Hunt & Cryptic Heist': {
    shortLabel: 'Cryptic Heist',
    vibe: 'Vault Caper',
    icon: <KeyRound className="w-3.5 h-3.5" />,
  },
  'Sci-Fi Survival & Outbreak': {
    shortLabel: 'Sci-Fi Outbreak',
    vibe: 'Bio-Thriller',
    icon: <ShieldAlert className="w-3.5 h-3.5" />,
  },
  'Culinary & Pub Crawl Quest': {
    shortLabel: 'Culinary & Pub Quest',
    vibe: 'Social Quest',
    icon: <Utensils className="w-3.5 h-3.5" />,
  },
  'The Relic Hunt': {
    shortLabel: 'The Relic Hunt',
    vibe: 'Artifact Assembly',
    icon: <KeyRound className="w-3.5 h-3.5" />,
  },
  'The Chrono-Anomaly': {
    shortLabel: 'The Chrono-Anomaly',
    vibe: 'Past ↔ Present',
    icon: <Clock className="w-3.5 h-3.5" />,
  },
  'The Reverse Heist': {
    shortLabel: 'The Reverse Heist',
    vibe: 'Stealth Grid',
    icon: <ShieldAlert className="w-3.5 h-3.5" />,
  },
  'AR Cryptozoology': {
    shortLabel: 'AR Cryptozoology',
    vibe: 'Creature Scanner',
    icon: <Eye className="w-3.5 h-3.5" />,
  },
  Risk: {
    shortLabel: 'City Risk',
    vibe: 'Territory Control',
    icon: <Flame className="w-3.5 h-3.5" />,
  },
  'Asset Extraction': {
    shortLabel: 'Asset Extraction',
    vibe: 'Squad Pursuit',
    icon: <ShieldAlert className="w-3.5 h-3.5" />,
  },
};

const PRODUCT_FEATURES: {
  title: string;
  tag: string;
  description: string;
  icon: React.ReactNode;
  featured?: boolean;
  imageSrc?: string;
  placeholderPath: string;
}[] = [
  {
    title: 'Director Mode · Journey Movie',
    tag: 'NEW · CINEMATIC RECAP',
    featured: true,
    imageSrc: '/features/director-mode.jpg',
    placeholderPath: 'public/features/director-mode.jpg',
    description:
      'Turn your walk into a shareable mini-film. Optional on-route shot cues prompt your squad to snap candid photos and short clips, then stitch them into a playable Journey Movie montage.',
    icon: <Clapperboard className="w-5 h-5" />,
  },
  {
    title: 'Interactive Story Trailers',
    tag: 'NEW · PRE-MISSION',
    imageSrc: '/features/story-trailers.jpg',
    placeholderPath: 'public/features/story-trailers.jpg',
    description:
      'Preview any world before you hit the street with atmospheric, narrated story trailers that set the stakes and help your group pick tonight’s adventure in seconds.',
    icon: <Film className="w-5 h-5" />,
  },
  {
    title: 'Custom Route, Pace & Radius',
    tag: 'NEW · TAILORED WALKS',
    imageSrc: '/features/custom-route.jpg',
    placeholderPath: 'public/features/custom-route.jpg',
    description:
      'Match the game to your schedule—choose 30 to 120 minutes, 250m to 2km walking radius, and up to 40 dynamic stops across local zones or anchored to your live GPS.',
    icon: <SlidersHorizontal className="w-5 h-5" />,
  },
  {
    title: 'Relics, Time Rifts & AR Cryptids',
    tag: 'NEW · SPECIAL MODES',
    imageSrc: '/features/special-modes.jpg',
    placeholderPath: 'public/features/special-modes.jpg',
    description:
      'Go beyond classic mysteries with hands-on Relic Assembly, Past-vs-Present Chrono-Anomalies, Stealth Heist grids, AR Cryptid journals, and Multi-Team city showdowns.',
    icon: <Compass className="w-5 h-5" />,
  },
  {
    title: '15m Geofence + 12m Drift Guard',
    tag: 'OUTDOOR GPS ENGINE',
    imageSrc: '/features/geofence-radar.jpg',
    placeholderPath: 'public/features/geofence-radar.jpg',
    description:
      'Live GPS tracking locks onto physical monuments within 15 meters—and automatically expands by 12m in dense city streets so tall buildings never stall your game.',
    icon: <MapPin className="w-5 h-5" />,
  },
  {
    title: 'Dual AR Reticle & 2D Tactile Rotor',
    tag: 'HYBRID DECODER',
    imageSrc: '/features/ar-2d-decoder.jpg',
    placeholderPath: 'public/features/ar-2d-decoder.jpg',
    description:
      'Sight landmarks through a 3D WebXR camera compass reticle, or switch with one tap to a sunlight-legible 2D rotary dial with crisp haptic and audio detents.',
    icon: <Disc className="w-5 h-5" />,
  },
  {
    title: 'Live Multi-Device Squad Sync',
    tag: 'REAL-TIME CO-OP',
    imageSrc: '/features/squad-sync.jpg',
    placeholderPath: 'public/features/squad-sync.jpg',
    description:
      'Share a 4-character session code to link 2–6 phones. Unlocked clues, field notes, and suspect eliminations broadcast instantaneously to every teammate.',
    icon: <Users className="w-5 h-5" />,
  },
  {
    title: 'Shared Suspect Elimination Board',
    tag: 'DEDUCTIVE ENGINE',
    imageSrc: '/features/suspect-board.jpg',
    placeholderPath: 'public/features/suspect-board.jpg',
    description:
      'Mystery trails feature up to 10 suspects with alibis and traits. Cross off cleared suspects together in real time before locking in your final accusation.',
    icon: <FileSearch className="w-5 h-5" />,
  },
  {
    title: 'Offline PWA & 4 Sunlight Themes',
    tag: 'ZERO-INSTALL · FIELD UI',
    imageSrc: '/features/offline-themes.jpg',
    placeholderPath: 'public/features/offline-themes.jpg',
    description:
      'No app store downloads. Maps and dossiers cache offline for signal dead zones, with 48px+ glove-friendly targets and 4 high-contrast colour themes built for outdoor glare.',
    icon: <WifiOff className="w-5 h-5" />,
  },
];

const SQUAD_ROLES: {
  role: Role;
  tagline: string;
  perk: string;
  accent: string;
  icon: React.ReactNode;
}[] = [
  {
    role: 'Navigator',
    tagline: 'Leads the squad through city streets',
    perk: 'Tracks 15m monument geofences, compass bearings, and urban-canyon drift buffers.',
    accent: '#2DD4BF',
    icon: <Compass className="w-5 h-5" />,
  },
  {
    role: 'Archivist',
    tagline: 'Connects motives & shatters alibis',
    perk: 'Cross-references unlocked dossiers, field notes, and the live Suspect Elimination Board.',
    accent: '#FBBF24',
    icon: <FileSearch className="w-5 h-5" />,
  },
  {
    role: 'Signal Specialist',
    tagline: 'Cracks AR reticles & tactile ciphers',
    perk: 'Operates the WebXR camera compass, Morse audio intercepts, and 2D rotary dial.',
    accent: '#34D399',
    icon: <Radio className="w-5 h-5" />,
  },
];

type LandingPageView =
  | { type: 'home' }
  | { type: 'game-type'; category: ModeCategory }
  | { type: 'features' }
  | { type: 'roles' };

export const LandingPage: React.FC = () => {
  const login = useGameStore((s) => s.login);

  const [currentView, setCurrentView] = useState<LandingPageView>({ type: 'home' });
  const [navMenuOpen, setNavMenuOpen] = useState<boolean>(false);
  const [inspectedMode, setInspectedMode] = useState<NarrativeMode>('Murder Mystery');
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const mobileDropdownRef = useRef<HTMLDivElement | null>(null);

  const isHome = currentView.type === 'home';
  const activeSubPage: ModeCategory | null =
    currentView.type === 'game-type' ? currentView.category : null;
  const isFeaturesPage = currentView.type === 'features';
  const isRolesPage = currentView.type === 'roles';

  // Dynamic cursor coordinates — only updates while pointer is over the map navigation banner
  const [mapCoords, setMapCoords] = useState<{
    lat: number;
    lng: number;
    tracking: boolean;
  }>({
    lat: 53.4783,
    lng: 2.2435,
    tracking: false,
  });

  const handleMapMouseMove = (ev: React.MouseEvent<HTMLDivElement>) => {
    const rect = ev.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const xRatio = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
    const yRatio = Math.max(0, Math.min(1, (ev.clientY - rect.top) / rect.height));
    const lat = 53.4855 - yRatio * 0.0144;
    const lng = 2.2565 - xRatio * 0.026;
    setMapCoords({ lat, lng, tracking: true });
  };

  const handleMapMouseLeave = () => {
    setMapCoords({ lat: 53.4783, lng: 2.2435, tracking: false });
  };

  const inviteSessionCode = useMemo(() => {
    if (typeof window === 'undefined') return null;
    const code = new URLSearchParams(window.location.search).get('session');
    return code ? code.trim().toUpperCase() : null;
  }, []);

  useEffect(() => {
    if (!navMenuOpen) return;
    const handlePointerDown = (ev: MouseEvent) => {
      const target = ev.target as Node;
      const inDesktop = dropdownRef.current?.contains(target) ?? false;
      const inMobile = mobileDropdownRef.current?.contains(target) ?? false;
      if (!inDesktop && !inMobile) {
        setNavMenuOpen(false);
      }
    };
    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setNavMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [navMenuOpen]);

  const handleLogin = () => {
    playGeofenceLock();
    login();
  };

  const openGameTypePage = (category: ModeCategory) => {
    playDetentTick();
    setCurrentView({ type: 'game-type', category });
    setNavMenuOpen(false);
    const firstModeInCat = NARRATIVE_MODES.find(
      (m) => MODE_CAPABILITIES[m].category === category
    );
    if (firstModeInCat) {
      setInspectedMode(firstModeInCat);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openFeaturesPage = () => {
    playDetentTick();
    setCurrentView({ type: 'features' });
    setNavMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openRolesPage = () => {
    playDetentTick();
    setCurrentView({ type: 'roles' });
    setNavMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const returnToLandingHome = () => {
    playDetentTick();
    setCurrentView({ type: 'home' });
    setNavMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleInspectGame = (mode: NarrativeMode) => {
    playDetentTick();
    setInspectedMode(mode);
  };

  const subPageCategoryInfo = activeSubPage
    ? GAME_TYPES.find((gt) => gt.id === activeSubPage) ?? GAME_TYPES[0]
    : null;
  const subPageMarketing = activeSubPage ? GAME_TYPE_MARKETING[activeSubPage] : null;
  const subPageModes = useMemo(
    () =>
      activeSubPage
        ? NARRATIVE_MODES.filter((m) => MODE_CAPABILITIES[m].category === activeSubPage)
        : [],
    [activeSubPage]
  );

  const activePreviewMode = subPageModes.includes(inspectedMode)
    ? inspectedMode
    : subPageModes[0] ?? 'Murder Mystery';
  const previewTrail = TRAILS[activePreviewMode];
  const previewCap = MODE_CAPABILITIES[activePreviewMode];
  const previewAccent =
    previewTrail.accentHex ?? subPageCategoryInfo?.accent ?? '#2DD4BF';

  return (
    <div className="min-h-full bg-[#090E14] text-slate-50 flex flex-col relative overflow-x-hidden selection:bg-[#2DD4BF] selection:text-[#090E14]">
      {/* Atmospheric Tactical Grid & Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #2D4255 1px, transparent 1px), linear-gradient(to bottom, #2D4255 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-48 left-1/2 -translate-x-1/2 w-[900px] h-[520px] rounded-full bg-[#2DD4BF]/[0.11] blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-[44%] -right-48 w-[520px] h-[520px] rounded-full bg-[#FBBF24]/[0.06] blur-[140px]"
      />

      {/* Top Bar (Brand + Log In Button) */}
      <header className="sticky top-0 z-40 border-b border-[#2D4255]/70 bg-[#090E14]/90 backdrop-blur-xl safe-top">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={returnToLandingHome}
            className="flex items-center gap-3 min-w-0 text-left group focus:outline-none"
          >
            <div className="relative w-10 h-10 rounded-xl bg-[#111A24] border-2 border-[#2DD4BF] flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(45,212,191,0.28)] group-hover:scale-105 transition">
              <Crosshair className="w-5 h-5 text-[#2DD4BF]" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#2DD4BF] ring-2 ring-[#090E14]" />
            </div>
            <div className="min-w-0">
              <div className="font-extrabold text-sm sm:text-base tracking-tight text-white truncate">
                Digital Mystery Trail
              </div>
              <div className="font-mono text-[10px] font-bold text-[#2DD4BF] uppercase tracking-widest hidden sm:block">
                OUTDOOR MIXED-REALITY GAMES
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={handleLogin}
            className="touch-target px-4 sm:px-5 rounded-xl bg-[#2DD4BF] text-[#090E14] font-extrabold text-xs sm:text-sm uppercase tracking-wider flex items-center gap-2 hover:bg-[#5EEAD4] active:scale-95 transition shadow-lg shadow-[#2DD4BF]/25 shrink-0"
          >
            <LogIn className="w-4 h-4" />
            <span>{inviteSessionCode ? `Log In · ${inviteSessionCode}` : 'Log In'}</span>
          </button>
        </div>
      </header>

      {/* ====================================================================
          HERO BANNER SPACE: INTERACTIVE ILLUSTRATED CITY MAP & MARKER MENU
         ==================================================================== */}
      <section
        aria-label="Interactive Map Navigation Banner"
        className="relative z-30 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 sm:pt-7"
      >
        <div
          onMouseMove={handleMapMouseMove}
          onMouseLeave={handleMapMouseLeave}
          className="relative rounded-3xl border-2 border-[#2DD4BF]/55 bg-[#090E14] shadow-2xl shadow-black/70 cursor-crosshair"
        >
          {/* Background Map Image Layer (User's Illustrated Canal Map) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[22px] overflow-hidden"
          >
            <img
              src="/covers/map-nav-banner.jpg"
              alt=""
              className="w-full h-full object-cover object-center opacity-85 scale-[1.01]"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#090E14]/70 via-[#090E14]/20 to-[#090E14]/80" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#090E14]/50 via-transparent to-[#090E14]/50" />
          </div>

          {/* Map Banner Content Container */}
          <div className="relative z-10 px-4 sm:px-6 pt-3.5 pb-5 md:pb-6">
            {/* Banner Telemetry Strip */}
            <div className="flex items-center justify-between gap-2 pb-2 md:pb-1">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-[#090E14]/85 border border-[#2DD4BF]/50 backdrop-blur-md">
                <MapPin className="w-3.5 h-3.5 text-[#2DD4BF] shrink-0" />
                <span className="font-mono text-[10px] sm:text-[11px] font-extrabold text-[#2DD4BF] uppercase tracking-widest">
                  INTERACTIVE TRAIL MENU · CLICK A MARKER TO NAVIGATE
                </span>
              </div>

              <div
                className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#090E14]/85 border backdrop-blur-md font-mono text-[10px] font-bold transition-colors ${
                  mapCoords.tracking
                    ? 'border-[#2DD4BF] text-[#2DD4BF]'
                    : 'border-[#2D4255] text-slate-300'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full bg-[#2DD4BF] ${
                    mapCoords.tracking ? 'animate-ping' : 'animate-pulse'
                  }`}
                />
                <span className="tabular-nums">
                  {mapCoords.lat.toFixed(4)}° N, {mapCoords.lng.toFixed(4)}° W
                </span>
              </div>
            </div>

            {/* DESKTOP / TABLET INTERACTIVE MAP TRAIL NAVIGATION (md+) */}
            <nav
              ref={dropdownRef}
              aria-label="Interactive Map Marker Navigation"
              className="hidden md:block relative h-[290px] w-full select-none"
            >
              {/* Uniform Dashed Glowing Main Route + Branching Sub-Routes from 02 · Game Types */}
              <svg
                viewBox="0 0 1000 290"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 w-full h-full"
                aria-hidden="true"
              >
                <path
                  d="M 100 122 C 185 122, 225 75, 310 75 C 395 75, 445 133, 530 133 C 615 133, 650 81, 730 81 C 810 81, 845 128, 900 128"
                  fill="none"
                  stroke="#2DD4BF"
                  strokeWidth="2.5"
                  strokeDasharray="8 7"
                  strokeLinecap="round"
                  opacity="0.82"
                />

                {navMenuOpen && (
                  <g>
                    <path
                      d="M 310 75 C 265 142, 212 160, 160 226"
                      fill="none"
                      stroke="#2DD4BF"
                      strokeWidth="2.2"
                      strokeDasharray="5 5"
                      strokeLinecap="round"
                      opacity="0.95"
                    />
                    <path
                      d="M 310 75 C 318 142, 340 172, 350 232"
                      fill="none"
                      stroke="#2DD4BF"
                      strokeWidth="2.2"
                      strokeDasharray="5 5"
                      strokeLinecap="round"
                      opacity="0.95"
                    />
                    <path
                      d="M 310 75 C 385 142, 468 172, 545 229"
                      fill="none"
                      stroke="#2DD4BF"
                      strokeWidth="2.2"
                      strokeDasharray="5 5"
                      strokeLinecap="round"
                      opacity="0.95"
                    />
                  </g>
                )}
              </svg>

              {/* MARKER 1: HOME (10%, 42%) */}
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: '10%', top: '42%' }}
              >
                <button
                  type="button"
                  onClick={returnToLandingHome}
                  className="group flex flex-col items-center gap-1.5 focus:outline-none"
                >
                  <span className="relative flex items-center justify-center">
                    {isHome && (
                      <span className="absolute w-11 h-11 rounded-full bg-[#2DD4BF]/35 animate-pulse-ring" />
                    )}
                    <span
                      className={`relative w-10 h-10 rounded-full border-2 flex items-center justify-center shadow-[0_0_18px_rgba(45,212,191,0.45)] transition-all duration-200 group-hover:scale-110 ${
                        isHome
                          ? 'bg-[#2DD4BF] text-[#090E14] border-white'
                          : 'bg-[#090E14]/90 text-[#2DD4BF] border-[#2DD4BF] group-hover:bg-[#2DD4BF] group-hover:text-[#090E14]'
                      }`}
                    >
                      <MapPin className="w-4 h-4" />
                    </span>
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-lg border font-mono text-[11px] font-extrabold uppercase tracking-wider shadow-md whitespace-nowrap transition-colors ${
                      isHome
                        ? 'bg-[#2DD4BF] text-[#090E14] border-white/80'
                        : 'bg-[#090E14]/90 text-white border-[#2DD4BF]/60 group-hover:border-[#2DD4BF] group-hover:text-[#2DD4BF]'
                    }`}
                  >
                    01 · Home
                  </span>
                </button>
              </div>

              {/* MARKER 2: GAME TYPES JUNCTION PIN (31%, 26%) */}
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2 z-30"
                style={{ left: '31%', top: '26%' }}
              >
                <button
                  type="button"
                  aria-expanded={navMenuOpen}
                  aria-haspopup="menu"
                  onClick={() => {
                    playDetentTick();
                    setNavMenuOpen((prev) => !prev);
                  }}
                  className="group flex flex-col items-center gap-1.5 focus:outline-none"
                >
                  <span className="relative flex items-center justify-center">
                    {(navMenuOpen || activeSubPage) && (
                      <span className="absolute w-11 h-11 rounded-full bg-[#2DD4BF]/35 animate-pulse-ring" />
                    )}
                    <span
                      className={`relative w-10 h-10 rounded-full border-2 flex items-center justify-center shadow-[0_0_18px_rgba(45,212,191,0.45)] transition-all duration-200 group-hover:scale-110 ${
                        navMenuOpen || activeSubPage
                          ? 'bg-[#2DD4BF] text-[#090E14] border-white'
                          : 'bg-[#090E14]/90 text-[#2DD4BF] border-[#2DD4BF] group-hover:bg-[#2DD4BF] group-hover:text-[#090E14]'
                      }`}
                    >
                      <Compass className="w-4 h-4" />
                    </span>
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-lg border font-mono text-[11px] font-extrabold uppercase tracking-wider shadow-md whitespace-nowrap flex items-center gap-1 transition-colors ${
                      navMenuOpen || activeSubPage
                        ? 'bg-[#2DD4BF] text-[#090E14] border-white/80'
                        : 'bg-[#090E14]/90 text-white border-[#2DD4BF]/60 group-hover:border-[#2DD4BF] group-hover:text-[#2DD4BF]'
                    }`}
                  >
                    <span>02 · Game Types</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        navMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </span>
                </button>
              </div>

              {/* BRANCHING SUB-MARKERS BREAKING OFF FROM 02 · GAME TYPES */}
              {navMenuOpen &&
                [
                  { gt: GAME_TYPES[0], code: '2A', left: '16%', top: '78%' },
                  { gt: GAME_TYPES[1], code: '2B', left: '35%', top: '80%' },
                  { gt: GAME_TYPES[2], code: '2C', left: '54.5%', top: '79%' },
                ].map(({ gt, code, left, top }) => {
                  const isCurrent = activeSubPage === gt.id;
                  return (
                    <div
                      key={gt.id}
                      role="menuitem"
                      className="absolute -translate-x-1/2 -translate-y-1/2 z-40"
                      style={{ left, top }}
                    >
                      <button
                        type="button"
                        onClick={() => openGameTypePage(gt.id)}
                        className="group flex flex-col items-center gap-1 focus:outline-none"
                      >
                        <span className="relative flex items-center justify-center">
                          {isCurrent && (
                            <span className="absolute w-10 h-10 rounded-full bg-[#2DD4BF]/35 animate-pulse-ring" />
                          )}
                          <span
                            className={`relative w-9 h-9 rounded-full border-2 flex items-center justify-center shadow-[0_0_16px_rgba(45,212,191,0.45)] transition-all duration-200 group-hover:scale-110 ${
                              isCurrent
                                ? 'bg-[#2DD4BF] text-[#090E14] border-white'
                                : 'bg-[#090E14]/95 text-[#2DD4BF] border-[#2DD4BF] group-hover:bg-[#2DD4BF] group-hover:text-[#090E14]'
                            }`}
                          >
                            {gt.icon}
                          </span>
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-lg border font-mono text-[10px] font-extrabold uppercase tracking-wider shadow-md whitespace-nowrap transition-colors ${
                            isCurrent
                              ? 'bg-[#2DD4BF] text-[#090E14] border-white/80'
                              : 'bg-[#090E14]/95 text-white border-[#2DD4BF]/70 group-hover:border-[#2DD4BF] group-hover:text-[#2DD4BF]'
                          }`}
                        >
                          {code} · {gt.name}
                        </span>
                      </button>
                    </div>
                  );
                })}

              {/* MARKER 3: FEATURES SUB-PAGE (53%, 46%) */}
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: '53%', top: '46%' }}
              >
                <button
                  type="button"
                  onClick={openFeaturesPage}
                  className="group flex flex-col items-center gap-1.5 focus:outline-none"
                >
                  <span className="relative flex items-center justify-center">
                    {isFeaturesPage && (
                      <span className="absolute w-11 h-11 rounded-full bg-[#2DD4BF]/35 animate-pulse-ring" />
                    )}
                    <span
                      className={`relative w-10 h-10 rounded-full border-2 flex items-center justify-center shadow-[0_0_18px_rgba(45,212,191,0.45)] transition-all duration-200 group-hover:scale-110 ${
                        isFeaturesPage
                          ? 'bg-[#2DD4BF] text-[#090E14] border-white'
                          : 'bg-[#090E14]/90 text-[#2DD4BF] border-[#2DD4BF] group-hover:bg-[#2DD4BF] group-hover:text-[#090E14]'
                      }`}
                    >
                      <Sparkles className="w-4 h-4" />
                    </span>
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-lg border font-mono text-[11px] font-extrabold uppercase tracking-wider shadow-md whitespace-nowrap transition-colors ${
                      isFeaturesPage
                        ? 'bg-[#2DD4BF] text-[#090E14] border-white/80'
                        : 'bg-[#090E14]/90 text-white border-[#2DD4BF]/60 group-hover:border-[#2DD4BF] group-hover:text-[#2DD4BF]'
                    }`}
                  >
                    03 · Features
                  </span>
                </button>
              </div>

              {/* MARKER 4: SQUAD ROLES SUB-PAGE (73%, 28%) */}
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: '73%', top: '28%' }}
              >
                <button
                  type="button"
                  onClick={openRolesPage}
                  className="group flex flex-col items-center gap-1.5 focus:outline-none"
                >
                  <span className="relative flex items-center justify-center">
                    {isRolesPage && (
                      <span className="absolute w-11 h-11 rounded-full bg-[#2DD4BF]/35 animate-pulse-ring" />
                    )}
                    <span
                      className={`relative w-10 h-10 rounded-full border-2 flex items-center justify-center shadow-[0_0_18px_rgba(45,212,191,0.45)] transition-all duration-200 group-hover:scale-110 ${
                        isRolesPage
                          ? 'bg-[#2DD4BF] text-[#090E14] border-white'
                          : 'bg-[#090E14]/90 text-[#2DD4BF] border-[#2DD4BF] group-hover:bg-[#2DD4BF] group-hover:text-[#090E14]'
                      }`}
                    >
                      <Users className="w-4 h-4" />
                    </span>
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-lg border font-mono text-[11px] font-extrabold uppercase tracking-wider shadow-md whitespace-nowrap transition-colors ${
                      isRolesPage
                        ? 'bg-[#2DD4BF] text-[#090E14] border-white/80'
                        : 'bg-[#090E14]/90 text-white border-[#2DD4BF]/60 group-hover:border-[#2DD4BF] group-hover:text-[#2DD4BF]'
                    }`}
                  >
                    04 · Squad Roles
                  </span>
                </button>
              </div>

              {/* MARKER 5: LOG IN (90%, 44%) */}
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: '90%', top: '44%' }}
              >
                <button
                  type="button"
                  onClick={handleLogin}
                  className="group flex flex-col items-center gap-1.5 focus:outline-none"
                >
                  <span className="relative w-10 h-10 rounded-full bg-[#090E14]/90 text-[#2DD4BF] border-2 border-[#2DD4BF] flex items-center justify-center shadow-[0_0_18px_rgba(45,212,191,0.45)] transition-all duration-200 group-hover:scale-110 group-hover:bg-[#2DD4BF] group-hover:text-[#090E14]">
                    <LogIn className="w-4 h-4" />
                  </span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-[#090E14]/90 border border-[#2DD4BF]/60 font-mono text-[11px] font-extrabold uppercase tracking-wider text-white shadow-md whitespace-nowrap transition-colors group-hover:border-[#2DD4BF] group-hover:text-[#2DD4BF]">
                    {inviteSessionCode ? `05 · Join ${inviteSessionCode}` : '05 · Log In'}
                  </span>
                </button>
              </div>
            </nav>

            {/* MOBILE INTERACTIVE MAP MARKER ROUTE (< md) — TALL SCENIC TRAIL */}
            <div ref={mobileDropdownRef} className="md:hidden pt-1 relative">
              <nav aria-label="Mobile Map Marker Navigation">
                <div className="relative h-[240px] w-full select-none">
                  <svg
                    viewBox="0 0 320 240"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 w-full h-full"
                    aria-hidden="true"
                  >
                    <path
                      d="M 54 62 C 95 62, 120 46, 164 46 C 208 46, 232 78, 268 78 C 292 78, 260 145, 165 154 C 110 158, 92 166, 84 168 C 128 176, 185 178, 238 174"
                      fill="none"
                      stroke="#2DD4BF"
                      strokeWidth="2.2"
                      strokeDasharray="6 6"
                      strokeLinecap="round"
                      opacity="0.82"
                    />
                  </svg>

                  {/* MOBILE PIN 1: HOME (17%, 26%) */}
                  <div
                    className="absolute -translate-x-1/2 -translate-y-1/2"
                    style={{ left: '17%', top: '26%' }}
                  >
                    <button
                      type="button"
                      onClick={returnToLandingHome}
                      className="flex flex-col items-center gap-1 focus:outline-none"
                    >
                      <span
                        className={`w-10 h-10 rounded-full border-2 flex items-center justify-center shadow-[0_0_16px_rgba(45,212,191,0.45)] ${
                          isHome
                            ? 'bg-[#2DD4BF] text-[#090E14] border-white'
                            : 'bg-[#090E14]/90 text-[#2DD4BF] border-[#2DD4BF]'
                        }`}
                      >
                        <MapPin className="w-4 h-4" />
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-lg border font-mono text-[9px] font-extrabold uppercase whitespace-nowrap ${
                          isHome
                            ? 'bg-[#2DD4BF] text-[#090E14] border-white/80'
                            : 'bg-[#090E14]/90 text-white border-[#2DD4BF]/60'
                        }`}
                      >
                        01 · Home
                      </span>
                    </button>
                  </div>

                  {/* MOBILE PIN 2: GAMES DROPDOWN (51%, 19%) */}
                  <div
                    className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
                    style={{ left: '51%', top: '19%' }}
                  >
                    <button
                      type="button"
                      aria-expanded={navMenuOpen}
                      onClick={() => {
                        playDetentTick();
                        setNavMenuOpen((prev) => !prev);
                      }}
                      className="flex flex-col items-center gap-1 focus:outline-none"
                    >
                      <span
                        className={`w-10 h-10 rounded-full border-2 flex items-center justify-center shadow-[0_0_16px_rgba(45,212,191,0.45)] ${
                          navMenuOpen || activeSubPage
                            ? 'bg-[#2DD4BF] text-[#090E14] border-white'
                            : 'bg-[#090E14]/90 text-[#2DD4BF] border-[#2DD4BF]'
                        }`}
                      >
                        <Compass className="w-4 h-4" />
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-lg border font-mono text-[9px] font-extrabold uppercase flex items-center gap-0.5 whitespace-nowrap ${
                          navMenuOpen || activeSubPage
                            ? 'bg-[#2DD4BF] text-[#090E14] border-white/80'
                            : 'bg-[#090E14]/90 text-white border-[#2DD4BF]/60'
                        }`}
                      >
                        <span>02 · Games</span>
                        <ChevronDown
                          className={`w-2.5 h-2.5 transition-transform ${
                            navMenuOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </span>
                    </button>
                  </div>

                  {/* MOBILE PIN 3: FEATURES (84%, 32%) */}
                  <div
                    className="absolute -translate-x-1/2 -translate-y-1/2"
                    style={{ left: '84%', top: '32%' }}
                  >
                    <button
                      type="button"
                      onClick={openFeaturesPage}
                      className="flex flex-col items-center gap-1 focus:outline-none"
                    >
                      <span
                        className={`w-10 h-10 rounded-full border-2 flex items-center justify-center shadow-[0_0_16px_rgba(45,212,191,0.45)] ${
                          isFeaturesPage
                            ? 'bg-[#2DD4BF] text-[#090E14] border-white'
                            : 'bg-[#090E14]/90 text-[#2DD4BF] border-[#2DD4BF]'
                        }`}
                      >
                        <Sparkles className="w-4 h-4" />
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-lg border font-mono text-[9px] font-extrabold uppercase whitespace-nowrap ${
                          isFeaturesPage
                            ? 'bg-[#2DD4BF] text-[#090E14] border-white/80'
                            : 'bg-[#090E14]/90 text-white border-[#2DD4BF]/60'
                        }`}
                      >
                        03 · Features
                      </span>
                    </button>
                  </div>

                  {/* MOBILE PIN 4: SQUAD ROLES (26%, 70%) */}
                  <div
                    className="absolute -translate-x-1/2 -translate-y-1/2"
                    style={{ left: '26%', top: '70%' }}
                  >
                    <button
                      type="button"
                      onClick={openRolesPage}
                      className="flex flex-col items-center gap-1 focus:outline-none"
                    >
                      <span
                        className={`w-10 h-10 rounded-full border-2 flex items-center justify-center shadow-[0_0_16px_rgba(45,212,191,0.45)] ${
                          isRolesPage
                            ? 'bg-[#2DD4BF] text-[#090E14] border-white'
                            : 'bg-[#090E14]/90 text-[#2DD4BF] border-[#2DD4BF]'
                        }`}
                      >
                        <Users className="w-4 h-4" />
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-lg border font-mono text-[9px] font-extrabold uppercase whitespace-nowrap ${
                          isRolesPage
                            ? 'bg-[#2DD4BF] text-[#090E14] border-white/80'
                            : 'bg-[#090E14]/90 text-white border-[#2DD4BF]/60'
                        }`}
                      >
                        04 · Roles
                      </span>
                    </button>
                  </div>

                  {/* MOBILE PIN 5: LOG IN (74%, 72%) */}
                  <div
                    className="absolute -translate-x-1/2 -translate-y-1/2"
                    style={{ left: '74%', top: '72%' }}
                  >
                    <button
                      type="button"
                      onClick={handleLogin}
                      className="flex flex-col items-center gap-1 focus:outline-none"
                    >
                      <span className="w-10 h-10 rounded-full bg-[#090E14]/90 text-[#2DD4BF] border-2 border-[#2DD4BF] flex items-center justify-center shadow-[0_0_16px_rgba(45,212,191,0.45)]">
                        <LogIn className="w-4 h-4" />
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-[#090E14]/90 border border-[#2DD4BF]/60 font-mono text-[9px] font-extrabold uppercase text-white whitespace-nowrap">
                        {inviteSessionCode ? '05 · Join' : '05 · Log In'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Mobile Branching Sub-Route Markers Breaking Off from Games Pin */}
                {navMenuOpen && (
                  <div
                    role="menu"
                    aria-label="Mobile Game Types Sub-Route Markers"
                    className="relative pt-5 pb-1"
                  >
                    <svg
                      viewBox="0 0 300 32"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute top-0 left-0 w-full h-8"
                      aria-hidden="true"
                    >
                      <path
                        d="M 150 0 C 115 14, 78 16, 50 32"
                        fill="none"
                        stroke="#2DD4BF"
                        strokeWidth="2"
                        strokeDasharray="4 4"
                        opacity="0.9"
                      />
                      <path
                        d="M 150 0 L 150 32"
                        fill="none"
                        stroke="#2DD4BF"
                        strokeWidth="2"
                        strokeDasharray="4 4"
                        opacity="0.9"
                      />
                      <path
                        d="M 150 0 C 185 14, 222 16, 250 32"
                        fill="none"
                        stroke="#2DD4BF"
                        strokeWidth="2"
                        strokeDasharray="4 4"
                        opacity="0.9"
                      />
                    </svg>

                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { gt: GAME_TYPES[0], label: '2A · Mystery' },
                        { gt: GAME_TYPES[1], label: '2B · Adventures' },
                        { gt: GAME_TYPES[2], label: '2C · Multi-Team' },
                      ].map(({ gt, label }) => {
                        const isCurrent = activeSubPage === gt.id;
                        return (
                          <button
                            key={gt.id}
                            type="button"
                            role="menuitem"
                            onClick={() => openGameTypePage(gt.id)}
                            className="flex flex-col items-center gap-1 py-1"
                          >
                            <span
                              className={`w-9 h-9 rounded-full border-2 flex items-center justify-center shadow-md ${
                                isCurrent
                                  ? 'bg-[#2DD4BF] text-[#090E14] border-white'
                                  : 'bg-[#090E14]/95 text-[#2DD4BF] border-[#2DD4BF]'
                              }`}
                            >
                              {gt.icon}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded border font-mono text-[9px] font-extrabold uppercase whitespace-nowrap ${
                                isCurrent
                                  ? 'bg-[#2DD4BF] text-[#090E14] border-white/80'
                                  : 'bg-[#090E14]/95 text-white border-[#2DD4BF]/70'
                              }`}
                            >
                              {label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </nav>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SUB-PAGE VIEW: DEDICATED GAME TYPE PAGE
         ==================================================================== */}
      {activeSubPage && subPageCategoryInfo && subPageMarketing ? (
        <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-8 pb-16">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <button
              type="button"
              onClick={returnToLandingHome}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#111A24] border border-[#2D4255] hover:border-[#2DD4BF] font-mono text-xs font-bold text-slate-200 hover:text-white transition"
            >
              <ArrowLeft className="w-4 h-4 text-[#2DD4BF]" />
              <span>Back to Landing Page</span>
            </button>

            <div className="flex flex-wrap items-center gap-1.5">
              {GAME_TYPES.map((gt) => {
                const active = gt.id === activeSubPage;
                return (
                  <button
                    key={gt.id}
                    type="button"
                    onClick={() => openGameTypePage(gt.id)}
                    style={{
                      borderColor: active ? gt.accent : undefined,
                      color: active ? gt.accent : undefined,
                      backgroundColor: active ? `${gt.accent}18` : undefined,
                    }}
                    className={`px-3 py-1.5 rounded-xl border font-mono text-[11px] font-extrabold transition ${
                      active
                        ? ''
                        : 'bg-[#111A24] border-[#2D4255] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {gt.name}
                  </button>
                );
              })}
            </div>
          </div>

          <section
            className="rounded-3xl bg-gradient-to-br from-[#13202D] via-[#111A24] to-[#0B1118] border-2 p-6 sm:p-10 mb-8 shadow-2xl shadow-black/50"
            style={{ borderColor: `${subPageCategoryInfo.accent}70` }}
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7">
                <div
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#090E14] border font-mono text-[11px] font-extrabold uppercase tracking-wider"
                  style={{
                    borderColor: `${subPageCategoryInfo.accent}60`,
                    color: subPageCategoryInfo.accent,
                  }}
                >
                  {subPageCategoryInfo.icon}
                  <span>GAME TYPE // {subPageCategoryInfo.badge}</span>
                </div>

                <h1 className="mt-4 text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-[1.06]">
                  {subPageMarketing.name}
                </h1>
                <p
                  className="mt-2 text-base sm:text-lg font-extrabold"
                  style={{ color: subPageCategoryInfo.accent }}
                >
                  {subPageMarketing.headline}
                </p>
                <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                  {subPageMarketing.summary}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleLogin}
                    className="touch-target h-13 px-7 py-3 rounded-2xl bg-[#2DD4BF] hover:bg-[#5EEAD4] text-[#090E14] font-extrabold text-sm uppercase tracking-wider flex items-center gap-2 shadow-xl shadow-[#2DD4BF]/25 active:scale-[0.98] transition"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Log In to Play {subPageMarketing.name}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-400">
                    <Lock className="w-3.5 h-3.5 text-[#FBBF24]" />
                    Log in required to launch games
                  </span>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-2xl bg-[#090E14]/90 border border-[#2D4255] p-5 space-y-4">
                <div>
                  <div className="font-mono text-[10px] font-extrabold uppercase tracking-widest text-slate-400 mb-2">
                    WHAT YOU’LL EXPERIENCE
                  </div>
                  <ul className="space-y-2">
                    {subPageMarketing.whatYouDo.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-sm text-slate-200"
                      >
                        <CheckCircle2
                          className="w-4 h-4 shrink-0 mt-0.5"
                          style={{ color: subPageCategoryInfo.accent }}
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#2D4255]/70">
                  <div className="rounded-xl bg-[#111A24] border border-[#2D4255] p-3">
                    <div className="font-mono text-[10px] font-bold uppercase text-slate-400">
                      Perfect For
                    </div>
                    <div className="text-xs text-slate-200 mt-1 leading-snug">
                      {subPageMarketing.perfectFor}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#111A24] border border-[#2D4255] p-3">
                    <div className="font-mono text-[10px] font-bold uppercase text-slate-400">
                      Group Vibe
                    </div>
                    <div className="text-xs text-slate-200 mt-1 leading-snug">
                      {subPageMarketing.groupVibe}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <GameRulebookSheet key={activeSubPage} category={activeSubPage} />

          <section className="rounded-3xl bg-[#111A24]/90 border border-[#2D4255] p-5 sm:p-7">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
              <div>
                <div
                  className="font-mono text-xs font-extrabold uppercase tracking-widest"
                  style={{ color: subPageCategoryInfo.accent }}
                >
                  GAMES INCLUDED IN {subPageMarketing.name.toUpperCase()}
                </div>
                <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  Preview All {subPageModes.length} Titles
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-slate-400">
                  Click any title below to read its full story preview. Log in to start
                  playing with your squad.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {subPageModes.map((mode) => {
                const trail = TRAILS[mode];
                const meta = MODE_META[mode];
                const cap = MODE_CAPABILITIES[mode];
                const accent = trail.accentHex ?? subPageCategoryInfo.accent;
                const isInspected = activePreviewMode === mode;

                return (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={isInspected}
                    onClick={() => handleInspectGame(mode)}
                    style={{
                      borderColor: isInspected ? accent : undefined,
                      boxShadow: isInspected
                        ? `0 16px 34px -14px ${accent}55`
                        : undefined,
                    }}
                    className={`group touch-target relative min-h-[220px] text-left rounded-2xl overflow-hidden border-2 transition-all duration-300 flex flex-col justify-between p-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                      isInspected
                        ? '-translate-y-0.5 bg-[#0A0F15]'
                        : 'border-[#2D4255]/80 hover:border-slate-400/70 bg-[#0F161D]'
                    }`}
                  >
                    <img
                      src={trail.coverImage}
                      alt={trail.title}
                      loading="lazy"
                      className={`absolute inset-0 w-full h-full object-cover transition-transform duration-700 ${
                        isInspected
                          ? 'scale-105 opacity-60'
                          : 'opacity-40 group-hover:scale-105 group-hover:opacity-55'
                      }`}
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#090E14] via-[#090E14]/70 to-[#090E14]/35"
                    />

                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <span
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#090E14]/85 border font-mono text-[10px] font-extrabold uppercase tracking-wider"
                        style={{ borderColor: `${accent}70`, color: accent }}
                      >
                        {meta.icon}
                        <span>{meta.vibe}</span>
                      </span>
                      <span className="font-mono text-[10px] font-bold text-slate-200 bg-[#090E14]/80 px-2 py-1 rounded-md border border-white/10">
                        {cap.teamLabel}
                      </span>
                    </div>

                    <div className="relative z-10 mt-7">
                      <div className="font-mono text-[10px] uppercase tracking-widest text-slate-300">
                        {meta.shortLabel}
                      </div>
                      <h3 className="mt-0.5 text-lg font-extrabold text-white tracking-tight">
                        {trail.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-300 line-clamp-2">
                        {trail.subtitle}
                      </p>
                      <div className="mt-3 flex items-center justify-between font-mono text-[10px] font-bold">
                        <span className="text-slate-400">
                          Scales with Duration &amp; Distance
                        </span>
                        <span style={{ color: accent }}>
                          {isInspected ? 'VIEWING DETAILS' : 'PREVIEW →'}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div
              className="mt-6 rounded-2xl bg-[#090E14] border-2 p-5 sm:p-6 transition-all duration-300"
              style={{ borderColor: `${previewAccent}75` }}
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                <div className="lg:col-span-8">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-extrabold uppercase tracking-wider">
                    <span
                      className="px-2.5 py-1 rounded-lg bg-[#111A24] border"
                      style={{
                        borderColor: `${previewAccent}70`,
                        color: previewAccent,
                      }}
                    >
                      STORY PREVIEW // {previewTrail.caseCode}
                    </span>
                    <span className="text-slate-400">{previewTrail.districtName}</span>
                    <span className="text-slate-500">·</span>
                    <span className="text-slate-300">{previewCap.teamLabel}</span>
                  </div>

                  <h3 className="mt-2.5 text-2xl font-extrabold text-white tracking-tight">
                    {previewTrail.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                    {previewTrail.briefing}
                  </p>
                </div>

                <div className="lg:col-span-4 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={handleLogin}
                    className="touch-target h-14 px-6 rounded-2xl bg-[#2DD4BF] hover:bg-[#5EEAD4] text-[#090E14] font-extrabold text-sm uppercase tracking-wider flex items-center justify-center gap-2 active:scale-[0.98] transition shadow-xl shadow-[#2DD4BF]/25"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Log In to Play Games</span>
                  </button>
                  <p className="text-center font-mono text-[10px] text-slate-400">
                    Sign in to Field HQ to launch this game with your squad
                  </p>
                </div>
              </div>
            </div>
          </section>
        </main>
      ) : isFeaturesPage ? (
        /* ====================================================================
           SUB-PAGE VIEW: PLATFORM FEATURES
           ==================================================================== */
        <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-8 pb-16">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <button
              type="button"
              onClick={returnToLandingHome}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#111A24] border border-[#2D4255] hover:border-[#2DD4BF] font-mono text-xs font-bold text-slate-200 hover:text-white transition"
            >
              <ArrowLeft className="w-4 h-4 text-[#2DD4BF]" />
              <span>Back to Landing Page</span>
            </button>

            <button
              type="button"
              onClick={handleLogin}
              className="touch-target px-5 py-2 rounded-xl bg-[#2DD4BF] hover:bg-[#5EEAD4] text-[#090E14] font-mono text-xs font-extrabold uppercase tracking-wider flex items-center gap-2 transition shadow-lg shadow-[#2DD4BF]/20"
            >
              <LogIn className="w-4 h-4" />
              <span>Log In to Access Games</span>
            </button>
          </div>

          <section className="max-w-2xl mb-8">
            <div className="font-mono text-xs font-extrabold uppercase tracking-widest text-[#2DD4BF]">
              PLATFORM FEATURES
            </div>
            <h1 className="mt-2 text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-[1.06]">
              Built for Real Streets, Real Glare, and Real Squads.
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
              Every detail of Digital Mystery Trail is engineered to keep outdoor groups
              immersed—from Director Mode Journey Movies to drift-safe GPS geofencing and
              offline caching.
            </p>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {PRODUCT_FEATURES.map((feat) => (
              <div
                key={feat.title}
                className={`rounded-2xl overflow-hidden flex flex-col justify-between transition border ${
                  feat.featured
                    ? 'bg-gradient-to-br from-[#142330] to-[#111A24] border-[#2DD4BF]/80 shadow-[0_12px_32px_-12px_rgba(45,212,191,0.35)]'
                    : 'bg-[#111A24] border-[#2D4255] hover:border-[#2DD4BF]/60'
                }`}
              >
                {/* Feature Artwork or Placeholder Slot Above Content */}
                <div className="relative h-44 w-full bg-[#090E14] border-b border-[#2D4255]/80 overflow-hidden">
                  {feat.imageSrc ? (
                    <>
                      <img
                        src={feat.imageSrc}
                        alt={feat.title}
                        className="w-full h-full object-cover object-center"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#111A24] via-transparent to-transparent opacity-60"
                      />
                    </>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-4 text-center border-2 border-dashed border-[#2D4255]/70 bg-[radial-gradient(circle_at_center,rgba(45,212,191,0.06)_0%,transparent_70%)]">
                      <div className="w-10 h-10 rounded-xl bg-[#111A24] border border-[#2DD4BF]/40 flex items-center justify-center text-[#2DD4BF]">
                        <ImageIcon className="w-5 h-5" />
                      </div>
                      <div className="font-mono text-[10px] font-extrabold uppercase tracking-widest text-slate-300">
                        Image Placeholder
                      </div>
                      <div className="font-mono text-[10px] text-slate-500 break-all">
                        {feat.placeholderPath}
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                          feat.featured
                            ? 'bg-[#2DD4BF] text-[#090E14] border-[#2DD4BF]'
                            : 'bg-[#090E14] text-[#2DD4BF] border-[#2DD4BF]/50'
                        }`}
                      >
                        {feat.icon}
                      </div>
                      <span
                        className={`font-mono text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                          feat.tag.startsWith('NEW')
                            ? 'bg-[#2DD4BF]/15 text-[#2DD4BF] border border-[#2DD4BF]/40'
                            : 'text-slate-400'
                        }`}
                      >
                        {feat.tag}
                      </span>
                    </div>
                    <h2 className="mt-4 text-lg font-extrabold text-white">
                      {feat.title}
                    </h2>
                    <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                      {feat.description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </section>

          <div className="mt-10 rounded-3xl bg-[#111A24] border-2 border-[#2DD4BF]/50 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                Ready to experience it on the street?
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                Log in to Field HQ to explore all 12 games and configure your squad.
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogin}
              className="touch-target w-full sm:w-auto h-13 px-7 py-3 rounded-2xl bg-[#2DD4BF] hover:bg-[#5EEAD4] text-[#090E14] font-extrabold text-sm uppercase tracking-wider flex items-center justify-center gap-2 shrink-0 transition shadow-xl shadow-[#2DD4BF]/25"
            >
              <LogIn className="w-4 h-4" />
              <span>Log In Now</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </main>
      ) : isRolesPage ? (
        /* ====================================================================
           SUB-PAGE VIEW: SQUAD ROLES & TEAMWORK
           ==================================================================== */
        <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-8 pb-16">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <button
              type="button"
              onClick={returnToLandingHome}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#111A24] border border-[#2D4255] hover:border-[#2DD4BF] font-mono text-xs font-bold text-slate-200 hover:text-white transition"
            >
              <ArrowLeft className="w-4 h-4 text-[#2DD4BF]" />
              <span>Back to Landing Page</span>
            </button>

            <button
              type="button"
              onClick={handleLogin}
              className="touch-target px-5 py-2 rounded-xl bg-[#2DD4BF] hover:bg-[#5EEAD4] text-[#090E14] font-mono text-xs font-extrabold uppercase tracking-wider flex items-center gap-2 transition shadow-lg shadow-[#2DD4BF]/20"
            >
              <LogIn className="w-4 h-4" />
              <span>Log In to Pick Your Role</span>
            </button>
          </div>

          <section className="max-w-2xl mb-8">
            <div className="font-mono text-xs font-extrabold uppercase tracking-widest text-[#2DD4BF]">
              TEAMWORK &amp; SQUAD ROLES
            </div>
            <h1 className="mt-2 text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-[1.06]">
              Play Solo or Split Roles Across Your Squad.
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
              Once you log in, share a 4-character session code so 2–6 players link up in
              real time. Every clue discovered, suspect eliminated, and field note added
              syncs instantly across every phone.
            </p>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {SQUAD_ROLES.map((item) => (
              <div
                key={item.role}
                className="rounded-2xl bg-[#111A24] border-2 border-[#2D4255] hover:border-[#2DD4BF]/60 p-6 flex flex-col gap-4 transition"
              >
                <div
                  className="w-12 h-12 rounded-xl bg-[#090E14] border flex items-center justify-center"
                  style={{
                    borderColor: `${item.accent}70`,
                    color: item.accent,
                  }}
                >
                  {item.icon}
                </div>
                <div>
                  <h2 className="text-xl font-extrabold text-white">{item.role}</h2>
                  <div
                    className="mt-1 font-mono text-xs font-bold"
                    style={{ color: item.accent }}
                  >
                    {item.tagline}
                  </div>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">{item.perk}</p>
              </div>
            ))}
          </section>

          <div className="mt-10 rounded-3xl bg-[#111A24] border-2 border-[#2DD4BF]/50 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                Assemble your squad in seconds.
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                No app store downloads—just log in, create a squad code, and hit the streets.
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogin}
              className="touch-target w-full sm:w-auto h-13 px-7 py-3 rounded-2xl bg-[#2DD4BF] hover:bg-[#5EEAD4] text-[#090E14] font-extrabold text-sm uppercase tracking-wider flex items-center justify-center gap-2 shrink-0 transition shadow-xl shadow-[#2DD4BF]/25"
            >
              <LogIn className="w-4 h-4" />
              <span>Log In to Deploy Squad</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </main>
      ) : (
        /* ====================================================================
           MAIN LANDING PAGE VIEW (CLEAN, FOCUSED HERO + LOG IN GATE)
           ==================================================================== */
        <main className="relative z-10 flex-1">
          <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-14 sm:pb-20">
            {inviteSessionCode && (
              <div className="mb-8 rounded-2xl bg-emerald-950/70 border-2 border-emerald-400/80 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg shadow-emerald-500/10">
                <div className="flex items-center gap-3">
                  <span className="relative flex h-3 w-3 shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-400" />
                  </span>
                  <div className="font-mono text-xs sm:text-sm font-extrabold text-emerald-200">
                    SQUAD INVITE DETECTED · SESSION{' '}
                    <span className="text-white underline decoration-emerald-400 underline-offset-4">
                      {inviteSessionCode}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogin}
                  className="touch-target px-4 py-2 rounded-xl bg-emerald-400 text-[#090E14] font-mono text-xs font-extrabold uppercase tracking-wider hover:bg-emerald-300 transition shrink-0"
                >
                  Log In to Join Squad →
                </button>
              </div>
            )}

            <div className="max-w-3xl mx-auto flex flex-col items-center text-center">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#111A24] border border-[#2DD4BF]/50 font-mono text-[11px] font-extrabold text-[#2DD4BF] uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-[#2DD4BF] animate-pulse" />
                <span>3 Game Types · 12 Outdoor Mixed-Reality Experiences</span>
              </div>

              <h1 className="mt-5 text-4xl sm:text-5xl lg:text-[3.75rem] font-extrabold tracking-tight text-white leading-[1.04]">
                The City Is the{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#2DD4BF] via-[#5EEAD4] to-[#FBBF24]">
                  Game Board.
                </span>
                <br />
                Your Phone Is the Scanner.
              </h1>

              <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
                Turn real city streets into unforgettable outdoor adventures. Use the
                interactive map above to explore our Game Types, Platform Features, and
                Squad Roles—or log in now to launch your first mission.
              </p>

              <div className="mt-7 w-full sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleLogin}
                  className="group touch-target h-14 px-8 rounded-2xl bg-[#2DD4BF] text-[#090E14] font-extrabold text-sm sm:text-base uppercase tracking-wider flex items-center justify-center gap-2.5 shadow-[0_12px_36px_-6px_rgba(45,212,191,0.45)] hover:bg-[#5EEAD4] active:scale-[0.98] transition"
                >
                  <LogIn className="w-5 h-5" />
                  <span>
                    {inviteSessionCode
                      ? `Log In & Join ${inviteSessionCode}`
                      : 'Log In to Access Games'}
                  </span>
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>

                <button
                  type="button"
                  onClick={() => openGameTypePage('mystery')}
                  className="touch-target h-14 px-6 rounded-2xl bg-[#111A24] border-2 border-[#2D4255] hover:border-[#2DD4BF]/70 text-slate-100 font-extrabold text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition"
                >
                  <Sparkles className="w-4 h-4 text-[#2DD4BF]" />
                  <span>Explore Game Types</span>
                </button>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 font-mono text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5 text-slate-200">
                  <ShieldCheck className="w-4 h-4 text-[#2DD4BF]" />
                  Zero-install browser PWA
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-200">
                  <WifiOff className="w-3.5 h-3.5 text-[#2DD4BF]" />
                  Works offline in dead zones
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <Clapperboard className="w-3.5 h-3.5 text-[#2DD4BF]" />
                  Director Mode Journey Movies
                </span>
              </div>
            </div>

            <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                {
                  value: '3 Types',
                  label: '12 Outdoor Games',
                  sub: 'Mystery, AR & Multi-Team',
                },
                {
                  value: '0 MB',
                  label: 'App Store Install',
                  sub: 'Runs straight in browser',
                },
                {
                  value: '15m + 12m',
                  label: 'Drift-Safe Geofence',
                  sub: 'Urban-canyon resilient',
                },
                {
                  value: '100%',
                  label: 'Offline PWA Cache',
                  sub: 'Survives signal dead zones',
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl bg-[#111A24] border border-[#2D4255] p-4 text-center"
                >
                  <div className="font-mono text-2xl sm:text-3xl font-extrabold text-[#2DD4BF]">
                    {stat.value}
                  </div>
                  <div className="mt-1 text-xs sm:text-sm font-extrabold text-white">
                    {stat.label}
                  </div>
                  <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                    {stat.sub}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </main>
      )}

      {/* Footer */}
      <footer className="relative z-10 border-t border-[#2D4255]/70 bg-[#090E14] py-6 px-4 text-center safe-bottom">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 font-mono text-[11px] text-slate-400">
          <span>DIGITAL MYSTERY TRAIL · OUTDOOR MIXED-REALITY PWA</span>
          <span className="text-slate-500">
            HIGH-CONTRAST SUNLIGHT UI · ZERO-INSTALL · OFFLINE CAPABLE
          </span>
        </div>
      </footer>
    </div>
  );
};
