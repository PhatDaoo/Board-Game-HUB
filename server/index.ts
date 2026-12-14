import cors from 'cors';
import express from 'express';
import { createServer } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import { EmoteId, GameAction, GameRules, TokenId } from '../shared/types';
import { RoomManager } from './roomManager';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3001);

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'web-monopoly-server' });
});

const clientDist = path.resolve(__dirname, '../dist/client');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

const roomManager = new RoomManager(io);

io.on('connection', (socket) => {
  socket.on(
    'room:create',
    (
      payload: { name: string; token?: TokenId; rules?: Partial<GameRules> },
      cb?: (res: unknown) => void,
    ) => {
      const result = roomManager.createRoom(socket, payload);
      cb?.(result);
    },
  );

  socket.on(
    'room:join',
    (
      payload: { code: string; name: string; token?: TokenId; sessionToken?: string },
      cb?: (res: unknown) => void,
    ) => {
      const result = roomManager.joinRoom(socket, payload);
      cb?.(result);
    },
  );

  socket.on('room:toggleReady', () => {
    roomManager.toggleReady(socket);
  });

  socket.on('room:updateRules', (rules: Partial<GameRules>) => {
    roomManager.updateRules(socket, rules);
  });

  socket.on('room:addBot', (cb?: (res: unknown) => void) => {
    const res = roomManager.addBot(socket);
    cb?.(res);
  });

  socket.on('room:removeBot', (botId: string) => {
    roomManager.removeBot(socket, botId);
  });

  socket.on('room:start', (cb?: (res: unknown) => void) => {
    const res = roomManager.startGame(socket);
    cb?.(res);
  });

  socket.on('room:leave', () => {
    roomManager.leaveCurrentRoom(socket);
  });

  socket.on('room:chat', (text: string) => {
    roomManager.sendChat(socket, text);
  });

  socket.on('room:emote', (emoteId: EmoteId) => {
    roomManager.sendEmote(socket, emoteId);
  });

  socket.on('game:action', (action: GameAction, cb?: (res: unknown) => void) => {
    const res = roomManager.handleGameAction(socket, action);
    cb?.(res);
  });

  socket.on('disconnect', () => {
    roomManager.handleDisconnect(socket);
  });
});

httpServer.listen(PORT, () => {
  console.log(`[Monopoly Server] Listening on http://localhost:${PORT}`);
});
