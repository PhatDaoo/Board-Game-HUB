import { Server, Socket } from 'socket.io';
import { ALL_TOKENS, PLAYER_COLORS } from '../shared/boardData';
import { getNextBotAction } from '../shared/botAI';
import { applyAction, createInitialGameState, DEFAULT_RULES } from '../shared/engine';
import {
  ChatMessage,
  EmoteId,
  GameAction,
  GameRules,
  RoomPlayerInfo,
  RoomState,
  TokenId,
} from '../shared/types';

interface InternalRoom {
  state: RoomState;
  socketByPlayerId: Map<string, string>;
  playerBySocketId: Map<string, string>;
  sessionTokens: Map<string, string>; // sessionToken -> playerId
  botTimer: NodeJS.Timeout | null;
  blindAuctionTimer: NodeJS.Timeout | null;
  lastActivity: number;
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_ROOMS = 100;
const DISCONNECT_GRACE_MS = 15_000;
const VALID_EMOTES = new Set<EmoteId>(['clap', 'laugh', 'shock', 'crown', 'cool', 'fire']);

function sanitizeRules(input?: Partial<GameRules>): GameRules {
  const rawCash = Number(input?.startingCash);
  const startingCash =
    Number.isFinite(rawCash) && Number.isInteger(rawCash)
      ? Math.max(500, Math.min(5000, rawCash))
      : DEFAULT_RULES.startingCash;
  return {
    startingCash,
    mapTheme: input?.mapTheme === 'vietnam' ? 'vietnam' : 'classic',
    freeParkingJackpot: Boolean(input?.freeParkingJackpot),
    enablePowerCards: Boolean(input?.enablePowerCards),
    enableMarketEvents: Boolean(input?.enableMarketEvents),
    enableBlindAuction: Boolean(input?.enableBlindAuction),
  };
}

function sanitizeRoomForPlayer(roomState: RoomState, viewerPlayerId: string): RoomState {
  if (!roomState.game) return roomState;
  const g = roomState.game;
  const players = g.players.map((p) => {
    if (p.id === viewerPlayerId) return p;
    return {
      ...p,
      powerCards: [],
      hiddenPowerCardCount: p.powerCards.length,
    };
  });

  let blindAuction = g.blindAuction;
  if (blindAuction && !blindAuction.revealed) {
    const redactedBids: Record<string, number | null> = {};
    for (const [bidderId, amt] of Object.entries(blindAuction.bids)) {
      if (bidderId === viewerPlayerId) {
        redactedBids[bidderId] = amt;
      } else {
        redactedBids[bidderId] = amt === null ? null : -1;
      }
    }
    blindAuction = { ...blindAuction, bids: redactedBids };
  }

  return {
    ...roomState,
    game: {
      ...g,
      players,
      blindAuction,
    },
  };
}

function generateRoomCode(existing: Set<string>): string {
  for (let attempt = 0; attempt < 100; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    if (!existing.has(code)) return code;
  }
  return `M${Date.now().toString(36).slice(-5).toUpperCase()}`;
}

function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export class RoomManager {
  private rooms = new Map<string, InternalRoom>();
  private lastChatBySocket = new Map<string, number>();
  private lastEmoteBySocket = new Map<string, number>();
  private io: Server;

  constructor(io: Server) {
    this.io = io;
    // Periodic cleanup of stale rooms (> 2 hours idle)
    setInterval(() => {
      const now = Date.now();
      for (const [code, room] of this.rooms.entries()) {
        const anyConnected = room.state.players.some((p) => !p.isBot && p.connected);
        if (!anyConnected && now - room.lastActivity > 1000 * 60 * 30) {
          if (room.botTimer) clearTimeout(room.botTimer);
          if (room.blindAuctionTimer) clearTimeout(room.blindAuctionTimer);
          this.rooms.delete(code);
        }
      }
    }, 60_000);
  }

  private getRoomBySocket(socketId: string): { room: InternalRoom; playerId: string } | null {
    for (const room of this.rooms.values()) {
      const playerId = room.playerBySocketId.get(socketId);
      if (playerId) return { room, playerId };
    }
    return null;
  }

  private pickAvailableToken(room: InternalRoom, preferred?: TokenId): TokenId {
    const used = new Set(room.state.players.map((p) => p.token));
    if (preferred && !used.has(preferred)) return preferred;
    return ALL_TOKENS.find((t) => !used.has(t)) ?? ALL_TOKENS[0];
  }

  private pickAvailableColor(room: InternalRoom): string {
    const used = new Set(room.state.players.map((p) => p.color));
    return PLAYER_COLORS.find((c) => !used.has(c)) ?? PLAYER_COLORS[0];
  }

  private broadcastRoom(room: InternalRoom): void {
    room.lastActivity = Date.now();
    for (const [playerId, socketId] of room.socketByPlayerId.entries()) {
      this.io.to(socketId).emit('room:update', sanitizeRoomForPlayer(room.state, playerId));
    }
    this.scheduleBlindAuctionTimer(room);
  }

  private scheduleBlindAuctionTimer(room: InternalRoom): void {
    if (room.blindAuctionTimer) {
      clearTimeout(room.blindAuctionTimer);
      room.blindAuctionTimer = null;
    }
    const g = room.state.game;
    if (!g || g.phase !== 'BLIND_AUCTION' || !g.blindAuction) return;
    const msLeft = Math.max(300, g.blindAuction.endsAt - Date.now());
    room.blindAuctionTimer = setTimeout(() => {
      room.blindAuctionTimer = null;
      const cur = room.state.game;
      if (!cur || cur.phase !== 'BLIND_AUCTION') return;
      const currentPlayer = cur.players[cur.currentPlayerIndex];
      const res = applyAction(cur, {
        type: 'RESOLVE_BLIND_AUCTION',
        playerId: currentPlayer.id,
      });
      if (res.ok) {
        room.state.game = res.state;
        this.broadcastRoom(room);
        this.scheduleBotIfNeeded(room);
      }
    }, msLeft);
  }

  private scheduleBotIfNeeded(room: InternalRoom): void {
    if (room.botTimer) {
      clearTimeout(room.botTimer);
      room.botTimer = null;
    }
    if (room.state.status !== 'PLAYING' || !room.state.game) return;

    const normalBotAction = getNextBotAction(room.state.game, false);
    const disconnectedAction = normalBotAction ? null : getNextBotAction(room.state.game, true);
    const botAction = normalBotAction ?? disconnectedAction;
    if (!botAction) return;

    const lastMove = room.state.game.lastMove;
    const recentMoveMs =
      lastMove && Date.now() - lastMove.timestamp < 6000
        ? Math.min(lastMove.steps, 14) * 230 + 1650
        : 0;

    const baseDelay = disconnectedAction
      ? DISCONNECT_GRACE_MS
      : botAction.type === 'ROLL_DICE'
        ? 1350
        : botAction.type === 'PLACE_BID' || botAction.type === 'PASS_AUCTION'
          ? 1100
          : botAction.type === 'END_TURN'
            ? 1200
            : 1150;

    const delay = Math.max(baseDelay, recentMoveMs);

    room.botTimer = setTimeout(() => {
      room.botTimer = null;
      if (!room.state.game) return;
      const nextAction = getNextBotAction(room.state.game, true);
      if (!nextAction) return;
      const res = applyAction(room.state.game, nextAction);
      if (res.ok) {
        room.state.game = res.state;
        this.broadcastRoom(room);
        this.scheduleBotIfNeeded(room);
      }
    }, delay);
  }

  createRoom(
    socket: Socket,
    payload: { name: string; token?: TokenId; rules?: Partial<GameRules> },
  ):
    | { ok: true; roomCode: string; playerId: string; sessionToken: string; room: RoomState }
    | { ok: false; error: string } {
    if (this.rooms.size >= MAX_ROOMS) {
      return { ok: false, error: 'SERVER_BUSY' };
    }
    this.leaveCurrentRoom(socket);

    const code = generateRoomCode(new Set(this.rooms.keys()));
    const playerId = generateId('p');
    const sessionToken = generateId('sess');
    const token = payload.token && ALL_TOKENS.includes(payload.token) ? payload.token : 'tophat';

    const hostPlayer: RoomPlayerInfo = {
      id: playerId,
      name: (payload.name || 'Player 1').trim().slice(0, 20),
      token,
      color: PLAYER_COLORS[0],
      isBot: false,
      isHost: true,
      ready: true,
      connected: true,
    };

    const roomState: RoomState = {
      code,
      hostId: playerId,
      status: 'WAITING',
      rules: sanitizeRules(payload.rules),
      players: [hostPlayer],
      game: null,
      chat: [],
    };

    const internal: InternalRoom = {
      state: roomState,
      socketByPlayerId: new Map([[playerId, socket.id]]),
      playerBySocketId: new Map([[socket.id, playerId]]),
      sessionTokens: new Map([[sessionToken, playerId]]),
      botTimer: null,
      blindAuctionTimer: null,
      lastActivity: Date.now(),
    };

    this.rooms.set(code, internal);
    socket.join(code);
    this.broadcastRoom(internal);

    return {
      ok: true,
      roomCode: code,
      playerId,
      sessionToken,
      room: sanitizeRoomForPlayer(roomState, playerId),
    };
  }

  joinRoom(
    socket: Socket,
    payload: { code: string; name: string; token?: TokenId; sessionToken?: string },
  ):
    | { ok: true; roomCode: string; playerId: string; sessionToken: string; room: RoomState }
    | { ok: false; error: string } {
    const code = (payload.code || '').trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) return { ok: false, error: 'ROOM_NOT_FOUND' };

    // Attempt reconnect via sessionToken
    if (payload.sessionToken && room.sessionTokens.has(payload.sessionToken)) {
      const existingPlayerId = room.sessionTokens.get(payload.sessionToken)!;
      const existing = room.state.players.find((p) => p.id === existingPlayerId);
      if (existing) {
        const oldSocketId = room.socketByPlayerId.get(existingPlayerId);
        if (oldSocketId) room.playerBySocketId.delete(oldSocketId);

        room.socketByPlayerId.set(existingPlayerId, socket.id);
        room.playerBySocketId.set(socket.id, existingPlayerId);
        existing.connected = true;
        if (room.state.game) {
          const gp = room.state.game.players.find((p) => p.id === existingPlayerId);
          if (gp) gp.connected = true;
        }
        socket.join(code);
        this.broadcastRoom(room);
        this.scheduleBotIfNeeded(room);
        return {
          ok: true,
          roomCode: code,
          playerId: existingPlayerId,
          sessionToken: payload.sessionToken,
          room: sanitizeRoomForPlayer(room.state, existingPlayerId),
        };
      }
    }

    if (room.state.status !== 'WAITING') {
      return { ok: false, error: 'GAME_ALREADY_STARTED' };
    }
    if (room.state.players.length >= 6) {
      return { ok: false, error: 'ROOM_FULL' };
    }

    this.leaveCurrentRoom(socket);

    const playerId = generateId('p');
    const sessionToken = generateId('sess');
    const newPlayer: RoomPlayerInfo = {
      id: playerId,
      name: (payload.name || `Player ${room.state.players.length + 1}`).trim().slice(0, 20),
      token: this.pickAvailableToken(room, payload.token),
      color: this.pickAvailableColor(room),
      isBot: false,
      isHost: false,
      ready: false,
      connected: true,
    };

    room.state.players.push(newPlayer);
    room.socketByPlayerId.set(playerId, socket.id);
    room.playerBySocketId.set(socket.id, playerId);
    room.sessionTokens.set(sessionToken, playerId);
    socket.join(code);
    this.broadcastRoom(room);

    return { ok: true, roomCode: code, playerId, sessionToken, room: room.state };
  }

