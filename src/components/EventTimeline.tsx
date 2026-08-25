import React from 'react';
import { GameEvent, GameEventType } from '../utils/types';
import { formatSeconds } from '../utils/calculations';

interface EventTimelineProps {
  events: GameEvent[];
  sessionStartMs: number;
  resets?: number[];
  interventions?: number[];
  compact?: boolean;
}

const EVENT_CONFIG: Partial<Record<GameEventType, { label: string; icon: string; color: string }>> = {
  ROUGH_MATCH: { label: 'Rough Match', icon: '💢', color: '#ff6b35' },
  BAD_PLAY: { label: 'Bad Play', icon: '❌', color: '#ff6b35' },
  LOST_FIGHT: { label: 'Lost Fight', icon: '☠️', color: '#ff6b35' },
  FRUSTRATED: { label: 'Frustrated', icon: '😤', color: '#ff1744' },
  GREAT_PLAY: { label: 'Great Play', icon: '⚡', color: '#00ff88' },
  WIN: { label: 'Win', icon: '🏆', color: '#00ff88' },
};

export const EventTimeline: React.FC<EventTimelineProps> = ({
  events,
  sessionStartMs,
  resets = [],
  interventions = [],
  compact = false,
}) => {
  // Build unified timeline
  const items: { time: number; label: string; icon: string; color: string; type: string }[] = [];

  items.push({
    time: 0,
    label: 'Session Started',
    icon: '🎮',
    color: '#00f5ff',
    type: 'system',
  });

  for (const ev of events) {
    const cfg = EVENT_CONFIG[ev.type];
    if (cfg) {
      items.push({
        time: ev.timestamp / 1000,
        label: cfg.label,
        icon: cfg.icon,
        color: cfg.color,
        type: 'event',
      });
    }
  }

  for (const r of resets) {
    items.push({
      time: (r - sessionStartMs) / 1000,
      label: 'Smart Reset',
      icon: '🔄',
      color: '#7c3aed',
      type: 'reset',
    });
  }

  for (const iv of interventions) {
    items.push({
      time: (iv - sessionStartMs) / 1000,
      label: 'Tilt Alert',
      icon: '⚠️',
      color: '#ffd600',
      type: 'intervention',
    });
  }

  items.sort((a, b) => a.time - b.time);

  const displayItems = compact ? items.slice(-6) : items;

  if (items.length <= 1) {
    return (
      <div className="text-center py-4">
        <p className="text-gray-500 text-sm">No events logged yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-1.5" role="log" aria-label="Event timeline">
      {displayItems.map((item, idx) => (
        <div key={idx} className="flex items-center gap-2.5">
          <div className="w-10 shrink-0">
            <span className="font-display text-[10px] text-gray-500">
              {formatSeconds(item.time)}
            </span>
          </div>
          <div
            className="w-1.5 h-1.5 rounded-full shrink-0"
            style={{ backgroundColor: item.color }}
          />
          <div className="flex items-center gap-1.5">
            <span className="text-sm">{item.icon}</span>
            <span className="text-xs text-gray-300 font-gaming">{item.label}</span>
          </div>
        </div>
      ))}
    </div>
  );
};
