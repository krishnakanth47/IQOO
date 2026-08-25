import React from 'react';
import { SignalQuality } from '../utils/types';

interface SignalIndicatorProps {
  quality: SignalQuality;
  faceDetected: boolean;
  blinkRate: number;
  baselineRate: number;
  deviation: number;
  manualMode?: boolean;
}

const QUALITY_CONFIG: Record<SignalQuality, { color: string; label: string; bgColor: string }> = {
  STRONG: { color: '#00ff88', label: 'SIGNAL STRONG', bgColor: 'rgba(0,255,136,0.1)' },
  WEAK: { color: '#ffd600', label: 'SIGNAL WEAK', bgColor: 'rgba(255,214,0,0.1)' },
  LOST: { color: '#ff6b35', label: 'FACE NOT DETECTED', bgColor: 'rgba(255,107,53,0.1)' },
  UNAVAILABLE: { color: '#666', label: 'CAMERA INACTIVE', bgColor: 'rgba(100,100,100,0.1)' },
};

export const SignalIndicator: React.FC<SignalIndicatorProps> = ({
  quality,
  faceDetected,
  blinkRate,
  baselineRate,
  deviation,
  manualMode = false,
}) => {
  const config = QUALITY_CONFIG[quality];
  const deviationPct = Math.round(deviation * 100);
  const deviationStr = deviationPct >= 0 ? `+${deviationPct}%` : `${deviationPct}%`;

  if (manualMode) {
    return (
      <div className="glass-card p-3 border border-orange-500/20">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-2 h-2 rounded-full bg-orange-400 opacity-60" />
          <span className="label-tag text-orange-400 text-[10px]">AI MONITORING OFF</span>
        </div>
        <p className="text-[11px] text-gray-400 leading-relaxed">
          Game events recorded. Tilt risk requires camera signal.
        </p>
      </div>
    );
  }

  return (
    <div
      className="glass-card p-3"
      style={{ borderColor: `${config.color}25`, backgroundColor: config.bgColor }}
    >
      {/* Signal status */}
      <div className="flex items-center gap-2 mb-3">
        <div
          className="pulse-dot"
          style={{
            backgroundColor: config.color,
            boxShadow: `0 0 8px ${config.color}`,
          }}
        />
        <span className="label-tag text-[10px]" style={{ color: config.color }}>
          {config.label}
        </span>
      </div>

      {/* Blink data */}
      {quality !== 'UNAVAILABLE' && (
        <div className="grid grid-cols-3 gap-2">
          <div className="text-center">
            <div className="label-tag text-[9px] text-gray-500 mb-0.5">BLINK</div>
            <div className="font-display text-sm font-bold text-white">
              {blinkRate > 0 ? `${Math.round(blinkRate)}` : '—'}
              <span className="text-[9px] text-gray-400 font-body ml-0.5">BPM</span>
            </div>
          </div>
          <div className="text-center">
            <div className="label-tag text-[9px] text-gray-500 mb-0.5">BASE</div>
            <div className="font-display text-sm font-bold text-white">
              {baselineRate > 0 ? `${Math.round(baselineRate)}` : '—'}
              <span className="text-[9px] text-gray-400 font-body ml-0.5">BPM</span>
            </div>
          </div>
          <div className="text-center">
            <div className="label-tag text-[9px] text-gray-500 mb-0.5">CHANGE</div>
            <div
              className="font-display text-sm font-bold"
              style={{
                color: deviationPct < -20 ? '#ff6b35' : deviationPct > 20 ? '#ffd600' : '#00ff88',
              }}
            >
              {baselineRate > 0 ? deviationStr : '—'}
            </div>
          </div>
        </div>
      )}

      {/* AI paused notice */}
      {quality === 'LOST' && (
        <div className="mt-2 pt-2 border-t border-[rgba(255,107,53,0.15)]">
          <p className="text-[10px] text-gray-500">AI interpretation paused</p>
        </div>
      )}
    </div>
  );
};
