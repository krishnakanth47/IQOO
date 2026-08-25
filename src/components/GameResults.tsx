import React from 'react';
import { GameMetrics } from '../utils/types';
import { TiltResult } from '../engine/tiltEngine';
import { TILT_COLORS } from '../utils/constants';

interface GameResultsProps {
  gameName: string;
  metrics: GameMetrics;
  tiltOutput: TiltResult;
  interventions: number;
  onPlayAgain: () => void;
  onEndSession: () => void;
}

export const GameResults: React.FC<GameResultsProps> = ({
  gameName, metrics, tiltOutput, interventions, onPlayAgain, onEndSession
}) => {
  const tiltColor = TILT_COLORS[tiltOutput.state];

  return (
    <div className="min-h-screen bg-brand-deep flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md animate-fadeInUp">
        <div className="text-center mb-6">
          <div className="label-tag text-[10px] text-neon-cyan mb-2">ROUND COMPLETE</div>
          <h1 className="font-display text-3xl font-black text-white">{gameName.toUpperCase()}</h1>
        </div>

        <div className="glass-card-elevated p-6 mb-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="label-tag text-[9px] text-gray-500 mb-1">SCORE</div>
              <div className="font-display text-2xl font-bold text-white">{metrics.score}</div>
            </div>
            <div>
              <div className="label-tag text-[9px] text-gray-500 mb-1">ACCURACY</div>
              <div className="font-display text-2xl font-bold text-neon-yellow">{metrics.accuracy}%</div>
            </div>
            {metrics.averageReactionTime > 0 && (
              <div>
                <div className="label-tag text-[9px] text-gray-500 mb-1">AVG REACTION</div>
                <div className="font-display text-xl font-bold text-gray-300">{metrics.averageReactionTime} ms</div>
              </div>
            )}
            <div>
              <div className="label-tag text-[9px] text-gray-500 mb-1">MISTAKES</div>
              <div className="font-display text-xl font-bold text-red-400">{metrics.mistakes}</div>
            </div>
          </div>
        </div>

        <div className="glass-card p-5 mb-8">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-lg">🛡</span>
            <div className="label-tag text-[10px] text-gray-400">TILTGARD SUMMARY</div>
          </div>
          <div className="flex justify-between items-end mb-4">
            <div>
              <div className="text-xs text-gray-500 font-gaming mb-1">END TILT RISK</div>
              <div className="font-display text-2xl font-bold" style={{ color: tiltColor }}>
                {tiltOutput.tiltScore}%
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-gray-500 font-gaming mb-1">INTERVENTIONS</div>
              <div className="font-display text-xl font-bold text-neon-purple">
                {interventions}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <button onClick={onPlayAgain} className="btn-primary w-full py-4 text-sm">
            PLAY AGAIN
          </button>
          <button onClick={onEndSession} className="btn-secondary w-full py-3 text-sm">
            END SESSION
          </button>
        </div>
      </div>
    </div>
  );
};
