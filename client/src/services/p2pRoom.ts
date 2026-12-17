import Peer, { DataConnection } from 'peerjs';
import { ALL_TOKENS, PLAYER_COLORS } from '@shared/boardData';
import { getNextBotAction } from '@shared/botAI';
import { applyAction, createInitialGameState, DEFAULT_RULES } from '@shared/engine';
import {
  ChatMessage,
  EmoteId,
  GameAction,
  GameRules,
  RoomPlayerInfo,
  RoomState,
  TokenId,
} from '@shared/types';

const PEER_PREFIX = 'bghub-mono-';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DEFAULT_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'stun:stun.relay.metered.ca:80' },
];

const DEFAULT_METERED_API_URL =
  'https://bghub.metered.live/api/v1/turn/credentials?apiKey=3eff44e218a21374dbb2d3163ac34aa9653c';
let cachedMeteredServers: { url: string; fetchedAt: number; servers: RTCIceServer[] } | null = null;

async function resolvePeerConfig(): Promise<{ config: RTCConfiguration }> {
  const iceServers: RTCIceServer[] = [];
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  let meteredUrl = env?.VITE_METERED_API_URL || DEFAULT_METERED_API_URL;
  try {
    meteredUrl = window.localStorage.getItem('bghub_metered_url') || meteredUrl;
  } catch {
    // ignore
  }
  if (meteredUrl) {
    if (
      cachedMeteredServers &&
      cachedMeteredServers.url === meteredUrl &&
      Date.now() - cachedMeteredServers.fetchedAt < 5 * 60_000
    ) {
      iceServers.push(...cachedMeteredServers.servers);
    } else {
      try {
        const ctrl = new AbortController();
        const t = window.setTimeout(() => ctrl.abort(), 4000);
        const res = await fetch(meteredUrl, { signal: ctrl.signal });
        window.clearTimeout(t);
        if (res.ok) {
          const list = await res.json();
          if (Array.isArray(list)) {
            const servers = list as RTCIceServer[];
            cachedMeteredServers = { url: meteredUrl, fetchedAt: Date.now(), servers };
            iceServers.push(...servers);
          }
        }
      } catch {
        // fall back to static/STUN servers
      }
    }
  }
  if (env?.VITE_TURN_URL) {
    iceServers.push({
      urls: env.VITE_TURN_URL.split(',').map((u) => u.trim()).filter(Boolean),
      ...(env.VITE_TURN_USERNAME ? { username: env.VITE_TURN_USERNAME } : {}),
      ...(env.VITE_TURN_CREDENTIAL ? { credential: env.VITE_TURN_CREDENTIAL } : {}),
    });
  }
  try {
    const raw = window.localStorage.getItem('bghub_ice_servers');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) iceServers.push(...(parsed as RTCIceServer[]));
    }
  } catch {
    // ignore malformed custom ICE config
  }
  iceServers.push(...DEFAULT_ICE_SERVERS);
  return { config: { iceServers, iceCandidatePoolSize: 4 } };
}

type P2PMessage =
  | { type: 'join'; name: string; token?: TokenId }
  | { type: 'join_ok'; playerId: string; room: RoomState }
  | { type: 'join_err'; error: string }
  | { type: 'room_update'; room: RoomState }
  | { type: 'toggle_ready' }
  | { type: 'game_action'; action: GameAction }
  | { type: 'action_err'; error: string }
  | { type: 'chat'; text: string }
  | { type: 'emote'; playerId?: string; emoteId: EmoteId };

function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function sanitizeRoomForPlayer(roomState: RoomState, viewerPlayerId: string): RoomState {
  if (!roomState.game) return roomState;
  const g = roomState.game;
  const players = g.players.map((p) =>
    p.id === viewerPlayerId
      ? p
      : { ...p, powerCards: [], hiddenPowerCardCount: p.powerCards.length },
  );

  let blindAuction = g.blindAuction;
  if (blindAuction && !blindAuction.revealed) {
    const redactedBids: Record<string, number | null> = {};
    for (const [bidderId, amt] of Object.entries(blindAuction.bids)) {
      redactedBids[bidderId] = bidderId === viewerPlayerId ? amt : amt === null ? null : -1;
    }
    blindAuction = { ...blindAuction, bids: redactedBids };
  }

  return {
    ...roomState,
    game: { ...g, players, blindAuction },
  };
}

