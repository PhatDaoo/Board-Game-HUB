import { io, Socket } from 'socket.io-client';

const SESSION_KEY = 'monopoly_online_session';

export interface SavedOnlineSession {
  roomCode: string;
  playerId: string;
  sessionToken: string;
  name: string;
}

export function saveOnlineSession(session: SavedOnlineSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(SESSION_KEY);
    } else {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // ignore storage errors
  }
}

export function loadOnlineSession(): SavedOnlineSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SavedOnlineSession;
  } catch {
    return null;
  }
}

let socketInstance: Socket | null = null;

export function getSocket(): Socket {
  if (!socketInstance) {
    const serverUrl = (import.meta as unknown as { env?: Record<string, string> }).env
      ?.VITE_SERVER_URL;
    const isGitHubPages =
      typeof window !== 'undefined' && window.location.hostname.endsWith('github.io');

    socketInstance = io(serverUrl || undefined, {
      autoConnect: Boolean(serverUrl) || !isGitHubPages,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });
  }
  return socketInstance;
}
