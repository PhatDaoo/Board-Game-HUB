import { useCallback, useEffect, useRef, useState } from 'react';
import { ALL_TOKENS, PLAYER_COLORS } from '@shared/boardData';
import { getNextBotAction } from '@shared/botAI';
import { applyAction, createInitialGameState, PlayerInitInput } from '@shared/engine';
import { EmoteId, GameAction, GameRules, GameState, RoomState, TokenId } from '@shared/types';
import { getSocket, loadOnlineSession, saveOnlineSession } from '../services/socket';
import { sound } from '../services/sound';
import { useBoardAnimation } from './useBoardAnimation';

export type AppMode = 'LOBBY' | 'ONLINE_WAITING' | 'PLAYING_OFFLINE' | 'PLAYING_ONLINE';

export interface OfflineSetup {
  playerName: string;
  token: TokenId;
  humanCount: number;
  botCount: number;
  rules: GameRules;
}

export interface ActiveEmote {
  id: string;
  playerId: string;
  emoteId: EmoteId;
}

export function useGameController() {
  const [mode, setMode] = useState<AppMode>('LOBBY');
  const [serverConnected, setServerConnected] = useState(false);
  const [onlineRoom, setOnlineRoom] = useState<RoomState | null>(null);
  const [myPlayerId, setMyPlayerId] = useState<string | null>(null);
  const [offlineGame, setOfflineGame] = useState<GameState | null>(null);
  const [activeEmotes, setActiveEmotes] = useState<ActiveEmote[]>([]);
  const [lastError, setLastError] = useState<string | null>(null);

  const botTimerRef = useRef<number | null>(null);

  const pushEmote = useCallback((playerId: string, emoteId: EmoteId) => {
    const id = `em_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setActiveEmotes((prev) => [...prev.slice(-8), { id, playerId, emoteId }]);
    window.setTimeout(() => {
      setActiveEmotes((prev) => prev.filter((e) => e.id !== id));
    }, 2300);
  }, []);

  // Connect Socket.IO & auto-reconnect saved session if any
  useEffect(() => {
    const socket = getSocket();

    const onConnect = () => {
      setServerConnected(true);
      const saved = loadOnlineSession();
      if (saved) {
        socket.emit(
          'room:join',
          {
            code: saved.roomCode,
            name: saved.name,
            sessionToken: saved.sessionToken,
          },
          (res: { ok: boolean; room?: RoomState; playerId?: string }) => {
            if (res?.ok && res.room && res.playerId) {
              setOnlineRoom(res.room);
              setMyPlayerId(res.playerId);
              setMode(res.room.status === 'PLAYING' ? 'PLAYING_ONLINE' : 'ONLINE_WAITING');
            } else {
              saveOnlineSession(null);
            }
          },
        );
      }
    };

    const onDisconnect = () => {
      setServerConnected(false);
    };

    const onRoomUpdate = (room: RoomState) => {
      setOnlineRoom(room);
      setMode((prev) => {
        if (prev === 'LOBBY' || prev === 'PLAYING_OFFLINE') return prev;
        return room.status === 'PLAYING' ? 'PLAYING_ONLINE' : 'ONLINE_WAITING';
      });
    };

    const onEmote = (payload: { playerId: string; emoteId: EmoteId }) => {
      if (payload?.playerId && payload?.emoteId) {
        pushEmote(payload.playerId, payload.emoteId);
      }
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('room:update', onRoomUpdate);
    socket.on('room:emote', onEmote);

    if (socket.connected) {
      onConnect();
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('room:update', onRoomUpdate);
      socket.off('room:emote', onEmote);
    };
  }, [pushEmote]);

  const gameState: GameState | null =
    mode === 'PLAYING_OFFLINE' ? offlineGame : mode === 'PLAYING_ONLINE' ? onlineRoom?.game ?? null : null;

  const animation = useBoardAnimation(gameState);

  // Offline Bot AI Scheduler (waits until tile-by-tile movement animation finishes)
  useEffect(() => {
    if (botTimerRef.current) {
      window.clearTimeout(botTimerRef.current);
      botTimerRef.current = null;
    }
    if (mode !== 'PLAYING_OFFLINE' || !offlineGame || animation.isAnimating) return;

    const botAction = getNextBotAction(offlineGame);
    if (!botAction) return;

    const delay =
      botAction.type === 'ROLL_DICE'
        ? 1250
        : botAction.type === 'PLACE_BID' || botAction.type === 'PASS_AUCTION'
          ? 1050
          : botAction.type === 'END_TURN'
            ? 1100
            : 1050;

    botTimerRef.current = window.setTimeout(() => {
      setOfflineGame((prev) => {
        if (!prev) return prev;
        const nextAction = getNextBotAction(prev);
        if (!nextAction) return prev;
        const res = applyAction(prev, nextAction);
        if (res.ok) {
          playSoundForAction(nextAction, res.state);
          return res.state;
        }
        return prev;
      });
    }, delay);

    return () => {
      if (botTimerRef.current) {
        window.clearTimeout(botTimerRef.current);
        botTimerRef.current = null;
      }
    };
  }, [mode, offlineGame, animation.isAnimating]);

  // Offline Blind Auction 10-second auto-resolve timer
  useEffect(() => {
    if (mode !== 'PLAYING_OFFLINE' || !offlineGame) return;
    if (offlineGame.phase !== 'BLIND_AUCTION' || !offlineGame.blindAuction) return;
    const msLeft = Math.max(300, offlineGame.blindAuction.endsAt - Date.now());
    const tId = window.setTimeout(() => {
      setOfflineGame((prev) => {
        if (!prev || prev.phase !== 'BLIND_AUCTION') return prev;
        const cur = prev.players[prev.currentPlayerIndex];
        const res = applyAction(prev, { type: 'RESOLVE_BLIND_AUCTION', playerId: cur.id });
        if (res.ok) {
          sound.playAuction();
          return res.state;
        }
        return prev;
      });
    }, msLeft);
    return () => window.clearTimeout(tId);
  }, [mode, offlineGame?.phase, offlineGame?.blindAuction?.endsAt]);

  const startOfflineGame = useCallback((setup: OfflineSetup) => {
    setLastError(null);
    const totalHumans = Math.max(1, Math.min(6, setup.humanCount));
    const totalBots = Math.max(0, Math.min(6 - totalHumans, setup.botCount));
    const usedTokens = new Set<TokenId>([setup.token]);
    const pickToken = (): TokenId => {
      const next = ALL_TOKENS.find((t) => !usedTokens.has(t)) ?? ALL_TOKENS[0];
      usedTokens.add(next);
      return next;
    };

    const players: PlayerInitInput[] = [];
    for (let i = 0; i < totalHumans; i++) {
      players.push({
        id: `human_${i + 1}`,
        name: i === 0 ? setup.playerName.trim() || 'Player 1' : `Player ${i + 1}`,
        token: i === 0 ? setup.token : pickToken(),
        color: PLAYER_COLORS[players.length % PLAYER_COLORS.length],
        isBot: false,
      });
    }
    for (let b = 0; b < totalBots; b++) {
      players.push({
        id: `bot_${b + 1}`,
        name: `Bot ${b + 1}`,
        token: pickToken(),
        color: PLAYER_COLORS[players.length % PLAYER_COLORS.length],
        isBot: true,
      });
    }

    const game = createInitialGameState(players, setup.rules);
    setOfflineGame(game);
    setMyPlayerId(players[0].id);
    setMode('PLAYING_OFFLINE');
    sound.playBuy();
  }, []);

  const createOnlineRoom = useCallback(
    (name: string, token: TokenId, rules: GameRules) => {
      setLastError(null);
      const socket = getSocket();
      socket.emit(
        'room:create',
        { name, token, rules },
        (res: {
          ok: boolean;
          roomCode?: string;
          playerId?: string;
          sessionToken?: string;
          room?: RoomState;
          error?: string;
        }) => {
          if (res?.ok && res.room && res.playerId && res.roomCode && res.sessionToken) {
            saveOnlineSession({
              roomCode: res.roomCode,
              playerId: res.playerId,
              sessionToken: res.sessionToken,
              name,
            });
            setOnlineRoom(res.room);
            setMyPlayerId(res.playerId);
            setMode('ONLINE_WAITING');
          } else {
            setLastError(res?.error ?? 'ERROR');
          }
        },
      );
    },
    [],
  );

  const joinOnlineRoom = useCallback((code: string, name: string, token: TokenId) => {
    setLastError(null);
    const socket = getSocket();
    socket.emit(
      'room:join',
      { code: code.trim().toUpperCase(), name, token },
      (res: {
        ok: boolean;
        roomCode?: string;
        playerId?: string;
        sessionToken?: string;
        room?: RoomState;
        error?: string;
      }) => {
        if (res?.ok && res.room && res.playerId && res.roomCode && res.sessionToken) {
          saveOnlineSession({
            roomCode: res.roomCode,
            playerId: res.playerId,
            sessionToken: res.sessionToken,
            name,
          });
          setOnlineRoom(res.room);
          setMyPlayerId(res.playerId);
          setMode(res.room.status === 'PLAYING' ? 'PLAYING_ONLINE' : 'ONLINE_WAITING');
        } else {
          setLastError(res?.error ?? 'ROOM_NOT_FOUND');
        }
      },
    );
  }, []);

  const toggleReady = useCallback(() => {
    getSocket().emit('room:toggleReady');
  }, []);

  const updateRoomRules = useCallback((rules: Partial<GameRules>) => {
    getSocket().emit('room:updateRules', rules);
  }, []);

  const addBotToRoom = useCallback(() => {
    getSocket().emit('room:addBot');
  }, []);

  const removeBotFromRoom = useCallback((botId: string) => {
    getSocket().emit('room:removeBot', botId);
  }, []);

  const startOnlineMatch = useCallback(() => {
    setLastError(null);
    getSocket().emit('room:start', (res: { ok: boolean; error?: string }) => {
      if (!res?.ok && res?.error) {
        setLastError(res.error);
      }
    });
  }, []);

  const sendChat = useCallback((text: string) => {
    getSocket().emit('room:chat', text);
  }, []);

  const sendEmote = useCallback(
    (emoteId: EmoteId, playerId: string) => {
      if (mode === 'PLAYING_ONLINE') {
        getSocket().emit('room:emote', emoteId);
      } else {
        pushEmote(playerId, emoteId);
      }
    },
    [mode, pushEmote],
  );

  const leaveToLobby = useCallback(() => {
    if (mode === 'ONLINE_WAITING' || mode === 'PLAYING_ONLINE') {
      getSocket().emit('room:leave');
      saveOnlineSession(null);
      setOnlineRoom(null);
    }
    setOfflineGame(null);
    setMyPlayerId(null);
    setLastError(null);
    setMode('LOBBY');
  }, [mode]);

  const dispatchAction = useCallback(
    (action: GameAction) => {
      setLastError(null);
      if (mode === 'PLAYING_OFFLINE') {
        setOfflineGame((prev) => {
          if (!prev) return prev;
          const res = applyAction(prev, action);
          if (!res.ok) {
            setLastError(res.error ?? 'ERROR');
            return prev;
          }
          playSoundForAction(action, res.state);
          return res.state;
        });
      } else if (mode === 'PLAYING_ONLINE') {
        getSocket().emit('game:action', action, (res: { ok: boolean; error?: string }) => {
          if (!res?.ok) {
            setLastError(res?.error ?? 'ERROR');
          } else {
            playSoundForAction(action);
          }
        });
      }
    },
    [mode],
  );

  // In offline Pass & Play, determine which human player is currently acting
  const activeControlledPlayerId: string | null = (() => {
    if (!gameState) return myPlayerId;
    if (mode === 'PLAYING_ONLINE') return myPlayerId;

    // Offline mode: control whichever human needs to act!
    if (gameState.pendingTrade) {
      const recipient = gameState.players.find((p) => p.id === gameState.pendingTrade!.toPlayerId);
      if (recipient && !recipient.isBot) return recipient.id;
    }
    if (gameState.phase === 'AUCTION' && gameState.auction) {
      const bidderId = gameState.auction.activeBidderIds[gameState.auction.currentBidderIndex];
      const bidder = gameState.players.find((p) => p.id === bidderId);
      if (bidder && !bidder.isBot) return bidder.id;
    }
    if (gameState.phase === 'BLIND_AUCTION' && gameState.blindAuction) {
      for (const bidderId of gameState.blindAuction.eligibleBidderIds) {
        if (gameState.blindAuction.bids[bidderId] === null) {
          const bidder = gameState.players.find((p) => p.id === bidderId);
          if (bidder && !bidder.isBot) return bidder.id;
        }
      }
    }
    if (gameState.phase === 'DEBT_RESOLUTION' && gameState.debt) {
      const debtor = gameState.players.find((p) => p.id === gameState.debt!.debtorId);
      if (debtor && !debtor.isBot) return debtor.id;
    }
    const current = gameState.players[gameState.currentPlayerIndex];
    if (current && !current.isBot) return current.id;
    return gameState.players.find((p) => !p.isBot)?.id ?? myPlayerId;
  })();

  const isPassAndPlay =
    mode === 'PLAYING_OFFLINE' &&
    (offlineGame?.players.filter((p) => !p.isBot).length ?? 0) > 1;

  return {
    mode,
    serverConnected,
    onlineRoom,
    gameState,
    animation,
    activeEmotes,
    myPlayerId: activeControlledPlayerId,
    isPassAndPlay,
    lastError,
    clearError: () => setLastError(null),
    startOfflineGame,
    createOnlineRoom,
    joinOnlineRoom,
    toggleReady,
    updateRoomRules,
    addBotToRoom,
    removeBotFromRoom,
    startOnlineMatch,
    sendChat,
    sendEmote,
    leaveToLobby,
    dispatchAction,
  };
}

function playSoundForAction(action: GameAction, nextState?: GameState): void {
  if (nextState?.phase === 'GAME_OVER') {
    sound.playWin();
    return;
  }
  switch (action.type) {
    case 'ROLL_DICE':
      sound.playDice();
      break;
    case 'BUY_PROPERTY':
    case 'BUILD_HOUSE':
      sound.playBuy();
      break;
    case 'START_AUCTION':
    case 'PLACE_BID':
      sound.playAuction();
      break;
    case 'ACKNOWLEDGE_CARD':
      sound.playCard();
      break;
    case 'PAY_JAIL_FINE':
    case 'MORTGAGE_PROPERTY':
    case 'UNMORTGAGE_PROPERTY':
    case 'SELL_HOUSE':
    case 'RESOLVE_DEBT':
      sound.playCash();
      break;
    case 'DECLARE_BANKRUPTCY':
      sound.playJail();
      break;
    default:
      break;
  }
}
