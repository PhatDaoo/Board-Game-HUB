import { useCallback, useEffect, useRef, useState } from 'react';
import { GameState } from '@shared/types';
import { sound } from '../services/sound';

export interface DieLanding {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  rotZ: number;
}

export interface PendingThrowInput {
  startX1: number;
  startY1: number;
  startX2: number;
  startY2: number;
  vx: number;
  vy: number;
}

export interface BoardAnimationState {
  displayPositions: Record<string, number>;
  isAnimating: boolean;
  dicePhase: 'idle' | 'rolling' | 'result';
  diceLandings: [DieLanding, DieLanding];
  hoppingPlayerId: string | null;
  hopTick: number;
  rollKey: number;
  setPendingThrow: (input: PendingThrowInput) => void;
}

const DEFAULT_LANDINGS: [DieLanding, DieLanding] = [
  { startX: 44, startY: 50, endX: 43, endY: 52, rotZ: -12 },
  { startX: 56, startY: 50, endX: 57, endY: 48, rotZ: 16 },
];

function generateDiceLandings(
  throwInput: PendingThrowInput | null,
): [DieLanding, DieLanding] {
  const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
  const sX1 = throwInput ? clamp(throwInput.startX1, 15, 85) : 44;
  const sY1 = throwInput ? clamp(throwInput.startY1, 15, 85) : 50;
  const sX2 = throwInput ? clamp(throwInput.startX2, 15, 85) : 56;
  const sY2 = throwInput ? clamp(throwInput.startY2, 15, 85) : 50;

  const midStartX = (sX1 + sX2) / 2;
  const midStartY = (sY1 + sY2) / 2;
  const travelX = throwInput ? clamp(throwInput.vx * 26, -34, 34) : (Math.random() - 0.5) * 34;
  const travelY = throwInput ? clamp(throwInput.vy * 26, -34, 34) : (Math.random() - 0.5) * 34;

  const endX1 = clamp(midStartX + travelX + (Math.random() - 0.5) * 18, 20, 78);
  const endY1 = clamp(midStartY + travelY + (Math.random() - 0.5) * 18, 20, 78);

  let endX2 = clamp(midStartX + travelX + (Math.random() - 0.5) * 26, 20, 78);
  let endY2 = clamp(midStartY + travelY + (Math.random() - 0.5) * 26, 20, 78);
  for (let attempt = 0; attempt < 20; attempt++) {
    if (Math.hypot(endX2 - endX1, endY2 - endY1) >= 15) break;
    const angle = Math.random() * Math.PI * 2;
    endX2 = clamp(endX1 + Math.cos(angle) * 17, 20, 78);
    endY2 = clamp(endY1 + Math.sin(angle) * 17, 20, 78);
  }

  return [
    {
      startX: sX1,
      startY: sY1,
      endX: endX1,
      endY: endY1,
      rotZ: Math.round((Math.random() - 0.5) * 70),
    },
    {
      startX: sX2,
      startY: sY2,
      endX: endX2,
      endY: endY2,
      rotZ: Math.round((Math.random() - 0.5) * 70),
    },
  ];
}

