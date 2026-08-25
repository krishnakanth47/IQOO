import React, { useMemo } from 'react';
import { TiltState } from '../engine/tiltEngine';
import { TILT_COLORS, TILT_STATE_LABEL } from '../utils/constants';
import clsx from 'clsx';

interface TiltGaugeProps {
  score: number; // 0–100
  state: TiltState;
  confidence: number;
  size?: 'sm' | 'md' | 'lg';
}

export const TiltGauge: React.FC<TiltGaugeProps> = ({
  score,
  state,
  confidence,
  size = 'md',
}) => {
  const color = TILT_COLORS[state];
  const label = TILT_STATE_LABEL[state];

  // SVG arc parameters
  const cx = 60;
  const cy = 60;
  const r = 48;
  const strokeWidth = 6;
  const circumference = 2 * Math.PI * r;
  // We show a 270-degree arc (from 135deg to 45deg going clockwise)
  const arcLength = (circumference * 270) / 360;
  const offset = arcLength - (arcLength * Math.min(score, 100)) / 100;

  const sizePx = size === 'lg' ? 140 : size === 'md' ? 120 : 90;

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative" style={{ width: sizePx, height: sizePx }}>
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full"
          role="img"
          aria-label={`Tilt risk gauge: ${score}% — ${label}`}
        >
          {/* Background track */}
          <circle
            cx={cx} cy={cy} r={r}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth={strokeWidth}
            strokeDasharray={`${arcLength} ${circumference}`}
            strokeDashoffset={0}
            strokeLinecap="round"
            transform="rotate(135 60 60)"
          />

          {/* Score arc */}
          <circle
            cx={cx} cy={cy} r={r}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={`${arcLength} ${circumference}`}
            strokeDashoffset={offset}
            strokeLinecap="round"
            transform="rotate(135 60 60)"
            style={{
              transition: 'stroke-dashoffset 0.6s ease, stroke 0.4s ease',
              filter: `drop-shadow(0 0 6px ${color}88)`,
            }}
          />

          {/* Score text */}
          <text
            x="60" y="55"
            textAnchor="middle"
            dominantBaseline="middle"
            fill={color}
            fontSize={size === 'lg' ? '22' : '18'}
            fontFamily="Orbitron, monospace"
            fontWeight="700"
          >
            {score}%
          </text>

          {/* State label */}
          <text
            x="60" y="72"
            textAnchor="middle"
            dominantBaseline="middle"
            fill="rgba(255,255,255,0.5)"
            fontSize="7"
            fontFamily="Rajdhani, sans-serif"
            fontWeight="600"
            letterSpacing="1"
          >
            TILT RISK
          </text>
        </svg>

        {/* Pulsing glow for high states */}
        {(state === 'ELEVATED' || state === 'HIGH') && (
          <div
            className="absolute inset-0 rounded-full animate-tiltPulse pointer-events-none"
            style={{
              boxShadow: `0 0 20px ${color}40`,
            }}
          />
        )}
      </div>

      {/* State badge */}
      <div
        className="px-3 py-0.5 rounded-full border text-center"
        style={{
          borderColor: `${color}50`,
          backgroundColor: `${color}15`,
        }}
      >
        <span
          className="label-tag text-[11px]"
          style={{ color }}
        >
          {label}
        </span>
      </div>

      {/* Confidence indicator */}
      {confidence > 0 && (
        <span className="label-tag text-[9px] text-gray-500">
          CONFIDENCE {Math.round(confidence * 100)}%
        </span>
      )}
    </div>
  );
};