  toggleReady(socket: Socket): void {
    const found = this.getRoomBySocket(socket.id);
    if (!found || found.room.state.status !== 'WAITING') return;
    const p = found.room.state.players.find((x) => x.id === found.playerId);
    if (!p) return;
    p.ready = !p.ready;
    this.broadcastRoom(found.room);
  }

  updateRules(socket: Socket, rules: Partial<GameRules>): void {
    const found = this.getRoomBySocket(socket.id);
    if (!found || found.room.state.status !== 'WAITING') return;
    if (found.room.state.hostId !== found.playerId) return;
    found.room.state.rules = sanitizeRules({ ...found.room.state.rules, ...rules });
    this.broadcastRoom(found.room);
  }

  addBot(socket: Socket): { ok: boolean; error?: string } {
    const found = this.getRoomBySocket(socket.id);
    if (!found || found.room.state.status !== 'WAITING') return { ok: false, error: 'INVALID_ROOM' };
    if (found.room.state.hostId !== found.playerId) return { ok: false, error: 'HOST_ONLY' };
    if (found.room.state.players.length >= 6) return { ok: false, error: 'ROOM_FULL' };

    const botCount = found.room.state.players.filter((p) => p.isBot).length + 1;
    const bot: RoomPlayerInfo = {
      id: generateId('bot'),
      name: `Bot ${botCount}`,
      token: this.pickAvailableToken(found.room),
      color: this.pickAvailableColor(found.room),
      isBot: true,
      isHost: false,
      ready: true,
      connected: true,
    };
    found.room.state.players.push(bot);
    this.broadcastRoom(found.room);
    return { ok: true };
  }

