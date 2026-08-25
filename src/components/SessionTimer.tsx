import React, { useEffect, useState } from 'react';
import { formatSeconds } from '../utils/calculations';

interface SessionTimerProps {
  startMs: number | null;
  compact?: boolean;
}

export const SessionTimer: React.FC<SessionTimerProps> = ({ startMs, compact = false }) => {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!startMs) return;
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startMs) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [startMs]);

  if (compact) {
    return (
      <span className="font-display text-neon-cyan text-sm font-bold">
        {formatSeconds(elapsed)}
      </span>
    );
  }

  return (
    <div className="text-center">
      <div className="label-tag text-[10px] mb-1">SESSION</div>
      <div className="font-display text-2xl font-bold text-white">
        {formatSeconds(elapsed)}
      </div>
    </div>
  );
};
