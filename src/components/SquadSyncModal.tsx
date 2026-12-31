import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  ExternalLink,
  Home,
  LogOut,
  QrCode,
  Send,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import type { Role } from '../types/mystery';

interface SquadSyncModalProps {
  onClose: () => void;
}

const QUICK_PINGS = [
  'At the landmark now!',
  'Found the 4-digit code!',
  'Check the Suspect Board!',
  'GPS drifting — regroup!',
];

export const SquadSyncModal: React.FC<SquadSyncModalProps> = ({ onClose }) => {
  const session = useGameStore((s) => s.session);
  const peers = useGameStore((s) => s.peers);
  const activityLog = useGameStore((s) => s.activityLog);
  const soundEnabled = useGameStore((s) => s.soundEnabled);

  const setRole = useGameStore((s) => s.setRole);
  const setSoundEnabled = useGameStore((s) => s.setSoundEnabled);
  const sendSquadPing = useGameStore((s) => s.sendSquadPing);
  const resetSession = useGameStore((s) => s.resetSession);
  const goHome = useGameStore((s) => s.goHome);

  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const shareUrl =
    session && typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?session=${encodeURIComponent(
          session.sessionId
        )}&mode=${encodeURIComponent(session.narrativeMode)}&diff=${encodeURIComponent(
          session.difficulty
        )}`
      : '';

  useEffect(() => {
    if (!shareUrl) return;
    let cancelled = false;
    QRCode.toDataURL(shareUrl, {
      width: 220,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0F161D',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [shareUrl]);

  if (!session) return null;

  const peerList = Object.values(peers);

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl || session.sessionId);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(session.sessionId);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleOpenSecondSquadTab = () => {
    const nextRole: Role =
      session.selectedRole === 'Navigator'
        ? 'Archivist'
        : session.selectedRole === 'Archivist'
        ? 'Signal Specialist'
        : 'Navigator';
    const url = `${shareUrl}&role=${encodeURIComponent(nextRole)}`;
    window.open(url, '_blank', 'noopener');
  };

  return (
    <div
      className="fixed inset-0 z-[1000] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center safe-inset-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Team Invite QR Code and Settings"
    >
      <div className="w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-3xl bg-[#121922] border border-[#263547] p-4 sm:p-5 shadow-2xl shadow-black/70 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2 border-b border-[#263547] pb-3">
          <div>
            <div className="font-mono text-xs font-bold text-[#2DD4BF] uppercase tracking-wider flex items-center gap-1.5">
              <QrCode className="w-4 h-4" />
              <span>Invite Friends &amp; Team Settings</span>
            </div>
            <h2 className="font-display text-xl font-bold text-white mt-0.5">
              {session.squadName} ·{' '}
              <span className="font-mono text-base text-[#2DD4BF]">{session.sessionId}</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close team modal"
            className="touch-target w-12 h-12 rounded-xl bg-[#0F161D] border border-[#2D4255] text-slate-200 flex items-center justify-center hover:border-[#2DD4BF]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scan QR Code to Join */}
        <div className="rounded-2xl bg-[#0F161D] border border-[#2D4255] p-3.5 flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-slate-300 font-bold">SCAN TO JOIN TEAM</span>
            <span className="text-emerald-300 font-bold">
              ● {peerList.length + 1} PLAYER{peerList.length === 0 ? '' : 'S'} CONNECTED
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4">
            {/* High-Contrast QR Code Frame */}
            <div className="shrink-0 rounded-2xl bg-white p-2.5 shadow-lg border-2 border-[#2DD4BF]/60">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR code to join team ${session.sessionId}`}
                  width={156}
                  height={156}
                  className="w-[156px] h-[156px] block rounded-lg"
                />
              ) : (
                <div className="w-[156px] h-[156px] rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 text-xs font-mono">
                  Generating QR…
                </div>
              )}
            </div>

            {/* Code + Quick Share Instructions */}
            <div className="flex-1 min-w-0 flex flex-col gap-2.5 text-center sm:text-left">
              <p className="text-xs text-slate-300 leading-relaxed">
                Point a friend’s phone camera at this QR code to jump straight into your
                mystery, or share your team code:
              </p>

              <button
                type="button"
                onClick={handleCopyCode}
                className="touch-target px-3 py-2 rounded-xl bg-[#16202A] border-2 border-[#2DD4BF]/60 hover:border-[#2DD4BF] flex items-center justify-between gap-2 transition"
              >
                <span className="font-mono text-lg font-extrabold tracking-widest text-[#2DD4BF]">
                  {session.sessionId}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-200">
                  {copiedCode ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#2DD4BF]" />
                      <span>Copy</span>
                    </>
                  )}
                </span>
              </button>

              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className="touch-target px-3 rounded-xl bg-[#16202A] border border-[#2D4255] hover:border-[#2DD4BF] text-white font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span>Invite Link Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-[#2DD4BF]" />
                      <span>Copy Invite Link</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleOpenSecondSquadTab}
                  className="touch-target px-3 rounded-xl bg-[#2DD4BF] text-[#0F161D] font-extrabold text-xs flex items-center justify-center gap-1.5 hover:bg-[#5EEAD4]"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Test in 2nd Browser Tab</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Connected Peers */}
        <div>
          <div className="font-mono text-[11px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Team Members</span>
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="px-3 py-2 rounded-xl bg-[#0F161D] border border-[#2DD4BF]/50 flex items-center justify-between text-xs">
              <span className="font-bold text-white">{session.squadName} (This Phone)</span>
              <span className="font-mono text-[#2DD4BF] font-bold">{session.selectedRole}</span>
            </div>
            {peerList.map((peer) => (
              <div
                key={peer.peerId}
                className="px-3 py-2 rounded-xl bg-[#0F161D] border border-emerald-500/40 flex items-center justify-between text-xs"
              >
                <span className="font-bold text-emerald-200">{peer.callsign} (Synced)</span>
                <span className="font-mono text-slate-300">
                  {peer.role} · {peer.activeTab.toUpperCase()}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Switch Role On-The-Fly */}
        <div>
          <div className="font-mono text-[11px] font-bold text-slate-400 uppercase mb-2">
            Switch Your Role Anytime
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(['Navigator', 'Archivist', 'Signal Specialist'] as Role[]).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setRole(role)}
                className={`min-h-[44px] px-2 rounded-xl border-2 font-bold text-xs transition ${
                  session.selectedRole === role
                    ? 'bg-[#2DD4BF] text-[#0F161D] border-[#2DD4BF]'
                    : 'bg-[#0F161D] text-slate-200 border-[#2D4255] hover:border-slate-400'
                }`}
              >
                {role}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Team Messages */}
        <div>
          <div className="font-mono text-[11px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1.5">
            <Send className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Quick Team Alerts</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {QUICK_PINGS.map((ping) => (
              <button
                key={ping}
                type="button"
                onClick={() => sendSquadPing(ping)}
                className="min-h-[44px] px-2.5 py-2 rounded-xl bg-[#0F161D] border border-[#2D4255] hover:border-[#2DD4BF] text-left text-xs text-slate-100 font-semibold active:scale-95 transition"
              >
                “{ping}”
              </button>
            ))}
          </div>
        </div>

        {/* Activity Feed */}
        <div>
          <div className="font-mono text-[11px] font-bold text-slate-400 uppercase mb-1.5">
            Team Activity
          </div>
          <div className="max-h-36 overflow-y-auto rounded-xl bg-[#0F161D] border border-[#2D4255] p-2.5 flex flex-col gap-1.5">
            {activityLog.length === 0 ? (
              <span className="text-xs text-slate-500 font-mono">No updates yet.</span>
            ) : (
              activityLog.slice(0, 10).map((entry) => (
                <div key={entry.id} className="text-xs font-mono leading-snug">
                  <span className="text-[#2DD4BF] font-bold">[{entry.actor}]</span>{' '}
                  <span className="text-slate-200">{entry.message}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Audio & Reset Controls */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#2D4255]">
          <button
            type="button"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="touch-target px-3 rounded-xl bg-[#0F161D] border border-[#2D4255] text-slate-200 font-bold text-xs flex items-center gap-2"
          >
            {soundEnabled ? (
              <>
                <Volume2 className="w-4 h-4 text-[#2DD4BF]" />
                <span>Sound: ON</span>
              </>
            ) : (
              <>
                <VolumeX className="w-4 h-4 text-slate-400" />
                <span>Sound: MUTED</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                goHome();
                onClose();
              }}
              className="touch-target px-3 rounded-xl bg-[#0F161D] border border-[#2D4255] hover:border-[#2DD4BF] text-slate-200 font-bold text-xs flex items-center gap-1.5"
            >
              <Home className="w-4 h-4 text-[#2DD4BF]" />
              <span>Home</span>
            </button>
            <button
              type="button"
              onClick={() => {
                resetSession();
                onClose();
              }}
              className="touch-target px-3 rounded-xl bg-rose-500/15 border border-rose-500/60 text-rose-300 font-bold text-xs flex items-center gap-1.5 hover:bg-rose-500/25"
            >
              <LogOut className="w-4 h-4" />
              <span>End Game</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
