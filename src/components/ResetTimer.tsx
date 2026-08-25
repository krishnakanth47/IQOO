import React, { useEffect, useState, useCallback } from 'react';
import { DEFAULT_RESET_DURATION_MINUTES } from '../utils/constants';

interface ResetTimerProps {
  durationMinutes?: number;
  onComplete: () => void;
  onSkip: () => void;
}

export const ResetTimer: React.FC<ResetTimerProps> = ({
  durationMinutes = DEFAULT_RESET_DURATION_MINUTES,
  onComplete,
  onSkip,
}) => {
  const totalSeconds = durationMinutes * 60;
  const [remaining, setRemaining] = useState(totalSeconds);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    if (remaining <= 0) {
      setCompleted(true);
      onComplete();
      return;
    }

    const timer = setTimeout(() => {
      setRemaining((r) => r - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [remaining, onComplete]);

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;

  // SVG ring
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const progress = remaining / totalSeconds;
  const offset = circumference * (1 - progress);

  const tips = [
    'Step away from the screen.',
    'Relax your eyes — look at something distant.',
    'Take slow, deep breaths.',
    'Roll your shoulders and neck.',
    'Reset your focus.',
  ];

  const tipIndex = Math.floor((totalSeconds - remaining) / (totalSeconds / tips.length));
  const currentTip = tips[Math.min(tipIndex, tips.length - 1)];

  if (completed) {
    return (
      <div className="text-center animate-fadeInUp">
        <div className="text-5xl mb-4">✅</div>
        <h2
          className="font-display text-2xl font-bold text-neon-green mb-2"
          style={{ textShadow: '0 0 20px rgba(0,255,136,0.5)' }}
        >
          RESET COMPLETE
        </h2>
        <p className="text-gray-300 mb-6">Ready for the next match?</p>
        <button
          className="btn-primary px-8 py-4 text-base w-full max-w-xs"
          onClick={onSkip}
          id="resume-after-reset"
          aria-label="Resume gaming session"
        >
          RESUME SESSION
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-6 animate-fadeIn">
      {/* Countdown ring */}
      <div className="relative">
        <svg width="140" height="140" viewBox="0 0 140 140" role="img" aria-label={`Reset timer: ${minutes}:${String(seconds).padStart(2, '0')} remaining`}>
          {/* Background ring */}
          <circle
            cx="70" cy="70" r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.05)"
            strokeWidth="6"
          />
          {/* Progress ring */}
          <circle
            cx="70" cy="70" r={radius}
            fill="none"
            stroke="#7c3aed"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            transform="rotate(-90 70 70)"
            style={{
              transition: 'stroke-dashoffset 1s linear',
              filter: 'drop-shadow(0 0 8px rgba(124,58,237,0.6))',
            }}
          />
          {/* Time text */}
          <text x="70" y="65" textAnchor="middle" fill="white" fontSize="22" fontFamily="Orbitron,monospace" fontWeight="700">
            {minutes}:{String(seconds).padStart(2, '0')}
          </text>
          <text x="70" y="82" textAnchor="middle" fill="rgba(255,255,255,0.4)" fontSize="9" fontFamily="Rajdhani" letterSpacing="2">
            RESET MODE
          </text>
        </svg>
      </div>

      {/* Tip */}
      <div className="text-center px-4 max-w-xs">
        <p className="text-gray-300 text-base leading-relaxed transition-all duration-500">
          {currentTip}
        </p>
      </div>

      {/* Skip button */}
      <button
        className="btn-secondary px-6 py-3 text-sm"
        onClick={onSkip}
        id="skip-reset"
        aria-label="Skip reset and resume"
      >
        RESUME EARLY
      </button>
    </div>
  );
};
