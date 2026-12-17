import type {
  MultiplayerMatchStartPayload,
  MultiplayerMode,
  MultiplayerPublicRoomSummary,
  MultiplayerRoomState,
} from './types';

export interface MpClientProfile {
  name: string;
  avatarDex: number;
  avatarShiny: boolean;
  teamDexes: [number, number, number];
  teamLevels: [number, number, number];
  teamShinies: [boolean, boolean, boolean];
}

export interface MpListeners {
  onStatusChange?: (connected: boolean) => void;
  onPublicRooms?: (rooms: MultiplayerPublicRoomSummary[]) => void;
  onRoomState?: (room: MultiplayerRoomState | null) => void;
  onError?: (msg: string) => void;
  onMatchStart?: (payload: MultiplayerMatchStartPayload) => void;
  onMatchEnd?: (playerWon: boolean, matchMode: MultiplayerMode) => void;
  onPeerLeft?: (reason: string) => void;
  onBattlePacket?: (type: string, fromSlot: 0 | 1, data: Record<string, unknown>) => void;
}

class MultiplayerClient {
  private ws: WebSocket | null = null;
  private reconnectTimer: number | null = null;
  private listeners: MpListeners = {};
  private profile: MpClientProfile | null = null;
  clientId: string | null = null;
  connected = false;

  setListeners(next: MpListeners) {
    this.listeners = next;
  }

  connect(profile: MpClientProfile) {
    this.profile = profile;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      if (this.ws.readyState === WebSocket.OPEN) {
        this.send({ type: 'profile:update', profile });
      }
      return;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      this.connected = true;
      this.listeners.onStatusChange?.(true);
      if (this.profile) {
        this.send({ type: 'hello', profile: this.profile });
      }
    };

    ws.onmessage = (ev) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
      } catch {
        return;
      }
      const type = typeof msg.type === 'string' ? msg.type : '';
      if (type === 'welcome') {
        this.clientId = typeof msg.clientId === 'string' ? msg.clientId : null;
        if (Array.isArray(msg.rooms)) {
          this.listeners.onPublicRooms?.(msg.rooms as MultiplayerPublicRoomSummary[]);
        }
      } else if (type === 'rooms:list') {
        if (Array.isArray(msg.rooms)) {
          this.listeners.onPublicRooms?.(msg.rooms as MultiplayerPublicRoomSummary[]);
        }
      } else if (type === 'room:state') {
        this.listeners.onRoomState?.((msg.room as MultiplayerRoomState) || null);
      } else if (type === 'room:left') {
        this.listeners.onRoomState?.(null);
        if (Array.isArray(msg.rooms)) {
          this.listeners.onPublicRooms?.(msg.rooms as MultiplayerPublicRoomSummary[]);
        }
      } else if (type === 'room:error') {
        this.listeners.onError?.(typeof msg.message === 'string' ? msg.message : 'Error de sala.');
      } else if (type === 'room:peer_left') {
        this.listeners.onPeerLeft?.(typeof msg.reason === 'string' ? msg.reason : 'El otro jugador salió.');
      } else if (type === 'match:start' && msg.payload) {
        this.listeners.onMatchStart?.(msg.payload as MultiplayerMatchStartPayload);
      } else if (type === 'match:end') {
        const mode: MultiplayerMode = msg.matchMode === 'coop' ? 'coop' : 'pvp';
        this.listeners.onMatchEnd?.(Boolean(msg.playerWon), mode);
      } else if (type.startsWith('battle:')) {
        const fromSlot: 0 | 1 = msg.fromSlot === 1 ? 1 : 0;
        this.listeners.onBattlePacket?.(type, fromSlot, (msg.data as Record<string, unknown>) || {});
      }
    };

    ws.onclose = () => {
      this.connected = false;
      this.ws = null;
      this.listeners.onStatusChange?.(false);
      if (this.reconnectTimer !== null) window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = window.setTimeout(() => {
        if (this.profile) this.connect(this.profile);
      }, 2400);
    };

    ws.onerror = () => {
      // onclose handles reconnect
    };
  }

  updateProfile(profile: MpClientProfile) {
    this.profile = profile;
    this.send({ type: 'profile:update', profile });
  }

  send(payload: Record<string, unknown>) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  refreshRooms() {
    this.send({ type: 'rooms:refresh' });
  }

  createRoom(isPublic: boolean, matchMode: MultiplayerMode) {
    this.send({ type: 'room:create', isPublic, matchMode, profile: this.profile });
  }

  joinRoom(code: string) {
    this.send({ type: 'room:join', code, profile: this.profile });
  }

  quickMatch(matchMode: MultiplayerMode) {
    this.send({ type: 'room:quickmatch', matchMode, profile: this.profile });
  }

  setRoomMode(matchMode: MultiplayerMode) {
    this.send({ type: 'room:set_mode', matchMode });
  }

  toggleReady(ready: boolean) {
    this.send({ type: 'room:ready', ready });
  }

  startMatch() {
    this.send({ type: 'room:start' });
  }

  leaveRoom() {
    this.send({ type: 'room:leave' });
  }

  sendBattlePacket(type: string, data: Record<string, unknown>) {
    this.send({ type, data });
  }

  sendBattleFinish(winnerSlot: 0 | 1 | null, coopWon = false) {
    this.send({ type: 'battle:finish', winnerSlot, coopWon });
  }
}

export const mpClient = new MultiplayerClient();