  removeBot(socket: Socket, botId: string): void {
    const found = this.getRoomBySocket(socket.id);
    if (!found || found.room.state.status !== 'WAITING') return;
    if (found.room.state.hostId !== found.playerId) return;
    found.room.state.players = found.room.state.players.filter(
      (p) => !(p.id === botId && p.isBot),
    );
    this.broadcastRoom(found.room);
  }

  startGame(socket: Socket): { ok: boolean; error?: string } {
    const found = this.getRoomBySocket(socket.id);
    if (!found) return { ok: false, error: 'ROOM_NOT_FOUND' };
    const { room, playerId } = found;
    if (room.state.hostId !== playerId) return { ok: false, error: 'HOST_ONLY' };
    if (room.state.status !== 'WAITING') return { ok: false, error: 'ALREADY_STARTED' };
    if (room.state.players.length < 2) return { ok: false, error: 'NEED_AT_LEAST_2_PLAYERS' };
    if (room.state.players.some((p) => !p.isBot && !p.ready)) {
      return { ok: false, error: 'PLAYERS_NOT_READY' };
    }

    room.state.game = createInitialGameState(
      room.state.players.map((p) => ({
        id: p.id,
        name: p.name,
        token: p.token,
        color: p.color,
        isBot: p.isBot,
        connected: p.connected,
      })),
      room.state.rules,
    );
    room.state.status = 'PLAYING';
    this.broadcastRoom(room);
    this.scheduleBotIfNeeded(room);
    return { ok: true };
  }

