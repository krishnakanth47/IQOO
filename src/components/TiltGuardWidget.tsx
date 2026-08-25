import React from 'react';
import { TiltState } from '../engine/tiltEngine';
import { TILT_COLORS } from '../utils/constants';

interface TiltGuardWidgetProps {
  tiltScore: number;
  tiltState: TiltState;
  isMonitoring: boolean;
}

export const TiltGuardWidget: React.FC<TiltGuardWidgetProps> = ({ tiltScore, tiltState, isMonitoring }) => {
  const color = TILT_COLORS[tiltState];

  return (
    <div className="fixed top-4 right-4 z-40 bg-[rgba(2,2,6,0.85)] backdrop-blur-md border border-[rgba(255,255,255,0.05)] rounded-lg p-3 shadow-lg pointer-events-none min-w-[140px]">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-sm">🛡</span>
        <span className="font-gaming text-[10px] text-gray-300 tracking-wider">TILTGARD</span>
      </div>
      
      <div className="flex justify-between items-end">
        <div>
          <div className="label-tag text-[9px] text-gray-500 mb-0.5">TILT RISK</div>
          <div className="font-display text-2xl font-bold leading-none" style={{ color }}>
            {tiltScore}%
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 mt-2.5 pt-2 border-t border-[rgba(255,255,255,0.05)]">
        {isMonitoring ? (
          <>
            <div className="pulse-dot w-1.5 h-1.5" style={{ backgroundColor: '#00ff88', boxShadow: '0 0 4px #00ff88' }} />
            <span className="text-[9px] text-gray-400 font-gaming">MONITORING</span>
          </>
        ) : (
          <>
            <div className="w-1.5 h-1.5 rounded-full bg-gray-600" />
            <span className="text-[9px] text-gray-500 font-gaming">PAUSED</span>
          </>
        )}
      </div>
    </div>
  );
};
