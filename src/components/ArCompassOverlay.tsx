import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Camera,
  CameraOff,
  Compass,
  Crosshair,
  Delete,
  Disc,
  LockOpen,
  Sparkles,
} from 'lucide-react';
import { formatCompassCardinal } from '../utils/geo';
import { playDetentTick } from '../utils/tactileFeedback';

interface ArCompassOverlayProps {
  targetBearing: number;
  waypointName: string;
  sectorCode: string;
  digits: string[];
  activeSlot: number;
  onSelectSlot: (idx: number) => void;
  onSetDigit: (idx: number, value: string) => void;
  onClearDigits: () => void;
  onSubmit: () => void;
  onSwitchToRotor: () => void;
  isLockedByGeofence: boolean;
}

export const ArCompassOverlay: React.FC<ArCompassOverlayProps> = ({
  targetBearing,
  waypointName,
  sectorCode,
  digits,
  activeSlot,
  onSelectSlot,
  onSetDigit,
  onClearDigits,
  onSubmit,
  onSwitchToRotor,
  isLockedByGeofence,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const [cameraStatus, setCameraStatus] = useState<
    'initializing' | 'live' | 'denied' | 'simulated'
  >('initializing');
  const [webXrSupported, setWebXrSupported] = useState<boolean>(false);
  const [heading, setHeading] = useState<number>(() => (targetBearing + 28) % 360);
  const [pitch, setPitch] = useState<number>(0);

  const headingRef = useRef(heading);
  const pitchRef = useRef(pitch);
  const alignedRef = useRef(false);
  const dragStartRef = useRef<{ x: number; y: number; startHeading: number; startPitch: number } | null>(
    null
  );

  // Shortest angular delta (-180..180)
  const bearingDelta = ((((targetBearing - heading) % 360) + 540) % 360) - 180;
  const isAligned = Math.abs(bearingDelta) <= 18;

  useEffect(() => {
    headingRef.current = heading;
    pitchRef.current = pitch;
    alignedRef.current = Math.abs(bearingDelta) <= 18;
  }, [heading, pitch, bearingDelta]);

  // Detect WebXR capability cleanly
  useEffect(() => {
    let mounted = true;
    const nav = navigator as Navigator & {
      xr?: { isSessionSupported?: (mode: string) => Promise<boolean> };
    };
    if (nav.xr?.isSessionSupported) {
      nav.xr
        .isSessionSupported('immersive-ar')
        .then((ok) => {
          if (mounted) setWebXrSupported(Boolean(ok));
        })
        .catch(() => {
          if (mounted) setWebXrSupported(false);
        });
    }
    return () => {
      mounted = false;
    };
  }, []);

  // Request Rear HTML5 Camera feed with graceful fallback
  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;

    async function startCamera() {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setCameraStatus('simulated');
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraStatus('live');
      } catch {
        if (!cancelled) {
          setCameraStatus('denied');
        }
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  // Listen to DeviceOrientation compass on mobile devices
  useEffect(() => {
    const handleOrientation = (ev: DeviceOrientationEvent) => {
      const webkitHeading = (ev as DeviceOrientationEvent & { webkitCompassHeading?: number })
        .webkitCompassHeading;
      if (typeof webkitHeading === 'number' && Number.isFinite(webkitHeading)) {
        setHeading(Math.round(webkitHeading) % 360);
      } else if (typeof ev.alpha === 'number' && Number.isFinite(ev.alpha)) {
        setHeading(Math.round((360 - ev.alpha) % 360));
      }
      if (typeof ev.beta === 'number' && Number.isFinite(ev.beta)) {
        setPitch(Math.max(-35, Math.min(35, (ev.beta - 65) * 0.5)));
      }
    };

    window.addEventListener('deviceorientation', handleOrientation);
    return () => window.removeEventListener('deviceorientation', handleOrientation);
  }, []);

  // Three.js WebGL 3D Compass Reticle Overlay
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(host.clientWidth || 360, host.clientHeight || 280);
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      52,
      (host.clientWidth || 360) / Math.max(1, host.clientHeight || 280),
      0.1,
      100
    );
    camera.position.z = 5.2;

    const reticleGroup = new THREE.Group();
    scene.add(reticleGroup);

    const cyanMat = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      wireframe: false,
      transparent: true,
      opacity: 0.9,
    });
    const softMat = new THREE.MeshBasicMaterial({
      color: 0x5eead4,
      transparent: true,
      opacity: 0.45,
    });
    const beaconMat = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      wireframe: true,
      transparent: true,
      opacity: 0.95,
    });

    // Outer Azimuth Gyroscope Ring
    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.65, 0.028, 12, 64),
      cyanMat
    );
    reticleGroup.add(outerRing);

    // Inner Vernier Ring
    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.12, 0.02, 10, 48),
      softMat
    );
    reticleGroup.add(innerRing);

    // Cardinal Crosshair Brackets
    const tickGeom = new THREE.BoxGeometry(0.05, 0.34, 0.02);
    [0, 90, 180, 270].forEach((deg) => {
      const tick = new THREE.Mesh(tickGeom, cyanMat);
      const rad = (deg * Math.PI) / 180;
      tick.position.set(Math.sin(rad) * 1.65, Math.cos(rad) * 1.65, 0);
      tick.rotation.z = -rad;
      reticleGroup.add(tick);
    });

    // Floating 3D Waypoint Monument Lock-On Beacon
    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), beaconMat);
    reticleGroup.add(beacon);

    // Resize observer
    const handleResize = () => {
      if (!host || !renderer) return;
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObs =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    resizeObs?.observe(host);

    let animId = 0;
    const clock = new THREE.Clock();

    const renderLoop = () => {
      animId = requestAnimationFrame(renderLoop);
      const t = clock.getElapsedTime();

      const deltaDeg =
        ((((targetBearing - headingRef.current) % 360) + 540) % 360) - 180;
      const clampedOffset = Math.max(-1.8, Math.min(1.8, (deltaDeg / 45) * 1.4));

      // Shift floating 3D target beacon horizontally according to real azimuth error
      beacon.position.x += (clampedOffset - beacon.position.x) * 0.14;
      beacon.position.y += ((pitchRef.current / 35) * 0.55 - beacon.position.y) * 0.12;
      beacon.rotation.y = t * (alignedRef.current ? 2.4 : 0.9);
      beacon.rotation.x = Math.sin(t * 1.3) * 0.25;

      outerRing.rotation.z = -(headingRef.current * Math.PI) / 180;
      innerRing.rotation.z = t * 0.35;
      reticleGroup.rotation.x = (pitchRef.current * Math.PI) / 180 * 0.35;

      const lockColor = alignedRef.current ? 0x34d399 : 0x2dd4bf;
      cyanMat.color.setHex(lockColor);
      beaconMat.color.setHex(lockColor);

      const pulseScale = alignedRef.current ? 1 + Math.sin(t * 6) * 0.08 : 1;
      beacon.scale.setScalar(pulseScale);

      renderer?.render(scene, camera);
    };

    renderLoop();

    return () => {
      cancelAnimationFrame(animId);
      resizeObs?.disconnect();
      renderer?.dispose();
      cyanMat.dispose();
      softMat.dispose();
      beaconMat.dispose();
    };
  }, [targetBearing]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      startHeading: heading,
      startPitch: pitch,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    const nextHeading = (((dragStartRef.current.startHeading - dx * 0.35) % 360) + 360) % 360;
    const nextPitch = Math.max(-30, Math.min(30, dragStartRef.current.startPitch + dy * 0.15));
    setHeading(Math.round(nextHeading));
    setPitch(nextPitch);
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
  };

  const handleKeypadDigit = (num: string) => {
    playDetentTick();
    onSetDigit(activeSlot, num);
    if (activeSlot < 3) {
      onSelectSlot(activeSlot + 1);
    }
  };

  const handleAlignToMonument = () => {
    playDetentTick();
    setHeading(targetBearing);
    setPitch(0);
  };

  const isCodeComplete = digits.every((d) => d !== '');

  return (
    <div className="flex flex-col gap-3">
      {/* AR Camera + Three.js Viewport */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative w-full h-[270px] sm:h-[310px] rounded-2xl overflow-hidden border-2 border-[#2DD4BF]/70 bg-[#080E14] select-none touch-none shadow-2xl"
      >
        {/* Live Camera Video Feed */}
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={`absolute inset-0 w-full h-full object-cover transition-opacity ${
            cameraStatus === 'live' ? 'opacity-80' : 'opacity-0'
          }`}
        />

        {/* Synthetic Tactical Optical Grid Fallback when camera unavailable/denied */}
        {cameraStatus !== 'live' && (
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,#173245_0%,#0B131B_68%,#060A0E_100%)]">
            <div
              className="absolute inset-0 opacity-25"
              style={{
                backgroundImage:
                  'linear-gradient(to right, #2DD4BF 1px, transparent 1px), linear-gradient(to bottom, #2DD4BF 1px, transparent 1px)',
                backgroundSize: '32px 32px',
              }}
            />
            <div className="absolute inset-x-0 h-16 bg-gradient-to-b from-[#2DD4BF]/15 to-transparent animate-scanline pointer-events-none" />
          </div>
        )}

        {/* Three.js Transparent 3D Compass Reticle Canvas */}
        <div
          ref={canvasHostRef}
          className="absolute inset-0 pointer-events-none z-10"
          aria-hidden="true"
        />

        {/* Top AR Telemetry Bar */}
        <div className="absolute top-2.5 left-2.5 right-2.5 z-20 flex items-center justify-between gap-2 pointer-events-none">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0F161D]/85 border border-[#2DD4BF]/50 font-mono text-[11px] font-bold text-[#2DD4BF]">
            {cameraStatus === 'live' ? (
              <>
                <Camera className="w-3.5 h-3.5" />
                <span>{webXrSupported ? 'WEBXR + CAM LIVE' : 'AR CAM OVERLAY'}</span>
              </>
            ) : (
              <>
                <CameraOff className="w-3.5 h-3.5 text-amber-300" />
                <span className="text-amber-200">OPTICAL SIM OVERLAY</span>
              </>
            )}
          </div>

          <div className="px-2.5 py-1 rounded-lg bg-[#0F161D]/85 border border-[#2D4255] font-mono text-[11px] font-extrabold text-white">
            HDG {String(heading).padStart(3, '0')}° {formatCompassCardinal(heading)} · TGT{' '}
            {String(targetBearing).padStart(3, '0')}°
          </div>
        </div>

        {/* Center Alignment Readout */}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 z-20 flex items-end justify-between gap-2">
          <div className="bg-[#0F161D]/88 border border-[#2D4255] rounded-xl px-3 py-2 backdrop-blur-sm">
            <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {sectorCode}
            </div>
            <div className="text-xs sm:text-sm font-bold text-white leading-tight">
              {waypointName}
            </div>
            <div
              className={`mt-0.5 font-mono text-[11px] font-extrabold ${
                isAligned ? 'text-emerald-300' : 'text-amber-300'
              }`}
            >
              {isAligned
                ? '● RETICLE LOCKED ON MONUMENT'
                : bearingDelta > 0
                ? `PAN RIGHT +${Math.round(bearingDelta)}° TO LOCK`
                : `PAN LEFT ${Math.round(bearingDelta)}° TO LOCK`}
            </div>
          </div>

          <button
            type="button"
            onClick={handleAlignToMonument}
            className="touch-target px-3 py-2 rounded-xl bg-[#0F161D]/90 border-2 border-[#2DD4BF] text-[#2DD4BF] font-mono text-xs font-extrabold flex items-center gap-1.5 hover:bg-[#2DD4BF] hover:text-[#0F161D] active:scale-95 transition"
          >
            <Compass className="w-4 h-4" />
            <span>Snap Aim</span>
          </button>
        </div>
      </div>

      {/* Camera Permission Denied Notice with Instant Fallback Switch */}
      {cameraStatus === 'denied' && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-400/70 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-amber-200 font-medium">
            Camera access unavailable — using Three.js Optical Compass Sim, or switch to the
            high-contrast 2D Tactile Rotor.
          </p>
          <button
            type="button"
            onClick={onSwitchToRotor}
            className="min-h-[40px] px-3 rounded-lg bg-amber-400 text-[#0F161D] font-extrabold text-xs uppercase flex items-center gap-1.5"
          >
            <Disc className="w-4 h-4" />
            <span>Use 2D Rotor</span>
          </button>
        </div>
      )}

      {/* AR Integrated 4-Digit Cryptogram HUD Keypad */}
      <div className="rounded-2xl bg-[#16202A] border-2 border-[#2D4255] p-3.5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 font-mono text-xs font-extrabold text-[#2DD4BF] uppercase tracking-wider">
            <Crosshair className="w-4 h-4" />
            <span>AR Dead-Drop Cipher Entry</span>
          </div>
          <span className="font-mono text-[11px] text-slate-400">
            Drag viewfinder to sweep azimuth
          </span>
        </div>

        {/* 4 Digit Slots */}
        <div className="grid grid-cols-4 gap-2.5 mb-3">
          {digits.map((val, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                playDetentTick();
                onSelectSlot(idx);
              }}
              className={`h-14 rounded-xl font-mono text-2xl font-extrabold border-2 transition ${
                activeSlot === idx
                  ? 'bg-[#0F161D] border-[#2DD4BF] text-[#2DD4BF] shadow-[0_0_16px_rgba(45,212,191,0.35)]'
                  : val
                  ? 'bg-[#0F161D] border-slate-500 text-white'
                  : 'bg-[#0F161D]/70 border-[#2D4255] text-slate-500'
              }`}
            >
              {val || '·'}
            </button>
          ))}
        </div>

        {/* High-Contrast 48px+ Tactile Numeric Pad */}
        <div className="grid grid-cols-5 gap-2 mb-3">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((num) => (
            <button
              key={num}
              type="button"
              disabled={isLockedByGeofence}
              onClick={() => handleKeypadDigit(num)}
              className="touch-target h-12 rounded-xl bg-[#0F161D] border-2 border-[#2D4255] hover:border-[#2DD4BF] text-white font-mono text-lg font-extrabold active:bg-[#2DD4BF] active:text-[#0F161D] disabled:opacity-40 transition"
            >
              {num}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClearDigits}
            className="touch-target px-4 rounded-xl bg-[#0F161D] border-2 border-[#2D4255] text-slate-200 font-bold text-xs uppercase flex items-center justify-center gap-1.5 hover:border-rose-400 hover:text-rose-300"
          >
            <Delete className="w-4 h-4" />
            <span>Clear</span>
          </button>
          <button
            type="button"
            disabled={isLockedByGeofence || !isCodeComplete}
            onClick={onSubmit}
            className="flex-1 touch-target rounded-xl bg-[#2DD4BF] text-[#0F161D] font-extrabold text-sm uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-[#5EEAD4] disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.99] transition"
          >
            {isAligned ? <Sparkles className="w-5 h-5" /> : <LockOpen className="w-5 h-5" />}
            <span>Verify AR Cipher</span>
          </button>
        </div>
      </div>
    </div>
  );
};