  handleGameAction(socket: Socket, action: GameAction): { ok: boolean; error?: string } {
    const found = this.getRoomBySocket(socket.id);
    if (!found || !found.room.state.game) return { ok: false, error: 'NO_ACTIVE_GAME' };
    const { room, playerId } = found;
    const currentGame = room.state.game;
    if (!currentGame) return { ok: false, error: 'NO_ACTIVE_GAME' };

    // Enforce player identity on authoritative server
    if (action.playerId !== playerId) {
      return { ok: false, error: 'PLAYER_MISMATCH' };
    }
    // Clients cannot force-resolve a Blind Auction early; only the server timer does
    if (action.type === 'RESOLVE_BLIND_AUCTION') {
      return { ok: false, error: 'SERVER_ONLY_ACTION' };
    }

    const res = applyAction(currentGame, action);
    if (!res.ok) return { ok: false, error: res.error };

    room.state.game = res.state;
    this.broadcastRoom(room);
    this.scheduleBotIfNeeded(room);
    return { ok: true };
  }

  sendChat(socket: Socket, text: string): void {
    const now = Date.now();
    const last = this.lastChatBySocket.get(socket.id) ?? 0;
    if (now - last < 400) return;
    this.lastChatBySocket.set(socket.id, now);

    const found = this.getRoomBySocket(socket.id);
    if (!found) return;
    const clean = (text || '').trim().slice(0, 200);
    if (!clean) return;
    const sender = found.room.state.players.find((p) => p.id === found.playerId);
    if (!sender) return;

    const msg: ChatMessage = {
      id: generateId('msg'),
      senderName: sender.name,
      senderColor: sender.color,
      text: clean,
      timestamp: Date.now(),
    };
    found.room.state.chat.push(msg);
    if (found.room.state.chat.length > 60) {
      found.room.state.chat.shift();
    }
    this.broadcastRoom(found.room);
  }

  sendEmote(socket: Socket, emoteId: EmoteId): void {
    if (!VALID_EMOTES.has(emoteId)) return;
    const now = Date.now();
    const last = this.lastEmoteBySocket.get(socket.id) ?? 0;
    if (now - last < 600) return;
    this.lastEmoteBySocket.set(socket.id, now);

    const found = this.getRoomBySocket(socket.id);
    if (!found) return;
    this.io.to(found.room.state.code).emit('room:emote', {
      playerId: found.playerId,
      emoteId,
      timestamp: now,
    });
  }

  leaveCurrentRoom(socket: Socket): void {
    const found = this.getRoomBySocket(socket.id);
    if (!found) return;
    const { room, playerId } = found;

    socket.leave(room.state.code);
    room.playerBySocketId.delete(socket.id);
    room.socketByPlayerId.delete(playerId);

    if (room.state.status === 'WAITING') {
      room.state.players = room.state.players.filter((p) => p.id !== playerId);
      if (room.state.hostId === playerId) {
        const nextHost = room.state.players.find((p) => !p.isBot);
        if (nextHost) {
          nextHost.isHost = true;
          nextHost.ready = true;
          room.state.hostId = nextHost.id;
        } else {
          if (room.botTimer) clearTimeout(room.botTimer);
          this.rooms.delete(room.state.code);
          return;
        }
      }
    } else {
      const rp = room.state.players.find((p) => p.id === playerId);
      if (rp) rp.connected = false;
      const gp = room.state.game?.players.find((p) => p.id === playerId);
      if (gp) gp.connected = false;
    }

    this.broadcastRoom(room);
    this.scheduleBotIfNeeded(room);
  }

  handleDisconnect(socket: Socket): void {
    this.lastChatBySocket.delete(socket.id);
    this.lastEmoteBySocket.delete(socket.id);
    const found = this.getRoomBySocket(socket.id);
    if (!found) return;
    const { room, playerId } = found;

    room.playerBySocketId.delete(socket.id);
    room.socketByPlayerId.delete(playerId);

    const rp = room.state.players.find((p) => p.id === playerId);
    if (rp) rp.connected = false;
    const gp = room.state.game?.players.find((p) => p.id === playerId);
    if (gp) gp.connected = false;

    this.broadcastRoom(room);
    this.scheduleBotIfNeeded(room);
  }
}
