import React from 'react';
import { GameEventType } from '../utils/types';

interface GameEventLoggerProps {
  onEvent: (type: GameEventType) => void;
}

const EVENTS: { type: GameEventType; label: string; icon: string; positive?: boolean }[] = [
  { type: 'ROUGH_MATCH', label: 'ROUGH MATCH', icon: '💢' },
  { type: 'BAD_PLAY', label: 'BAD PLAY', icon: '❌' },
  { type: 'LOST_FIGHT', label: 'LOST FIGHT', icon: '☠️' },
  { type: 'FRUSTRATED', label: 'FRUSTRATED', icon: '😤' },
  { type: 'GREAT_PLAY', label: 'GREAT PLAY', icon: '⚡', positive: true },
  { type: 'WIN', label: 'WIN', icon: '🏆', positive: true },
];

export const GameEventLogger: React.FC<GameEventLoggerProps> = ({ onEvent }) => {
  return (
    <div>
      <div className="label-tag text-[10px] mb-2">LOG GAME EVENT</div>
      <div className="grid grid-cols-3 gap-2">
        {EVENTS.map((ev) => (
          <button
            key={ev.type}
            onClick={() => onEvent(ev.type)}
            className={`btn-event ${ev.positive ? 'btn-event-positive' : ''}`}
            aria-label={`Log ${ev.label} event`}
            id={`event-btn-${ev.type.toLowerCase()}`}
          >
            <span className="text-base">{ev.icon}</span>
            <span className="text-[9px] font-gaming leading-tight text-center">{ev.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