export interface P2PCallbacks {
  onRoomUpdate: (room: RoomState) => void;
  onEmote: (playerId: string, emoteId: EmoteId) => void;
  onError: (error: string) => void;
  onDisconnected?: () => void;
}

export class MonopolyP2PRoom {
  private peer: Peer | null = null;
  private role: 'none' | 'host' | 'guest' = 'none';
  private hostConn: DataConnection | null = null;
  private guestConns = new Map<string, DataConnection>(); // playerId -> conn
  private playerIdByPeer = new Map<string, string>();
  private room: RoomState | null = null;
  private myPlayerId: string | null = null;
  private botTimer: number | null = null;
  private blindTimer: number | null = null;
  private cb: P2PCallbacks;

  constructor(cb: P2PCallbacks) {
    this.cb = cb;
  }

  private clearTimers(): void {
    if (this.botTimer !== null) {
      window.clearTimeout(this.botTimer);
      this.botTimer = null;
    }
    if (this.blindTimer !== null) {
      window.clearTimeout(this.blindTimer);
      this.blindTimer = null;
    }
  }

  destroy(): void {
    this.clearTimers();
    for (const conn of this.guestConns.values()) {
      try {
        conn.close();
      } catch {
        // ignore
      }
    }
    this.guestConns.clear();
    this.playerIdByPeer.clear();
    if (this.hostConn) {
      try {
        this.hostConn.close();
      } catch {
        // ignore
      }
      this.hostConn = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // ignore
      }
      this.peer = null;
    }
    this.role = 'none';
    this.room = null;
    this.myPlayerId = null;
  }

  private broadcastRoom(): void {
    if (!this.room || !this.myPlayerId) return;
    this.cb.onRoomUpdate(sanitizeRoomForPlayer(this.room, this.myPlayerId));
    for (const [pid, conn] of this.guestConns.entries()) {
      if (conn.open) {
        conn.send({
          type: 'room_update',
          room: sanitizeRoomForPlayer(this.room, pid),
        } satisfies P2PMessage);
      }
    }
    this.scheduleBlindAuctionTimer();
  }

  private scheduleBlindAuctionTimer(): void {
    if (this.blindTimer !== null) {
      window.clearTimeout(this.blindTimer);
      this.blindTimer = null;
    }
    const g = this.room?.game;
    if (!g || g.phase !== 'BLIND_AUCTION' || !g.blindAuction) return;
    const msLeft = Math.max(300, g.blindAuction.endsAt - Date.now());
    this.blindTimer = window.setTimeout(() => {
      this.blindTimer = null;
      const cur = this.room?.game;
      if (!cur || cur.phase !== 'BLIND_AUCTION') return;
      const curPlayer = cur.players[cur.currentPlayerIndex];
      const res = applyAction(cur, { type: 'RESOLVE_BLIND_AUCTION', playerId: curPlayer.id });
      if (res.ok && this.room) {
        this.room.game = res.state;
        this.broadcastRoom();
        this.scheduleBotIfNeeded();
      }
    }, msLeft);
  }

  private scheduleBotIfNeeded(): void {
    if (this.botTimer !== null) {
      window.clearTimeout(this.botTimer);
      this.botTimer = null;
    }
    if (this.role !== 'host' || !this.room || this.room.status !== 'PLAYING' || !this.room.game) {
      return;
    }

    const normalBot = getNextBotAction(this.room.game, false);
    const discBot = normalBot ? null : getNextBotAction(this.room.game, true);
    const action = normalBot ?? discBot;
    if (!action) return;

    const lastMove = this.room.game.lastMove;
    const animWait =
      lastMove && Date.now() - lastMove.timestamp < 6000
        ? Math.min(lastMove.steps, 14) * 230 + 1650
        : 0;
    const baseDelay = discBot ? 15_000 : action.type === 'ROLL_DICE' ? 1350 : 1100;

    this.botTimer = window.setTimeout(() => {
      this.botTimer = null;
      if (!this.room?.game) return;
      const next = getNextBotAction(this.room.game, true);
      if (!next) return;
      const res = applyAction(this.room.game, next);
      if (res.ok) {
        this.room.game = res.state;
        this.broadcastRoom();
        this.scheduleBotIfNeeded();
      }
    }, Math.max(baseDelay, animWait));
  }

  async createRoom(
    name: string,
    token: TokenId,
    rules: GameRules,
  ): Promise<{ ok: true; roomCode: string; playerId: string; room: RoomState } | { ok: false; error: string }> {
    this.destroy();
    const peerConfig = await resolvePeerConfig();
    return new Promise((resolve) => {
      const code = generateRoomCode();
      const playerId = generateId('p');
      const peer = new Peer(`${PEER_PREFIX}${code}`, peerConfig);
      this.peer = peer;
      peer.on('disconnected', () => {
        if (!peer.destroyed) {
          try { peer.reconnect(); } catch { /* ignore */ }
        }
      });
      let settled = false;

      const timeout = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          this.destroy();
          resolve({ ok: false, error: 'P2P_TIMEOUT' });
        }
      }, 20_000);

      peer.on('open', () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeout);
        this.role = 'host';
        this.myPlayerId = playerId;

        const hostPlayer: RoomPlayerInfo = {
          id: playerId,
          name: (name || 'Player 1').trim().slice(0, 20),
          token,
          color: PLAYER_COLORS[0],
          isBot: false,
          isHost: true,
          ready: true,
          connected: true,
        };

        this.room = {
          code,
          hostId: playerId,
          status: 'WAITING',
          rules: { ...DEFAULT_RULES, ...rules },
          players: [hostPlayer],
          game: null,
          chat: [],
        };

        this.broadcastRoom();
        resolve({ ok: true, roomCode: code, playerId, room: this.room });
      });

      peer.on('connection', (conn) => {
        this.attachGuestConnection(conn);
      });

      peer.on('error', (err) => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timeout);
          this.destroy();
          resolve({ ok: false, error: err.type || 'P2P_ERROR' });
        } else {
          this.cb.onError(err.type || 'P2P_ERROR');
        }
      });
    });
  }

  private attachGuestConnection(conn: DataConnection): void {
    conn.on('data', (raw) => {
      const msg = raw as P2PMessage;
      if (!this.room || !msg || typeof msg !== 'object') return;

      if (msg.type === 'join') {
        if (this.room.status !== 'WAITING') {
          conn.send({ type: 'join_err', error: 'GAME_ALREADY_STARTED' } satisfies P2PMessage);
          return;
        }
        if (this.room.players.length >= 6) {
          conn.send({ type: 'join_err', error: 'ROOM_FULL' } satisfies P2PMessage);
          return;
        }
        const usedTokens = new Set(this.room.players.map((p) => p.token));
        const usedColors = new Set(this.room.players.map((p) => p.color));
        const guestId = generateId('p');
        const guest: RoomPlayerInfo = {
          id: guestId,
          name: (msg.name || `Player ${this.room.players.length + 1}`).trim().slice(0, 20),
          token: msg.token && !usedTokens.has(msg.token)
            ? msg.token
            : ALL_TOKENS.find((t) => !usedTokens.has(t)) ?? ALL_TOKENS[0],
          color: PLAYER_COLORS.find((c) => !usedColors.has(c)) ?? PLAYER_COLORS[0],
          isBot: false,
          isHost: false,
          ready: false,
          connected: true,
        };
        this.room.players.push(guest);
        this.guestConns.set(guestId, conn);
        this.playerIdByPeer.set(conn.peer, guestId);
        conn.send({
          type: 'join_ok',
          playerId: guestId,
          room: sanitizeRoomForPlayer(this.room, guestId),
        } satisfies P2PMessage);
        this.broadcastRoom();
        return;
      }

      const senderId = this.playerIdByPeer.get(conn.peer);
      if (!senderId) return;

      if (msg.type === 'toggle_ready' && this.room.status === 'WAITING') {
        const p = this.room.players.find((x) => x.id === senderId);
        if (p) {
          p.ready = !p.ready;
          this.broadcastRoom();
        }
      } else if (msg.type === 'game_action' && this.room.game) {
        if (msg.action.playerId !== senderId || msg.action.type === 'RESOLVE_BLIND_AUCTION') {
          conn.send({ type: 'action_err', error: 'FORBIDDEN' } satisfies P2PMessage);
          return;
        }
        const res = applyAction(this.room.game, msg.action);
        if (!res.ok) {
          conn.send({ type: 'action_err', error: res.error ?? 'ERROR' } satisfies P2PMessage);
          return;
        }
        this.room.game = res.state;
        this.broadcastRoom();
        this.scheduleBotIfNeeded();
      } else if (msg.type === 'chat') {
        this.appendChat(senderId, msg.text);
      } else if (msg.type === 'emote') {
        this.broadcastEmote(senderId, msg.emoteId);
      }
    });

    conn.on('close', () => {
      const pid = this.playerIdByPeer.get(conn.peer);
      if (!pid || !this.room) return;
      this.guestConns.delete(pid);
      this.playerIdByPeer.delete(conn.peer);
      if (this.room.status === 'WAITING') {
        this.room.players = this.room.players.filter((p) => p.id !== pid);
      } else {
        const rp = this.room.players.find((p) => p.id === pid);
        if (rp) rp.connected = false;
        const gp = this.room.game?.players.find((p) => p.id === pid);
        if (gp) gp.connected = false;
      }
      this.broadcastRoom();
      this.scheduleBotIfNeeded();
    });
  }

  async joinRoom(
    code: string,
    name: string,
    token: TokenId,
  ): Promise<{ ok: true; roomCode: string; playerId: string; room: RoomState } | { ok: false; error: string }> {
    this.destroy();
    const cleanCode = code.trim().toUpperCase();
    const peerConfig = await resolvePeerConfig();
    return new Promise((resolve) => {
      const peer = new Peer(peerConfig);
      this.peer = peer;
      let settled = false;
      let joinRetry: number | null = null;
      const clearJoinRetry = () => {
        if (joinRetry !== null) {
          window.clearInterval(joinRetry);
          joinRetry = null;
        }
      };

      const timeout = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          clearJoinRetry();
          this.destroy();
          resolve({ ok: false, error: 'ROOM_NOT_FOUND' });
        }
      }, 20_000);

      peer.on('open', () => {
        const conn = peer.connect(`${PEER_PREFIX}${cleanCode}`, { reliable: true });
        this.hostConn = conn;

        const sendJoin = () => {
          if (!settled && conn.open) {
            conn.send({ type: 'join', name, token } satisfies P2PMessage);
          }
        };
        conn.on('open', () => {
          sendJoin();
          clearJoinRetry();
          joinRetry = window.setInterval(sendJoin, 1500);
        });

        conn.on('data', (raw) => {
          const msg = raw as P2PMessage;
          if (!msg || typeof msg !== 'object') return;
          if (msg.type === 'join_ok' && !settled) {
            settled = true;
            clearJoinRetry();
            window.clearTimeout(timeout);
            this.role = 'guest';
            this.myPlayerId = msg.playerId;
            this.room = msg.room;
            this.cb.onRoomUpdate(msg.room);
            resolve({ ok: true, roomCode: cleanCode, playerId: msg.playerId, room: msg.room });
          } else if (msg.type === 'join_err' && !settled) {
            settled = true;
            clearJoinRetry();
            window.clearTimeout(timeout);
            this.destroy();
            resolve({ ok: false, error: msg.error });
          } else if (msg.type === 'room_update') {
            this.room = msg.room;
            this.cb.onRoomUpdate(msg.room);
          } else if (msg.type === 'emote' && msg.playerId) {
            this.cb.onEmote(msg.playerId, msg.emoteId);
          } else if (msg.type === 'action_err') {
            this.cb.onError(msg.error);
          }
        });

        conn.on('close', () => {
          if (settled) this.cb.onDisconnected?.();
        });
      });

      peer.on('error', () => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timeout);
          this.destroy();
          resolve({ ok: false, error: 'ROOM_NOT_FOUND' });
        }
      });
    });
  }

  toggleReady(): void {
    if (this.role === 'guest' && this.hostConn?.open) {
      this.hostConn.send({ type: 'toggle_ready' } satisfies P2PMessage);
    }
  }

  updateRules(patch: Partial<GameRules>): void {
    if (this.role !== 'host' || !this.room || this.room.status !== 'WAITING') return;
    this.room.rules = { ...this.room.rules, ...patch };
    this.broadcastRoom();
  }

  addBot(): void {
    if (this.role !== 'host' || !this.room || this.room.status !== 'WAITING') return;
    if (this.room.players.length >= 6) return;
    const usedTokens = new Set(this.room.players.map((p) => p.token));
    const usedColors = new Set(this.room.players.map((p) => p.color));
    const botCount = this.room.players.filter((p) => p.isBot).length + 1;
    this.room.players.push({
      id: generateId('bot'),
      name: `Bot ${botCount}`,
      token: ALL_TOKENS.find((t) => !usedTokens.has(t)) ?? ALL_TOKENS[0],
      color: PLAYER_COLORS.find((c) => !usedColors.has(c)) ?? PLAYER_COLORS[0],
      isBot: true,
      isHost: false,
      ready: true,
      connected: true,
    });
    this.broadcastRoom();
  }

  removeBot(botId: string): void {
    if (this.role !== 'host' || !this.room || this.room.status !== 'WAITING') return;
    this.room.players = this.room.players.filter((p) => !(p.id === botId && p.isBot));
    this.broadcastRoom();
  }

  startMatch(): { ok: boolean; error?: string } {
    if (this.role !== 'host' || !this.room || this.room.status !== 'WAITING') {
      return { ok: false, error: 'INVALID_ROOM' };
    }
    if (this.room.players.length < 2) return { ok: false, error: 'NEED_AT_LEAST_2_PLAYERS' };
    if (this.room.players.some((p) => !p.isBot && !p.ready)) {
      return { ok: false, error: 'PLAYERS_NOT_READY' };
    }
    this.room.game = createInitialGameState(
      this.room.players.map((p) => ({
        id: p.id,
        name: p.name,
        token: p.token,
        color: p.color,
        isBot: p.isBot,
        connected: p.connected,
      })),
      this.room.rules,
    );
    this.room.status = 'PLAYING';
    this.broadcastRoom();
    this.scheduleBotIfNeeded();
    return { ok: true };
  }

  sendAction(action: GameAction): void {
    if (this.role === 'host' && this.room?.game) {
      const res = applyAction(this.room.game, action);
      if (!res.ok) {
        this.cb.onError(res.error ?? 'ERROR');
        return;
      }
      this.room.game = res.state;
      this.broadcastRoom();
      this.scheduleBotIfNeeded();
    } else if (this.role === 'guest' && this.hostConn?.open) {
      this.hostConn.send({ type: 'game_action', action } satisfies P2PMessage);
    }
  }

  private appendChat(senderId: string, text: string): void {
    if (!this.room) return;
    const clean = (text || '').trim().slice(0, 200);
    if (!clean) return;
    const sender = this.room.players.find((p) => p.id === senderId);
    if (!sender) return;
    const msg: ChatMessage = {
      id: generateId('msg'),
      senderName: sender.name,
      senderColor: sender.color,
      text: clean,
      timestamp: Date.now(),
    };
    this.room.chat.push(msg);
    if (this.room.chat.length > 60) this.room.chat.shift();
    this.broadcastRoom();
  }

  sendChat(text: string): void {
    if (this.role === 'host' && this.myPlayerId) {
      this.appendChat(this.myPlayerId, text);
    } else if (this.role === 'guest' && this.hostConn?.open) {
      this.hostConn.send({ type: 'chat', text } satisfies P2PMessage);
    }
  }

  private broadcastEmote(playerId: string, emoteId: EmoteId): void {
    this.cb.onEmote(playerId, emoteId);
    for (const conn of this.guestConns.values()) {
      if (conn.open) conn.send({ type: 'emote', playerId, emoteId } satisfies P2PMessage);
    }
  }

  sendEmote(emoteId: EmoteId): void {
    if (this.role === 'host' && this.myPlayerId) {
      this.broadcastEmote(this.myPlayerId, emoteId);
    } else if (this.role === 'guest' && this.hostConn?.open) {
      this.hostConn.send({ type: 'emote', emoteId } satisfies P2PMessage);
    }
  }
}
