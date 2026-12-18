import React, { useEffect, useRef, useState } from 'react';
import { BOARD_TILES, COLOR_GROUP_HEX } from '@shared/boardData';
import { getTileDisplayName, getTileShortName } from '@shared/mapThemes';
import { MARKET_EVENTS_META } from '@shared/powerCards';
import { BoardTile, GameState, Player } from '@shared/types';
import { BoardAnimationState, PendingThrowInput } from '../hooks/useBoardAnimation';
import { ActiveEmote } from '../hooks/useGameController';
import { useI18n } from '../i18n/LanguageContext';
import { BoardFXLayer } from './BoardFXLayer';
import { Dice3D } from './Dice3D';
import {
  ChanceIcon,
  ChestIcon,
  HotelIcon,
  HouseIcon,
  TrainIcon,
  UtilityIcon,
} from './Icons';
import { TokenFigurine3D } from './TokenFigurine3D';

interface MonopolyBoardProps {
  game: GameState;
  animation: BoardAnimationState;
  activeEmotes: ActiveEmote[];
  view3D: boolean;
  canRollNow: boolean;
  onThrowDice: (input: PendingThrowInput) => void;
  onSelectTile: (tileId: number) => void;
}

function getTileGridPosition(tileId: number): {
  gridColumn: number;
  gridRow: number;
  side: 'corner' | 'bottom' | 'left' | 'top' | 'right';
} {
  if (tileId === 0) return { gridColumn: 11, gridRow: 11, side: 'corner' };
  if (tileId > 0 && tileId < 10) return { gridColumn: 11 - tileId, gridRow: 11, side: 'bottom' };
  if (tileId === 10) return { gridColumn: 1, gridRow: 11, side: 'corner' };
  if (tileId > 10 && tileId < 20)
    return { gridColumn: 1, gridRow: 11 - (tileId - 10), side: 'left' };
  if (tileId === 20) return { gridColumn: 1, gridRow: 1, side: 'corner' };
  if (tileId > 20 && tileId < 30)
    return { gridColumn: 1 + (tileId - 20), gridRow: 1, side: 'top' };
  if (tileId === 30) return { gridColumn: 11, gridRow: 1, side: 'corner' };
  return { gridColumn: 11, gridRow: 1 + (tileId - 30), side: 'right' };
}

function getChaseCameraYaw(tileId: number, direction: 1 | -1): number {
  // Base clockwise travel yaw so camera sits behind the token looking forward into the horizon
  let baseYaw = 0;
  if (tileId >= 0 && tileId < 10) baseYaw = 90; // moving left -> rotate +90deg so left points UP
  else if (tileId >= 10 && tileId < 20) baseYaw = 0; // moving up -> 0deg
  else if (tileId >= 20 && tileId < 30) baseYaw = -90; // moving right -> -90deg
  else baseYaw = -180; // moving down -> -180deg
  return direction === 1 ? baseYaw : baseYaw + 180;
}

function shortestAngleTarget(currentDeg: number, targetMod360: number): number {
  const diff = ((((targetMod360 - currentDeg) % 360) + 540) % 360) - 180;
  return currentDeg + diff;
}

