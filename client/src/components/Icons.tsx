import React from 'react';
import { TokenId } from '@shared/types';

interface IconProps {
  size?: number;
  className?: string;
  color?: string;
}

export const TokenIcon: React.FC<{ token: TokenId; size?: number; color?: string }> = ({
  token,
  size = 20,
  color = 'currentColor',
}) => {
  switch (token) {
    case 'tophat':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <path d="M5 17h14v2H5z" fill={color} stroke="#1A1D24" strokeWidth="1.5" />
          <path d="M7 17l1-11h8l1 11H7z" fill={color} stroke="#1A1D24" strokeWidth="1.5" />
          <path d="M7.6 13.5h8.8" stroke="#F3EFE6" strokeWidth="1.8" />
        </svg>
      );
    case 'car':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <path
            d="M3 14l2-5h10l3 3h3v4H3v-2z"
            fill={color}
            stroke="#1A1D24"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle cx="7.5" cy="17" r="2.2" fill="#F3EFE6" stroke="#1A1D24" strokeWidth="1.5" />
          <circle cx="16.5" cy="17" r="2.2" fill="#F3EFE6" stroke="#1A1D24" strokeWidth="1.5" />
        </svg>
      );
    case 'ship':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <path
            d="M3 15h18l-2.5 4h-13L3 15z"
            fill={color}
            stroke="#1A1D24"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M8 15V9h5v6" fill={color} stroke="#1A1D24" strokeWidth="1.5" />
          <path d="M10.5 9V5.5" stroke="#1A1D24" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M13 11.5h4.5l-1.5 3.5" fill={color} stroke="#1A1D24" strokeWidth="1.4" />
        </svg>
      );
    case 'dog':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <path
            d="M5 17v-5l2-3 2 1 2-3 2 2h4l2 2-1.5 2H17v4h-2.5v-2.5h-5V17H5z"
            fill={color}
            stroke="#1A1D24"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle cx="15.5" cy="10.5" r="0.9" fill="#F3EFE6" />
        </svg>
      );
    case 'boot':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <path
            d="M7 5h6v8l5 2.2V19H6V5h1z"
            fill={color}
            stroke="#1A1D24"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M6 16.5h12" stroke="#F3EFE6" strokeWidth="1.4" />
        </svg>
      );
    case 'thimble':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <path
            d="M7 18l1.6-11.5C9 5 15 5 15.4 6.5L17 18H7z"
            fill={color}
            stroke="#1A1D24"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M6 18h12v1.8H6z" fill={color} stroke="#1A1D24" strokeWidth="1.4" />
          <circle cx="10.5" cy="10" r="0.9" fill="#F3EFE6" />
          <circle cx="13.5" cy="10" r="0.9" fill="#F3EFE6" />
          <circle cx="12" cy="13" r="0.9" fill="#F3EFE6" />
        </svg>
      );
  }
};

export const DieFace: React.FC<{ value: number; size?: number; rolling?: boolean }> = ({
  value,
  size = 44,
  rolling = false,
}) => {
  const pips: Record<number, Array<[number, number]>> = {
    1: [[12, 12]],
    2: [
      [7, 7],
      [17, 17],
    ],
    3: [
      [7, 7],
      [12, 12],
      [17, 17],
    ],
    4: [
      [7, 7],
      [17, 7],
      [7, 17],
      [17, 17],
    ],
    5: [
      [7, 7],
      [17, 7],
      [12, 12],
      [7, 17],
      [17, 17],
    ],
    6: [
      [7, 6.5],
      [17, 6.5],
      [7, 12],
      [17, 12],
      [7, 17.5],
      [17, 17.5],
    ],
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={rolling ? 'die-rolling' : ''}
    >
      <rect
        x="1.5"
        y="1.5"
        width="21"
        height="21"
        rx="4.5"
        fill="#FFFFFF"
        stroke="#1A1D24"
        strokeWidth="1.8"
      />
      {(pips[value] ?? pips[1]).map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r="2.1" fill="#1A1D24" />
      ))}
    </svg>
  );
};

export const HouseIcon: React.FC<IconProps> = ({ size = 12, color = '#228B4E' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
    <path
      d="M2 8L8 2.5L14 8V14H2V8Z"
      fill={color}
      stroke="#1A1D24"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </svg>
);

export const HotelIcon: React.FC<IconProps> = ({ size = 14, color = '#D93829' }) => (
  <svg width={size} height={size} viewBox="0 0 18 16" fill="none">
    <path
      d="M1.5 7L9 2L16.5 7V14.5H1.5V7Z"
      fill={color}
      stroke="#1A1D24"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <rect x="7" y="9" width="4" height="5.5" fill="#F3EFE6" />
  </svg>
);

export const TrainIcon: React.FC<IconProps> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <rect x="5" y="4" width="14" height="13" rx="2.5" stroke="#1A1D24" strokeWidth="1.8" fill="#E5DFD2" />
    <path d="M5 11h14" stroke="#1A1D24" strokeWidth="1.6" />
    <circle cx="8.5" cy="14" r="1.2" fill="#1A1D24" />
    <circle cx="15.5" cy="14" r="1.2" fill="#1A1D24" />
    <path d="M8 17l-2 3M16 17l2 3" stroke="#1A1D24" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const UtilityIcon: React.FC<{ isElectric: boolean; size?: number }> = ({
  isElectric,
  size = 18,
}) =>
  isElectric ? (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M13 2L5 14h6l-1 8 9-12h-6l0-8z"
        fill="#F2C94C"
        stroke="#1A1D24"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  ) : (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M12 3C12 3 6 10.5 6 14.5A6 6 0 0018 14.5C18 10.5 12 3 12 3Z"
        fill="#7CC6E8"
        stroke="#1A1D24"
        strokeWidth="1.7"
      />
    </svg>
  );

export const ChanceIcon: React.FC<IconProps> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path
      d="M9.5 9a3 3 0 115.2 2c-.9.9-2.2 1.4-2.2 2.8v.7"
      stroke="#E65A28"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    <circle cx="12.5" cy="18.2" r="1.5" fill="#E65A28" />
  </svg>
);

export const ChestIcon: React.FC<IconProps> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <rect x="3" y="8" width="18" height="11" rx="2" fill="#E8BE2E" stroke="#1A1D24" strokeWidth="1.7" />
    <path d="M3 12h18" stroke="#1A1D24" strokeWidth="1.6" />
    <rect x="10" y="10.5" width="4" height="3.5" rx="0.8" fill="#F3EFE6" stroke="#1A1D24" strokeWidth="1.4" />
  </svg>
);

export const SoundIcon: React.FC<{ muted: boolean; size?: number }> = ({ muted, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    {muted ? (
      <>
        <line x1="23" y1="9" x2="17" y2="15" />
        <line x1="17" y1="9" x2="23" y2="15" />
      </>
    ) : (
      <>
        <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
        <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
      </>
    )}
  </svg>
);
