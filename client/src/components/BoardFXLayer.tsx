import React, { useEffect, useRef, useState } from 'react';
import { EmoteId, GameState } from '@shared/types';
import { ActiveEmote } from '../hooks/useGameController';

interface FloatingCashPopup {
  id: string;
  playerId: string;
  delta: number;
  x: number;
  y: number;
}

interface BoardFXLayerProps {
  game: GameState;
  displayPositions: Record<string, number>;
  activeEmotes: ActiveEmote[];
}

function getTilePercentCenter(tileId: number): { x: number; y: number } {
  let col = 11;
  let row = 11;
  if (tileId === 0) {
    col = 11;
    row = 11;
  } else if (tileId < 10) {
    col = 11 - tileId;
    row = 11;
  } else if (tileId === 10) {
    col = 1;
    row = 11;
  } else if (tileId < 20) {
    col = 1;
    row = 11 - (tileId - 10);
  } else if (tileId === 20) {
    col = 1;
    row = 1;
  } else if (tileId < 30) {
    col = 1 + (tileId - 20);
    row = 1;
  } else if (tileId === 30) {
    col = 11;
    row = 1;
  } else {
    col = 11;
    row = 1 + (tileId - 30);
  }
  return {
    x: ((col - 0.5) / 11) * 100,
    y: ((row - 0.5) / 11) * 100,
  };
}

export const EmoteSvg: React.FC<{ emoteId: EmoteId; size?: number }> = ({
  emoteId,
  size = 22,
}) => {
  switch (emoteId) {
    case 'clap':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.6" />
          <path d="M8 14l4-6 4 6-4 3-4-3z" fill="#F59E0B" stroke="#92400E" strokeWidth="1.3" />
          <path d="M12 4v2M6 6l1.5 1.5M18 6l-1.5 1.5" stroke="#D97706" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'laugh':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" fill="#FDE68A" stroke="#1A1D24" strokeWidth="1.6" />
          <path d="M7.5 10l2-1.5L11 10M13 10l1.5-1.5L16.5 10" stroke="#1A1D24" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M7.5 13.5c1 3 8 3 9 0h-9z" fill="#EF4444" stroke="#1A1D24" strokeWidth="1.3" />
        </svg>
      );
    case 'shock':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" fill="#DBEAFE" stroke="#1E40AF" strokeWidth="1.6" />
          <circle cx="9" cy="9.5" r="1.5" fill="#1E3A8A" />
          <circle cx="15" cy="9.5" r="1.5" fill="#1E3A8A" />
          <ellipse cx="12" cy="15.5" rx="2.4" ry="3.2" fill="#1E3A8A" />
        </svg>
      );
    case 'crown':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <path
            d="M3 17l2-9 5 4 2-6 2 6 5-4 2 9H3z"
            fill="#FACC15"
            stroke="#854D0E"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'cool':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" fill="#FDE68A" stroke="#1A1D24" strokeWidth="1.6" />
          <rect x="5.5" y="8.5" width="5.5" height="3.8" rx="1.2" fill="#111827" />
          <rect x="13" y="8.5" width="5.5" height="3.8" rx="1.2" fill="#111827" />
          <path d="M11 10h2M8.5 15.5c1.5 1.4 5.5 1.4 7 0" stroke="#1A1D24" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'fire':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <path
            d="M12 2c2 3.5 6 5.8 6 11a6 6 0 11-12 0c0-3 1.5-5.5 3-7 .2 2 1.2 3 2.5 3C11 6.5 11.2 4 12 2z"
            fill="#F97316"
            stroke="#9A3412"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M12 11c1.5 1.5 2.5 3 2.5 4.8a2.5 2.5 0 01-5 0c0-1.5 1-3 2.5-4.8z" fill="#FEF08A" />
        </svg>
      );
  }
};

export const BoardFXLayer: React.FC<BoardFXLayerProps> = ({
  game,
  displayPositions,
  activeEmotes,
}) => {
  const prevCashRef = useRef<Record<string, number>>({});
  const lastLogIdRef = useRef<string | null>(null);
  const [cashPopups, setCashPopups] = useState<FloatingCashPopup[]>([]);
  const [fireworkBurst, setFireworkBurst] = useState<number>(0);

  // Reset tracked cash when starting a new match
  useEffect(() => {
    prevCashRef.current = {};
    lastLogIdRef.current = null;
    setCashPopups([]);
    setFireworkBurst(0);
  }, [game.id]);

  // Detect cash deltas for 3D floating cash popups
  useEffect(() => {
    const prev = prevCashRef.current;
    const newPopups: FloatingCashPopup[] = [];

    for (const p of game.players) {
      if (typeof prev[p.id] === 'number' && prev[p.id] !== p.cash) {
        const delta = p.cash - prev[p.id];
        const pos = getTilePercentCenter(displayPositions[p.id] ?? p.position);
        newPopups.push({
          id: `cash_${Date.now()}_${p.id}_${Math.random().toString(36).slice(2, 5)}`,
          playerId: p.id,
          delta,
          x: pos.x,
          y: pos.y,
        });
      }
      prev[p.id] = p.cash;
    }

    if (newPopups.length > 0) {
      setCashPopups((cur) => [...cur.slice(-8), ...newPopups]);
      window.setTimeout(() => {
        const ids = new Set(newPopups.map((x) => x.id));
        setCashPopups((cur) => cur.filter((x) => !ids.has(x.id)));
      }, 1500);
    }
  }, [game.players, displayPositions]);

  // Trigger fireworks on Hotel built or Game Over
  useEffect(() => {
    const topLog = game.logs[0];
    if (!topLog || topLog.id === lastLogIdRef.current) return;
    lastLogIdRef.current = topLog.id;
    if (topLog.key === 'BUILT_HOTEL' || topLog.key === 'GAME_WON') {
      setFireworkBurst((n) => n + 1);
      window.setTimeout(() => setFireworkBurst(0), 1800);
    }
  }, [game.logs]);

  return (
    <div className="board-fx-layer">
      {/* 3D Floating Cash Popups */}
      {cashPopups.map((cp) => (
        <div
          key={cp.id}
          className={`fx-cash-popup ${cp.delta > 0 ? 'is-gain' : 'is-loss'}`}
          style={{ left: `${cp.x}%`, top: `${cp.y}%` }}
        >
          {cp.delta > 0 ? `+$${cp.delta}` : `-$${Math.abs(cp.delta)}`}
        </div>
      ))}

      {/* Floating Emote Bubbles above Players */}
      {activeEmotes.map((em) => {
        const player = game.players.find((p) => p.id === em.playerId);
        if (!player || player.bankrupt) return null;
        const pos = getTilePercentCenter(displayPositions[player.id] ?? player.position);
        return (
          <div
            key={em.id}
            className="fx-emote-bubble"
            style={{
              left: `${pos.x}%`,
              top: `${pos.y}%`,
              borderColor: player.color,
            }}
          >
            <EmoteSvg emoteId={em.emoteId} size={24} />
          </div>
        );
      })}

      {/* Fireworks Celebration Particles */}
      {fireworkBurst > 0 && (
        <div key={fireworkBurst} className="fx-fireworks">
          {Array.from({ length: 18 }).map((_, i) => (
            <span
              key={i}
              className="fx-spark"
              style={{
                ['--angle' as string]: `${i * 20}deg`,
                ['--spark-color' as string]: ['#f59e0b', '#ef4444', '#22c55e', '#38bdf8', '#a855f7'][
                  i % 5
                ],
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};
