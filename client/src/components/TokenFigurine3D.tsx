import React from 'react';
import { TokenId } from '@shared/types';

interface TokenFigurine3DProps {
  token: TokenId;
  color: string;
  uid: string;
  size?: number;
}

/**
 * Safari/WebKit-safe 3D sculpted tabletop figurines using layered solid fills,
 * specular highlight overlays, and shadow facets (zero url(#id) gradient refs
 * that break inside preserve-3d layers when hopping between tiles).
 */
export const TokenFigurine3D: React.FC<TokenFigurine3DProps> = ({
  token,
  color,
  size = 38,
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className="figurine-svg"
      aria-hidden="true"
    >
      {token === 'tophat' && (
        <g>
          <ellipse cx="24" cy="36.5" rx="18" ry="6.2" fill="#151820" />
          <ellipse cx="24" cy="34.5" rx="18" ry="6" fill={color} stroke="#14171f" strokeWidth="1.5" />
          <ellipse cx="24" cy="34.5" rx="17" ry="5.2" fill="#0f131a" fillOpacity="0.22" />
          <path
            d="M12.5 33.5 L10.5 13.5 C10.5 10.2 37.5 10.2 37.5 13.5 L35.5 33.5 C35.5 36.5 12.5 36.5 12.5 33.5 Z"
            fill={color}
            stroke="#14171f"
            strokeWidth="1.5"
          />
          {/* Right shadow facet */}
          <path
            d="M25 11.2 C31 11.4 37.5 12 37.5 13.5 L35.5 33.5 C35.5 35.2 29.5 36 25 36 Z"
            fill="#0f131a"
            fillOpacity="0.26"
          />
          {/* Silk ribbon band */}
          <path
            d="M12.1 28.2 C16.5 30.8 31.5 30.8 35.9 28.2 L35.5 32.8 C31.2 35.4 16.8 35.4 12.5 32.8 Z"
            fill="#f59e0b"
            stroke="#14171f"
            strokeWidth="1.1"
          />
          <ellipse cx="24" cy="13.2" rx="13.5" ry="4.2" fill={color} stroke="#14171f" strokeWidth="1.4" />
          <ellipse cx="24" cy="13.2" rx="12.2" ry="3.4" fill="#ffffff" fillOpacity="0.2" />
          <path
            d="M16.5 16.5 L17.5 28"
            stroke="#ffffff"
            strokeOpacity="0.6"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>
      )}

      {token === 'car' && (
        <g>
          <ellipse cx="14" cy="28" rx="4.5" ry="5.5" fill="#181b22" stroke="#0f1117" strokeWidth="1.3" />
          <ellipse cx="34" cy="24" rx="4" ry="5" fill="#181b22" stroke="#0f1117" strokeWidth="1.3" />
          <path
            d="M7 29 L14 21 L35 19 L43 24 L42 30 L28 34 L10 34 Z"
            fill={color}
            stroke="#14171f"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Top specular highlight */}
          <path d="M14.5 21.5 L34.5 19.8 L41 23.8 L12 27.5 Z" fill="#ffffff" fillOpacity="0.22" />
          {/* Lower side shadow */}
          <path d="M10 30 L42 26 L42 30 L28 34 L10 34 Z" fill="#0f131a" fillOpacity="0.3" />
          <ellipse cx="22.5" cy="22.5" rx="6.2" ry="3.2" fill="#1e2430" stroke="#14171f" strokeWidth="1.2" />
          <path
            d="M25.5 21 L29 17.5 L31.5 20.5 Z"
            fill="#bae6fd"
            stroke="#14171f"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          <path
            d="M41.5 24 L43.5 25 L42.5 29.5 L40.5 29 Z"
            fill="#cbd5e1"
            stroke="#14171f"
            strokeWidth="1"
          />
          <ellipse cx="15" cy="34" rx="5.5" ry="6.2" fill="#1e222b" stroke="#11141b" strokeWidth="1.5" />
          <ellipse cx="15.5" cy="34" rx="2.7" ry="3.2" fill="#e2e8f0" stroke="#11141b" strokeWidth="1" />
          <ellipse cx="34.5" cy="31.5" rx="5" ry="5.6" fill="#1e222b" stroke="#11141b" strokeWidth="1.5" />
          <ellipse cx="35" cy="31.5" rx="2.4" ry="2.8" fill="#e2e8f0" stroke="#11141b" strokeWidth="1" />
          <path d="M29 22.5 L39 23.8" stroke="#ffffff" strokeOpacity="0.65" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {token === 'ship' && (
        <g>
          <path d="M17 20 L18.5 11 L22 11 L21 20 Z" fill="#cbd5e1" stroke="#14171f" strokeWidth="1.3" />
          <path d="M23.5 19 L25 9.5 L28.5 9.5 L27.5 19 Z" fill="#e2e8f0" stroke="#14171f" strokeWidth="1.3" />
          <path
            d="M15 26 L16.5 17.5 L29.5 17.5 L31 26 Z"
            fill={color}
            stroke="#14171f"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M16.5 17.5 L23 17.5 L23 26 L15 26 Z" fill="#ffffff" fillOpacity="0.2" />
          <path d="M31 24.5 L36 24 L36.5 27 L31 27.5 Z" fill="#cbd5e1" stroke="#14171f" strokeWidth="1.2" />
          <path d="M36 24.8 L42 22.5 M36 26 L42.5 24.2" stroke="#14171f" strokeWidth="1.5" strokeLinecap="round" />
          <path
            d="M5 27 L36 25.5 L45 27.5 L39.5 36.5 L9.5 36.5 Z"
            fill={color}
            stroke="#14171f"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M7.5 32.5 L42 32.5 L39.5 36.5 L9.5 36.5 Z"
            fill="#0f131a"
            fillOpacity="0.34"
            stroke="#14171f"
            strokeWidth="1.1"
          />
          <circle cx="15" cy="30" r="1.2" fill="#f8fafc" />
          <circle cx="21" cy="30" r="1.2" fill="#f8fafc" />
          <circle cx="27" cy="30" r="1.2" fill="#f8fafc" />
          <circle cx="33" cy="30" r="1.2" fill="#f8fafc" />
        </g>
      )}

      {token === 'dog' && (
        <g>
          <rect x="13" y="29" width="4.5" height="9" rx="1.8" fill="#1f2430" stroke="#14171f" strokeWidth="1.2" />
          <rect x="27" y="29" width="4.5" height="9" rx="1.8" fill="#1f2430" stroke="#14171f" strokeWidth="1.2" />
          <path
            d="M11 23 L7.5 14 L12.5 17.5 L14.5 23 Z"
            fill={color}
            stroke="#14171f"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M10 23 C10 19.5 29 19 32 22 L33 38.5 L27 38.5 L26.5 31.5 L17.5 31.5 L17 38.5 L11 38.5 Z"
            fill={color}
            stroke="#14171f"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M11 27 L32.5 27 L33 38.5 L27 38.5 L26.5 31.5 L17.5 31.5 L17 38.5 L11 38.5 Z"
            fill="#0f131a"
            fillOpacity="0.22"
          />
          <path d="M26 20 L33 23.5" stroke="#f59e0b" strokeWidth="3.2" strokeLinecap="round" />
          <path
            d="M26 20.5 L27 10.5 L31 14 L34 10 L35.5 16.5 L42.5 19.5 L41 25 L32 25.5 Z"
            fill={color}
            stroke="#14171f"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M27.5 12 L34.5 16.5 L40 19.5 L31 19 Z" fill="#ffffff" fillOpacity="0.2" />
          <circle cx="34.5" cy="18.2" r="1.3" fill="#ffffff" />
          <circle cx="34.8" cy="18.2" r="0.6" fill="#11141b" />
          <circle cx="42" cy="20.2" r="1.4" fill="#11141b" />
        </g>
      )}

      {token === 'boot' && (
        <g>
          <path
            d="M11 35 L39 35 L38 39 L23 39 L21 37.5 L11 38.5 Z"
            fill="#1b1f29"
            stroke="#11141b"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M12.5 10.5 L25.5 10.5 L26 23.5 L36.5 27.5 C40 29 40.5 34.5 38 35.5 L11.5 35.5 L12.5 10.5 Z"
            fill={color}
            stroke="#14171f"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M12.5 10.5 L19 10.5 L18.5 35.5 L11.5 35.5 Z" fill="#ffffff" fillOpacity="0.18" />
          <path d="M24 23.5 L37 28 C39.5 29.5 40 34.5 38 35.5 L23 35.5 Z" fill="#0f131a" fillOpacity="0.22" />
          <ellipse cx="19" cy="10.8" rx="6.5" ry="2.5" fill="#2a1f1b" stroke="#14171f" strokeWidth="1.4" />
          <path
            d="M23 16 L26.5 16.5 M23.5 19.5 L27 20 M24 23 L27.5 23.5"
            stroke="#f8fafc"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <path
            d="M31.5 28.5 C34.5 29.2 36.2 30.8 36.5 32.5"
            stroke="#ffffff"
            strokeOpacity="0.65"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>
      )}

      {token === 'thimble' && (
        <g>
          <ellipse cx="24" cy="36.5" rx="13.5" ry="4.5" fill="#181c24" />
          <ellipse cx="24" cy="35" rx="13.5" ry="4.2" fill={color} stroke="#14171f" strokeWidth="1.5" />
          <path
            d="M12 34 L15.5 12 C16.5 7 31.5 7 32.5 12 L36 34 C36 37 12 37 12 34 Z"
            fill={color}
            stroke="#14171f"
            strokeWidth="1.5"
          />
          <path d="M24 8.2 C28.5 8.5 32 10 32.5 12 L36 34 C36 35.5 29 36.5 24 36.5 Z" fill="#0f131a" fillOpacity="0.25" />
          <ellipse cx="24" cy="11.5" rx="8.2" ry="3.2" fill="#ffffff" fillOpacity="0.26" />
          {[
            [18.5, 16.5],
            [24, 16],
            [29.5, 16.5],
            [17.5, 21.5],
            [22, 21.2],
            [26.5, 21.2],
            [30.5, 21.5],
            [16.5, 26.8],
            [21.5, 26.5],
            [26.5, 26.5],
            [31.5, 26.8],
          ].map(([cx, cy], i) => (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r="1.35"
              fill="#11141b"
              fillOpacity="0.48"
              stroke="#ffffff"
              strokeOpacity="0.45"
              strokeWidth="0.6"
            />
          ))}
          <path
            d="M16 15 L14.5 30"
            stroke="#ffffff"
            strokeOpacity="0.58"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>
      )}
    </svg>
  );
};
