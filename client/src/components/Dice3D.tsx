import React from 'react';
import { DieLanding } from '../hooks/useBoardAnimation';

interface Dice3DProps {
  value: number;
  phase: 'idle' | 'rolling' | 'result';
  floating: boolean;
  grabbed: boolean;
  landing: DieLanding;
  rollKey: number;
  variant: 'a' | 'b';
}

const PIP_MAP: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function getFaceTransform(value: number, rotZ = 0): string {
  let base = 'rotateX(0deg) rotateY(0deg)';
  switch (value) {
    case 1:
      base = 'rotateX(0deg) rotateY(0deg)';
      break;
    case 2:
      base = 'rotateX(-90deg) rotateY(0deg)';
      break;
    case 3:
      base = 'rotateX(0deg) rotateY(-90deg)';
      break;
    case 4:
      base = 'rotateX(0deg) rotateY(90deg)';
      break;
    case 5:
      base = 'rotateX(90deg) rotateY(0deg)';
      break;
    case 6:
      base = 'rotateX(180deg) rotateY(0deg)';
      break;
  }
  return `rotateZ(${rotZ}deg) ${base}`;
}

const DieFaceGrid: React.FC<{ faceValue: number; faceClass: string }> = ({
  faceValue,
  faceClass,
}) => {
  const active = PIP_MAP[faceValue] ?? PIP_MAP[1];
  return (
    <div className={`die3d-face ${faceClass}`}>
      {Array.from({ length: 9 }).map((_, idx) => (
        <span
          key={idx}
          className={`die3d-pip ${active.includes(idx) ? 'visible' : ''} ${
            faceValue === 1 && idx === 4 ? 'pip-red' : ''
          }`}
        />
      ))}
    </div>
  );
};

export const Dice3D: React.FC<Dice3DProps> = ({
  value,
  phase,
  floating,
  grabbed,
  landing,
  rollKey,
  variant,
}) => {
  const isRolling = phase === 'rolling';
  const posX = floating ? (variant === 'a' ? 44 : 56) : landing.endX;
  const posY = floating ? 50 : landing.endY;

  const style: React.CSSProperties = {
    left: grabbed ? `var(--grab-x-${variant}, ${posX}%)` : `${posX}%`,
    top: grabbed ? `var(--grab-y-${variant}, ${posY}%)` : `${posY}%`,
    ['--dx' as string]: `${(landing.startX - landing.endX) * 6.2}px`,
    ['--dy' as string]: `${(landing.startY - landing.endY) * 6.2}px`,
  };

  return (
    <div
      key={isRolling ? `roll-${rollKey}-${variant}` : `die-${variant}`}
      className={`die3d-board-piece ${floating && !grabbed ? `is-floating-${variant}` : ''} ${
        grabbed ? `is-grabbed-${variant}` : ''
      } ${isRolling ? `is-throwing-${variant}` : ''} ${phase === 'result' ? 'is-result' : ''}`}
      style={style}
    >
      <div className="die3d-shadow" />
      <div className="die3d-bouncer">
        <div
          className={`die3d-cube ${isRolling ? `is-spinning-${variant}` : ''} ${
            floating && !grabbed ? `is-hover-spin-${variant}` : ''
          } ${grabbed ? `is-rattle-spin-${variant}` : ''}`}
          style={{
            transform:
              isRolling || floating || grabbed
                ? undefined
                : getFaceTransform(value, landing.rotZ),
          }}
        >
          <DieFaceGrid faceValue={1} faceClass="face-1" />
          <DieFaceGrid faceValue={6} faceClass="face-6" />
          <DieFaceGrid faceValue={3} faceClass="face-3" />
          <DieFaceGrid faceValue={4} faceClass="face-4" />
          <DieFaceGrid faceValue={2} faceClass="face-2" />
          <DieFaceGrid faceValue={5} faceClass="face-5" />
        </div>
      </div>
    </div>
  );
};