export function useBoardAnimation(game: GameState | null): BoardAnimationState {
  const [displayPositions, setDisplayPositions] = useState<Record<string, number>>({});
  const [isAnimating, setIsAnimating] = useState(false);
  const [dicePhase, setDicePhase] = useState<'idle' | 'rolling' | 'result'>('idle');
  const [diceLandings, setDiceLandings] = useState<[DieLanding, DieLanding]>(DEFAULT_LANDINGS);
  const [hoppingPlayerId, setHoppingPlayerId] = useState<string | null>(null);
  const [hopTick, setHopTick] = useState(0);
  const [rollKey, setRollKey] = useState(0);

  const lastRollLogIdRef = useRef<string | null>(null);
  const lastMoveTimestampRef = useRef<number | null>(null);
  const isAnimatingRef = useRef(false);
  const pendingThrowRef = useRef<PendingThrowInput | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  const setPendingThrow = useCallback((input: PendingThrowInput) => {
    pendingThrowRef.current = input;
  }, []);

  // Latest dice roll log entry (catches both normal moves and failed jail rolls)
  const latestRollLogId = game?.logs.find((l) => l.key === 'ROLLED_DICE')?.id ?? null;

  useEffect(() => {
    if (!game) {
      clearTimers();
      isAnimatingRef.current = false;
      setDisplayPositions({});
      setIsAnimating(false);
      setDicePhase('idle');
      setDiceLandings(DEFAULT_LANDINGS);
      setHoppingPlayerId(null);
      lastRollLogIdRef.current = null;
      lastMoveTimestampRef.current = null;
      return;
    }

    const basePositions: Record<string, number> = {};
    for (const p of game.players) {
      basePositions[p.id] = p.position;
    }

    const hasNewRoll = latestRollLogId !== null && latestRollLogId !== lastRollLogIdRef.current;
    const move = game.lastMove;
    const hasNewMove =
      move !== null && move.steps > 0 && move.timestamp !== lastMoveTimestampRef.current;

    if (!hasNewRoll && !hasNewMove) {
      if (!isAnimatingRef.current) {
        setDisplayPositions(basePositions);
      }
      return;
    }

    if (hasNewRoll) lastRollLogIdRef.current = latestRollLogId;
    if (hasNewMove && move) lastMoveTimestampRef.current = move.timestamp;

    clearTimers();
    isAnimatingRef.current = true;
    setIsAnimating(true);

    // Phase 1: Dice roll across the board + Overhead Result View (if a roll occurred)
    let hopStartDelay = 0;

    if (hasNewRoll) {
      const landings = generateDiceLandings(pendingThrowRef.current);
      pendingThrowRef.current = null;
      setDiceLandings(landings);
      setRollKey((k) => k + 1);
      setDicePhase('rolling');
      sound.playDice();

      const rollDurationMs = 820;
      const resultHoldMs = 640;

      const tResult = window.setTimeout(() => {
        setDicePhase('result');
      }, rollDurationMs);
      timersRef.current.push(tResult);

      hopStartDelay = rollDurationMs + resultHoldMs;
    }

    // Phase 2: Tile-by-tile token hop (if a move occurred)
    if (hasNewMove && move) {
      // Hold moving player visually at origin while dice roll & overhead result displays
      const startPositions = { ...basePositions, [move.playerId]: move.from };
      setDisplayPositions(startPositions);

      const stepMs = move.steps > 14 ? 135 : 260;
      const chaseLeadInMs = 140;

      // Swoop chase camera behind the token at its origin tile first
      const tStartChase = window.setTimeout(() => {
        setDicePhase('idle');
        setHoppingPlayerId(move.playerId);
      }, hopStartDelay);
      timersRef.current.push(tStartChase);

      for (let step = 1; step <= move.steps; step++) {
        const tileAtStep = (move.from + move.direction * step + 40 * 10) % 40;
        const tStep = window.setTimeout(() => {
          setDisplayPositions((prev) => ({
            ...prev,
            [move.playerId]: tileAtStep,
          }));
          setHopTick((n) => n + 1);
          sound.playHop(step);
        }, hopStartDelay + chaseLeadInMs + (step - 1) * stepMs);
        timersRef.current.push(tStep);
      }

      const tFinish = window.setTimeout(() => {
        isAnimatingRef.current = false;
        setDisplayPositions(basePositions);
        setIsAnimating(false);
        setDicePhase('idle');
        setHoppingPlayerId(null);
      }, hopStartDelay + chaseLeadInMs + move.steps * stepMs + 480);
      timersRef.current.push(tFinish);
    } else {
      // Roll only (e.g., failed Jail roll or 3rd doubles -> Jail)
      const tFinish = window.setTimeout(() => {
        isAnimatingRef.current = false;
        setDisplayPositions(basePositions);
        setIsAnimating(false);
        setDicePhase('idle');
      }, hopStartDelay + 120);
      timersRef.current.push(tFinish);
    }
  }, [game, latestRollLogId]);

  useEffect(() => () => clearTimers(), []);

  return {
    displayPositions,
    isAnimating,
    dicePhase,
    diceLandings,
    hoppingPlayerId,
    hopTick,
    rollKey,
    setPendingThrow,
  };
}