export const MonopolyBoard: React.FC<MonopolyBoardProps> = ({
  game,
  animation,
  activeEmotes,
  view3D,
  canRollNow,
  onThrowDice,
  onSelectTile,
}) => {
  const { t, pick, locale } = useI18n();
  const currentPlayer = game.players[game.currentPlayerIndex];
  const mapTheme = game.rules.mapTheme;

  // Real-time hold & drag dice state (follows finger 1:1 via rAF)
  const [isGrabbingDice, setIsGrabbingDice] = useState(false);
  const diceLayerRef = useRef<HTMLDivElement | null>(null);
  const diceGrabRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startClientX: number;
    startClientY: number;
    curX: number;
    curY: number;
    samples: Array<{ x: number; y: number; t: number }>;
  }>({
    active: false,
    pointerId: null,
    startClientX: 0,
    startClientY: 0,
    curX: 50,
    curY: 50,
    samples: [],
  });
  const diceRafRef = useRef<number | null>(null);

  // Interactive 3D orbit & zoom camera state (live drag/pinch updates DOM via rAF for 60-120fps)
  const [yaw, setYaw] = useState(0);
  const [pitch, setPitch] = useState(30);
  const [userZoom, setUserZoom] = useState(1);
  const [followCam, setFollowCam] = useState(true);
  const [faceToFace, setFaceToFace] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const boardFrameRef = useRef<HTMLDivElement | null>(null);
  const liveCamRef = useRef({ yaw: 0, pitch: 30, zoom: 1 });
  const lastChaseYawRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{ active: boolean; startDist: number; startZoom: number }>({
    active: false,
    startDist: 0,
    startZoom: 1,
  });

  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    moved: boolean;
    startX: number;
    startY: number;
    startYaw: number;
    startPitch: number;
  }>({
    active: false,
    pointerId: null,
    moved: false,
    startX: 0,
    startY: 0,
    startYaw: 0,
    startPitch: 30,
  });

  const suppressClickRef = useRef(false);

  useEffect(() => {
    liveCamRef.current = { yaw, pitch, zoom: userZoom };
  }, [yaw, pitch, userZoom]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (diceRafRef.current !== null) cancelAnimationFrame(diceRafRef.current);
    };
  }, []);

  const clampZoom = (z: number) => Math.max(0.7, Math.min(1.85, z));

  const applyLiveTransform = (nextYaw: number, nextPitch: number, nextZoom: number) => {
    const el = boardFrameRef.current;
    if (!el) return;
    const effectiveZoom = (view3D ? 0.92 : 1) * nextZoom;
    el.style.transform = view3D
      ? `scale(${effectiveZoom}) rotateX(${nextPitch}deg) rotateZ(${nextYaw}deg) translate3d(0%, 0%, 0)`
      : `scale(${effectiveZoom}) translate3d(0%, 0%, 0)`;
    el.style.setProperty('--board-yaw', `${nextYaw}deg`);
    el.style.setProperty('--board-pitch', `${nextPitch}deg`);
  };

  // Non-passive wheel zoom for desktop mouse/trackpad
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = -e.deltaY * 0.0012;
      setUserZoom((prev) => clampZoom(prev + delta));
    };
    vp.addEventListener('wheel', onWheel, { passive: false });
    return () => vp.removeEventListener('wheel', onWheel);
  }, []);

  const getPinchDistance = (): number => {
    const pts = Array.from(activePointersRef.current.values());
    if (pts.length < 2) return 0;
    return Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('.camera-hud')) return;
    if ((e.target as HTMLElement).closest('.dice-throw-zone')) return;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 2) {
      // Transition to 2-finger pinch-to-zoom
      dragRef.current.active = false;
      pinchRef.current = {
        active: true,
        startDist: Math.max(10, getPinchDistance()),
        startZoom: liveCamRef.current.zoom,
      };
      setIsDragging(true);
      return;
    }

    if (!view3D) return;
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      startYaw: liveCamRef.current.yaw,
      startPitch: liveCamRef.current.pitch,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (pinchRef.current.active && activePointersRef.current.size >= 2) {
      const dist = getPinchDistance();
      const ratio = dist / pinchRef.current.startDist;
      const nextZoom = clampZoom(pinchRef.current.startZoom * ratio);
      liveCamRef.current = { ...liveCamRef.current, zoom: nextZoom };
      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = null;
          applyLiveTransform(
            liveCamRef.current.yaw,
            liveCamRef.current.pitch,
            liveCamRef.current.zoom,
          );
        });
      }
      return;
    }

    const d = dragRef.current;
    if (!d.active || !view3D) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved && Math.hypot(dx, dy) > 6) {
      d.moved = true;
      setIsDragging(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore if already captured
      }
    }
    if (d.moved) {
      const nextYaw = d.startYaw - dx * 0.45;
      const nextPitch = Math.max(12, Math.min(54, d.startPitch - dy * 0.25));
      liveCamRef.current = { ...liveCamRef.current, yaw: nextYaw, pitch: nextPitch };
      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = null;
          applyLiveTransform(
            liveCamRef.current.yaw,
            liveCamRef.current.pitch,
            liveCamRef.current.zoom,
          );
        });
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);

    if (pinchRef.current.active && activePointersRef.current.size < 2) {
      pinchRef.current.active = false;
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 80);
      setUserZoom(liveCamRef.current.zoom);
      setIsDragging(false);
    }

    const d = dragRef.current;
    if (!d.active) return;
    if (d.moved) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 70);
      try {
        if (d.pointerId !== null && e.currentTarget.hasPointerCapture(d.pointerId)) {
          e.currentTarget.releasePointerCapture(d.pointerId);
        }
      } catch {
        // ignore
      }
      setYaw(liveCamRef.current.yaw);
      setPitch(liveCamRef.current.pitch);
    }
    d.active = false;
    d.pointerId = null;
    d.moved = false;
    setIsDragging(false);
  };

  const handleTileClick = (tileId: number) => {
    if (suppressClickRef.current) return;
    onSelectTile(tileId);
  };

  // Convert screen pointer coordinates into board-local percentage (0..100), accounting for 3D yaw & pitch
  const screenToBoardPercent = (clientX: number, clientY: number): { x: number; y: number } => {
    const frame = boardFrameRef.current;
    if (!frame) return { x: 50, y: 50 };
    const rect = frame.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const pitchRad = view3D ? (liveCamRef.current.pitch * Math.PI) / 180 : 0;
    const cosP = Math.max(0.45, Math.cos(pitchRad));

    // Normalized offset from board center in screen space (compensating vertical foreshortening)
    const sx = (clientX - cx) / (rect.width * 0.5);
    const sy = (clientY - cy) / (rect.height * 0.5 * cosP);

    // Rotate inversely by board yaw
    const yawRad = (-liveCamRef.current.yaw * Math.PI) / 180;
    const bx = sx * Math.cos(yawRad) - sy * Math.sin(yawRad);
    const by = sx * Math.sin(yawRad) + sy * Math.cos(yawRad);

    return {
      x: Math.max(12, Math.min(88, 50 + bx * 48)),
      y: Math.max(12, Math.min(88, 50 + by * 48)),
    };
  };

  const applyGrabbedDiceDOM = (cx: number, cy: number) => {
    const layer = diceLayerRef.current;
    if (!layer) return;
    layer.style.setProperty('--grab-x-a', `${cx - 4.8}%`);
    layer.style.setProperty('--grab-y-a', `${cy - 1.2}%`);
    layer.style.setProperty('--grab-x-b', `${cx + 4.8}%`);
    layer.style.setProperty('--grab-y-b', `${cy + 1.2}%`);
  };

  // Hold, drag & flick handlers on the floating dice
  const handleDicePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canRollNow) return;
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const pos = screenToBoardPercent(e.clientX, e.clientY);
    const now = performance.now();
    diceGrabRef.current = {
      active: true,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      curX: pos.x,
      curY: pos.y,
      samples: [{ x: pos.x, y: pos.y, t: now }],
    };
    applyGrabbedDiceDOM(pos.x, pos.y);
    setIsGrabbingDice(true);
  };

  const handleDicePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = diceGrabRef.current;
    if (!g.active || !canRollNow) return;
    e.stopPropagation();
    const pos = screenToBoardPercent(e.clientX, e.clientY);
    const now = performance.now();
    g.curX = pos.x;
    g.curY = pos.y;
    g.samples.push({ x: pos.x, y: pos.y, t: now });
    // Keep only recent 100ms of movement for true release flick velocity
    while (g.samples.length > 2 && now - g.samples[0].t > 100) {
      g.samples.shift();
    }
    if (diceRafRef.current === null) {
      diceRafRef.current = requestAnimationFrame(() => {
        diceRafRef.current = null;
        applyGrabbedDiceDOM(diceGrabRef.current.curX, diceGrabRef.current.curY);
      });
    }
  };

  const handleDicePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = diceGrabRef.current;
    if (!g.active || !canRollNow) return;
    e.stopPropagation();
    g.active = false;
    setIsGrabbingDice(false);
    try {
      if (g.pointerId !== null && e.currentTarget.hasPointerCapture(g.pointerId)) {
        e.currentTarget.releasePointerCapture(g.pointerId);
      }
    } catch {
      // ignore
    }

    const first = g.samples[0];
    const last = g.samples[g.samples.length - 1];
    const dt = Math.max(25, last.t - first.t);
    let vx = ((last.x - first.x) / dt) * 14;
    let vy = ((last.y - first.y) / dt) * 14;

    // If user simply tapped or released gently without flicking, add a natural gentle roll impulse
    if (Math.hypot(vx, vy) < 0.25) {
      const angle = Math.random() * Math.PI * 2;
      vx = Math.cos(angle) * 0.75;
      vy = Math.sin(angle) * 0.75;
    }

    onThrowDice({
      startX1: g.curX - 4.8,
      startY1: g.curY - 1.2,
      startX2: g.curX + 4.8,
      startY2: g.curY + 1.2,
      vx,
      vy,
    });
  };

  const playersByTile = new Map<number, Player[]>();
  for (const p of game.players) {
    if (p.bankrupt) continue;
    const visualPos = animation.displayPositions[p.id] ?? p.position;
    const list = playersByTile.get(visualPos) ?? [];
    list.push(p);
    playersByTile.set(visualPos, list);
  }

  const activeVisualPos =
    currentPlayer && !currentPlayer.bankrupt
      ? (animation.displayPositions[currentPlayer.id] ?? currentPlayer.position)
      : -1;

  // Dynamic Camera State:
  // 1) Overhead top-down view while dice roll & show result
  // 2) 3rd-Person Chase Camera zooming in close behind the hopping token
  let panX = 0;
  let panY = 0;
  let effectiveZoom = (view3D ? 0.92 : 1) * userZoom;
  let effectiveYaw = yaw;
  let effectivePitch = pitch;

  const isViewingDice =
    (animation.dicePhase === 'rolling' || animation.dicePhase === 'result') && !isDragging;
  const isFollowingHop =
    followCam &&
    animation.hoppingPlayerId !== null &&
    animation.dicePhase === 'idle' &&
    !isDragging;

  if (isViewingDice) {
    lastChaseYawRef.current = null;
    const [d1, d2] = animation.diceLandings;
    const midX = (d1.endX + d2.endX) / 2;
    const midY = (d1.endY + d2.endY) / 2;
    panX = (50 - midX) * 0.42;
    panY = (50 - midY) * 0.42;
    effectiveZoom = view3D ? 1.12 : 1.08;
    if (view3D) {
      effectivePitch = 7;
    }
  } else if (isFollowingHop && animation.hoppingPlayerId) {
    const hopTileId = animation.displayPositions[animation.hoppingPlayerId];
    if (typeof hopTileId === 'number') {
      const moveDir = game.lastMove?.direction ?? 1;
      const lookTileId = (hopTileId + moveDir + 40) % 40;
      const curPos = getTileGridPosition(hopTileId);
      const aheadPos = getTileGridPosition(lookTileId);

      const focusCol = curPos.gridColumn * 0.8 + aheadPos.gridColumn * 0.2;
      const focusRow = curPos.gridRow * 0.8 + aheadPos.gridRow * 0.2;
      const nx = (focusCol - 6) / 5;
      const ny = (focusRow - 6) / 5;

      panX = -nx * 32;
      panY = -ny * 32;
      effectiveZoom = view3D ? 1.42 : 1.32;

      if (view3D) {
        const targetYaw = getChaseCameraYaw(hopTileId, moveDir);
        const anchorYaw = lastChaseYawRef.current ?? yaw;
        effectiveYaw = shortestAngleTarget(anchorYaw, targetYaw);
        lastChaseYawRef.current = effectiveYaw;
        effectivePitch = 46;
      }
    }
  } else {
    lastChaseYawRef.current = null;
  }

  const isFloatingDice = canRollNow && animation.dicePhase === 'idle' && !animation.isAnimating;

  const boardTransform = view3D
    ? `scale(${effectiveZoom}) rotateX(${effectivePitch}deg) rotateZ(${effectiveYaw}deg) translate3d(${panX}%, ${panY}%, 0)`
    : `scale(${effectiveZoom}) translate3d(${panX}%, ${panY}%, 0)`;

  const boardStyle: React.CSSProperties = {
    transform: boardTransform,
    ['--board-yaw' as string]: `${effectiveYaw}deg`,
    ['--board-pitch' as string]: `${effectivePitch}deg`,
  };

  const renderTileIcon = (tile: BoardTile) => {
    if (tile.type === 'RAILROAD') return <TrainIcon size={16} />;
    if (tile.type === 'UTILITY') return <UtilityIcon isElectric={tile.id === 12} size={16} />;
    if (tile.type === 'CHANCE') return <ChanceIcon size={18} />;
    if (tile.type === 'COMMUNITY_CHEST') return <ChestIcon size={17} />;
    return null;
  };

  return (
    <div
      ref={viewportRef}
      className={`board-viewport ${view3D ? 'mode-3d' : 'mode-2d'} ${
        isDragging ? 'is-dragging' : ''
      }`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <div
        ref={boardFrameRef}
        className={`board-frame ${view3D ? 'view-3d' : ''} ${faceToFace ? 'face-to-face' : ''} ${
          isDragging ? 'no-transition' : ''
        } ${isFollowingHop ? 'is-following' : ''} ${isViewingDice ? 'is-viewing-dice' : ''}`}
        style={boardStyle}
      >
        <div className="monopoly-grid">
        {BOARD_TILES.map((tile) => {
          const pos = getTileGridPosition(tile.id);
          const prop = game.properties[tile.id];
          const owner = prop?.ownerId
            ? game.players.find((p) => p.id === prop.ownerId)
            : undefined;
          const playersHere = playersByTile.get(tile.id) ?? [];
          const isCurrentPos = activeVisualPos === tile.id;
          const isHoppingHere =
            animation.hoppingPlayerId !== null &&
            (animation.displayPositions[animation.hoppingPlayerId] ?? -1) === tile.id;
          const colorHex = tile.colorGroup ? COLOR_GROUP_HEX[tile.colorGroup] : undefined;

          return (
            <div
              key={tile.id}
              data-tile-id={tile.id}
              role="button"
              tabIndex={0}
              onClick={() => handleTileClick(tile.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') handleTileClick(tile.id);
              }}
              className={`board-tile side-${pos.side} type-${tile.type.toLowerCase()} ${
                prop?.mortgaged ? 'is-mortgaged' : ''
              } ${prop && prop.frozenRounds > 0 ? 'is-frozen' : ''} ${
                isCurrentPos ? 'is-highlighted' : ''
              } ${isHoppingHere ? 'is-hopping-tile' : ''}`}
              style={{
                gridColumn: pos.gridColumn,
                gridRow: pos.gridRow,
              }}
              title={getTileDisplayName(tile.id, mapTheme, locale)}
            >
              {colorHex && (
                <div className="tile-color-bar" style={{ backgroundColor: colorHex }}>
                  {prop && prop.houses > 0 && (
                    <div className="tile-buildings">
                      {prop.houses === 5 ? (
                        <HotelIcon size={12} />
                      ) : (
                        Array.from({ length: prop.houses }).map((_, idx) => (
                          <HouseIcon key={idx} size={10} />
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="tile-body">
                {renderTileIcon(tile)}
                <span className="tile-name">{getTileShortName(tile.id, mapTheme, locale)}</span>
                {tile.price && <span className="tile-price">${tile.price}</span>}
                {tile.taxAmount && <span className="tile-price">-${tile.taxAmount}</span>}
                {tile.type === 'GO' && <span className="tile-go-bonus">+$200</span>}
              </div>

              {owner && (
                <span
                  className="tile-owner-dot"
                  style={{ backgroundColor: owner.color }}
                  title={owner.name}
                />
              )}

              {playersHere.length > 0 && (
                <div className="tile-tokens">
                  {playersHere.map((p) => {
                    const isHopping = animation.hoppingPlayerId === p.id;
                    return (
                      <div
                        key={isHopping ? `${p.id}-${animation.hopTick}` : p.id}
                        className={`token3d-wrap ${
                          p.id === currentPlayer.id ? 'active-token-wrap' : ''
                        } ${isHopping ? 'is-hopping' : ''}`}
                        title={p.name}
                      >
                        <span className="token3d-shadow" />
                        <span
                          className={`board-figurine ${
                            p.id === currentPlayer.id ? 'active-figurine' : ''
                          } ${isHopping ? 'token-hop' : ''}`}
                        >
                          <TokenFigurine3D
                            token={p.token}
                            color={p.color}
                            uid={`${p.id}-${tile.id}`}
                            size={playersHere.length > 2 ? 28 : 36}
                          />
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {/* Center Tabletop Area */}
        <div className="board-center">
          <div className="center-decks">
            <div className="card-deck deck-chest">
              <ChestIcon size={24} />
              <span>{t('chestCard')}</span>
            </div>
            <div className="card-deck deck-chance">
              <ChanceIcon size={24} />
              <span>{t('chanceCard')}</span>
            </div>
          </div>

          <div className="center-emblem">
            <div className="emblem-banner">
              {mapTheme === 'vietnam' ? 'VN MONOPOLY' : 'MONOPOLY'}
            </div>
            <div className="center-turn-pill">
              <span
                className="turn-dot"
                style={{ backgroundColor: currentPlayer?.color ?? '#1A1D24' }}
              />
              <span>
                {t('roundLabel')} {game.roundNumber} • <strong>{currentPlayer?.name}</strong>
              </span>
            </div>
            {game.activeMarketEvent && (
              <div
                className="market-event-banner"
                style={{
                  borderColor: MARKET_EVENTS_META[game.activeMarketEvent.kind].accent,
                }}
              >
                <strong>{pick(MARKET_EVENTS_META[game.activeMarketEvent.kind].name)}</strong>
                <span>{pick(MARKET_EVENTS_META[game.activeMarketEvent.kind].description)}</span>
              </div>
            )}
          </div>

          <div className="center-bank-bar">
            <span>
              <HouseIcon size={12} /> {t('housesLeft')}: <strong>{game.bankHouses}</strong>
            </span>
            <span>
              <HotelIcon size={13} /> {t('hotelsLeft')}: <strong>{game.bankHotels}</strong>
            </span>
            {game.rules.freeParkingJackpot && (
              <span className="jackpot-pill">
                {t('freeParkingPot')}: <strong>${game.freeParkingPot}</strong>
              </span>
            )}
          </div>
          </div>

          {/* Full-Board Free-Rolling & Floating 3D Dice Layer */}
          <div ref={diceLayerRef} className={`board-dice-layer ${isGrabbingDice ? 'is-grabbing' : ''}`}>
            <Dice3D
              value={game.dice ? game.dice[0] : 5}
              phase={animation.dicePhase}
              floating={isFloatingDice}
              grabbed={isGrabbingDice}
              landing={animation.diceLandings[0]}
              rollKey={animation.rollKey}
              variant="a"
            />
            <Dice3D
              value={game.dice ? game.dice[1] : 2}
              phase={animation.dicePhase}
              floating={isFloatingDice}
              grabbed={isGrabbingDice}
              landing={animation.diceLandings[1]}
              rollKey={animation.rollKey}
              variant="b"
            />

            {isFloatingDice && (
              <div
                className="dice-throw-zone"
                onPointerDown={handleDicePointerDown}
                onPointerMove={handleDicePointerMove}
                onPointerUp={handleDicePointerUp}
                onPointerCancel={handleDicePointerUp}
              />
            )}
          </div>

          <BoardFXLayer
            game={game}
            displayPositions={animation.displayPositions}
            activeEmotes={activeEmotes}
          />
        </div>
      </div>

      {animation.dicePhase === 'result' && game.dice && (
        <div className="dice-result-badge">
          <strong>
            {game.dice[0]} + {game.dice[1]} = {game.dice[0] + game.dice[1]}
          </strong>
          {game.dice[0] === game.dice[1] && <span className="doubles-tag">DOUBLES!</span>}
        </div>
      )}

      {/* Floating Camera Controls HUD */}
      <div className="camera-hud">
        {view3D && (
          <>
            <button
              type="button"
              className="cam-btn"
              onClick={() => setYaw((y) => y - 90)}
              title={t('camRotateLeft')}
            >
              ↺ 90°
            </button>
            <button
              type="button"
              className="cam-btn"
              onClick={() => setYaw((y) => y + 90)}
              title={t('camRotateRight')}
            >
              ↻ 90°
            </button>
            <button
              type="button"
              className="cam-btn"
              onClick={() => {
                setYaw(0);
                setPitch(30);
                setUserZoom(1);
              }}
              title={t('camReset')}
            >
              {t('camReset')}
            </button>
          </>
        )}
        <div className="cam-zoom-group">
          <button
            type="button"
            className="cam-btn"
            onClick={() => setUserZoom((z) => clampZoom(z - 0.15))}
            aria-label="Zoom out"
          >
            −
          </button>
          <span className="cam-zoom-val">{Math.round(userZoom * 100)}%</span>
          <button
            type="button"
            className="cam-btn"
            onClick={() => setUserZoom((z) => clampZoom(z + 0.15))}
            aria-label="Zoom in"
          >
            +
          </button>
        </div>
        <button
          type="button"
          className={`cam-btn ${followCam ? 'active' : ''}`}
          onClick={() => setFollowCam((f) => !f)}
        >
          {followCam ? t('camFollowOn') : t('camFollowOff')}
        </button>
        <button
          type="button"
          className={`cam-btn ${faceToFace ? 'active' : ''}`}
          onClick={() => setFaceToFace((v) => !v)}
        >
          {locale === 'vi' ? 'Đối Mặt' : 'Face-to-Face'}
        </button>
        {view3D && <span className="cam-hint">{t('camDragHint')}</span>}
      </div>
    </div>
  );
};
