import type {
  AccusationResult,
  AppTab,
  GameSession,
  GeoPoint,
  Role,
  SquadPeer,
} from '../types/mystery';

export interface SyncedSquadPayload {
  session: GameSession;
  customOrigin: GeoPoint | null;
  accusation: AccusationResult | null;
  suspectNotes: Record<string, string>;
  updatedAt: number;
}

export type SquadSyncMessage =
  | {
      type: 'STATE_SYNC';
      senderId: string;
      sessionId: string;
      payload: SyncedSquadPayload;
    }
  | {
      type: 'STATE_REQUEST';
      senderId: string;
      sessionId: string;
    }
  | {
      type: 'PEER_HEARTBEAT';
      senderId: string;
      sessionId: string;
      peer: SquadPeer;
    }
  | {
      type: 'TACTICAL_PING';
      senderId: string;
      sessionId: string;
      actor: string;
      text: string;
      timestamp: number;
    };

export type SyncMessageListener = (msg: SquadSyncMessage) => void;

/**
 * Multi-device & multi-tab reactive sync transport using BroadcastChannel,
 * localStorage storage events (cross-tab fallback), and optional WebSocket relay
 * when VITE_WS_SYNC_URL is configured.
 */
export class SquadSyncTransport {
  private channel: BroadcastChannel | null = null;
  private socket: WebSocket | null = null;
  private sessionId: string | null = null;
  private readonly peerId: string;
  private readonly listener: SyncMessageListener;
  private storageHandler: ((event: StorageEvent) => void) | null = null;
  private heartbeatTimer: number | null = null;

  constructor(peerId: string, listener: SyncMessageListener) {
    this.peerId = peerId;
    this.listener = listener;
  }

  getPeerId(): string {
    return this.peerId;
  }

  connect(
    sessionId: string,
    getHeartbeatPeer: () => { callsign: string; role: Role; activeTab: AppTab }
  ): void {
    this.disconnect();
    this.sessionId = sessionId;

    const channelName = `dmt-squad-${sessionId}`;

    if (typeof BroadcastChannel !== 'undefined') {
      try {
        this.channel = new BroadcastChannel(channelName);
        this.channel.onmessage = (event: MessageEvent<SquadSyncMessage>) => {
          const msg = event.data;
          if (!msg || msg.senderId === this.peerId || msg.sessionId !== this.sessionId) {
            return;
          }
          this.listener(msg);
        };
      } catch {
        this.channel = null;
      }
    }

    if (typeof window !== 'undefined') {
      const storageKey = `dmt-sync-packet-${sessionId}`;
      this.storageHandler = (event: StorageEvent) => {
        if (event.key !== storageKey || !event.newValue) return;
        try {
          const msg = JSON.parse(event.newValue) as SquadSyncMessage;
          if (msg.senderId === this.peerId || msg.sessionId !== this.sessionId) return;
          this.listener(msg);
        } catch {
          // Ignore malformed storage frames
        }
      };
      window.addEventListener('storage', this.storageHandler);

      // Optional remote WebSocket relay when configured for cross-device multi-squad ops
      const wsUrl = (import.meta as unknown as { env?: Record<string, string> }).env
        ?.VITE_WS_SYNC_URL;
      if (wsUrl) {
        try {
          const target = `${wsUrl}${wsUrl.includes('?') ? '&' : '?'}session=${encodeURIComponent(
            sessionId
          )}`;
          this.socket = new WebSocket(target);
          this.socket.onmessage = (ev) => {
            try {
              const msg = JSON.parse(String(ev.data)) as SquadSyncMessage;
              if (msg.senderId === this.peerId || msg.sessionId !== this.sessionId) return;
              this.listener(msg);
            } catch {
              // Ignore non-JSON frames
            }
          };
        } catch {
          this.socket = null;
        }
      }

      // Announce presence & request latest squad state
      this.send({
        type: 'STATE_REQUEST',
        senderId: this.peerId,
        sessionId,
      });

      const sendHeartbeat = () => {
        const info = getHeartbeatPeer();
        this.send({
          type: 'PEER_HEARTBEAT',
          senderId: this.peerId,
          sessionId,
          peer: {
            peerId: this.peerId,
            callsign: info.callsign,
            role: info.role,
            activeTab: info.activeTab,
            lastSeen: Date.now(),
          },
        });
      };

      sendHeartbeat();
      this.heartbeatTimer = window.setInterval(sendHeartbeat, 4000);
    }
  }

  send(msg: SquadSyncMessage): void {
    if (this.channel) {
      try {
        this.channel.postMessage(msg);
      } catch {
        // Channel closed
      }
    }

    if (typeof window !== 'undefined' && this.sessionId) {
      try {
        window.localStorage.setItem(
          `dmt-sync-packet-${this.sessionId}`,
          JSON.stringify(msg)
        );
      } catch {
        // Ignore storage quota errors
      }
    }

    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      try {
        this.socket.send(JSON.stringify(msg));
      } catch {
        // Ignore transient socket failure
      }
    }
  }

  disconnect(): void {
    if (this.heartbeatTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.channel) {
      this.channel.close();
      this.channel = null;
    }
    if (this.storageHandler && typeof window !== 'undefined') {
      window.removeEventListener('storage', this.storageHandler);
      this.storageHandler = null;
    }
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    this.sessionId = null;
  }
}

export function saveSharedSessionSnapshot(payload: SyncedSquadPayload): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      `dmt-session-snapshot-${payload.session.sessionId}`,
      JSON.stringify(payload)
    );
  } catch {
    // Ignore storage limits
  }
}

export function loadSharedSessionSnapshot(sessionId: string): SyncedSquadPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`dmt-session-snapshot-${sessionId}`);
    if (!raw) return null;
    return JSON.parse(raw) as SyncedSquadPayload;
  } catch {
    return null;
  }
}
