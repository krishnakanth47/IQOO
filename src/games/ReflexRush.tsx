import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useGameSignals } from '../hooks/useGameSignals';

interface ReflexRushProps {
  isPaused: boolean;
  onGameOver: () => void;
}

export const ReflexRush: React.FC<ReflexRushProps> = ({ isPaused, onGameOver }) => {
  const { metrics, recordReactionTime, recordMistake, recordSuccess, dispatchEvent } = useGameSignals();
  const [target, setTarget] = useState<{ x: number; y: number } | null>(null);
  const [timeLeft, setTimeLeft] = useState(60);
  const containerRef = useRef<HTMLDivElement>(null);
  const targetSpawnTime = useRef<number>(0);
  const missTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const spawnTarget = useCallback(() => {
    if (isPaused) return;
    if (!containerRef.current) return;
    
    const { clientWidth, clientHeight } = containerRef.current;
    const padding = 60; // Keep away from edges
    const x = padding + Math.random() * (clientWidth - padding * 2);
    const y = padding + Math.random() * (clientHeight - padding * 2);
    
    setTarget({ x, y });
    targetSpawnTime.current = Date.now();
    
    // Auto-miss if too slow (speeds up as score increases)
    const timeLimit = Math.max(600, 2000 - metrics.score * 2);
    clearTimeout(missTimeout.current);
    missTimeout.current = setTimeout(() => {
      recordMistake('MISS');
      spawnTarget();
    }, timeLimit);
  }, [isPaused, metrics.score, recordMistake]);

  // Initial spawn & pause handling
  useEffect(() => {
    if (!isPaused && target === null && timeLeft > 0) {
      dispatchEvent('GAME_STARTED');
      spawnTarget();
    }
    if (isPaused) {
      clearTimeout(missTimeout.current);
    }
  }, [isPaused, target, spawnTarget, timeLeft, dispatchEvent]);

  // Game timer
  useEffect(() => {
    if (isPaused || timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          clearTimeout(missTimeout.current);
          dispatchEvent('GAME_COMPLETED');
          onGameOver();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isPaused, timeLeft, onGameOver, dispatchEvent]);

  const handleTargetClick = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    if (isPaused) return;
    
    const reactionTime = Date.now() - targetSpawnTime.current;
    recordReactionTime(reactionTime, true);
    recordSuccess(10);
    
    setTarget(null);
    clearTimeout(missTimeout.current);
    
    // Tiny delay before next spawn
    setTimeout(spawnTarget, 200 + Math.random() * 300);
  };

  const handleContainerClick = () => {
    if (isPaused || target === null) return;
    recordMistake('MISTAKE');
  };

  return (
    <div 
      ref={containerRef}
      className="w-full h-full relative bg-[#050510] cursor-crosshair overflow-hidden touch-none"
      onClick={handleContainerClick}
    >
      {/* HUD */}
      <div className="absolute top-4 left-4 z-20 pointer-events-none">
        <div className="text-white font-display text-2xl drop-shadow-md">{metrics.score}</div>
        <div className="text-neon-cyan text-[10px] font-gaming">SCORE</div>
      </div>
      <div className="absolute top-4 right-1/2 translate-x-1/2 z-20 pointer-events-none text-center">
        <div className={`font-display text-3xl drop-shadow-md ${timeLeft <= 10 ? 'text-red-500 animate-pulse' : 'text-white'}`}>
          0:{timeLeft.toString().padStart(2, '0')}
        </div>
      </div>
      
      {/* Target */}
      {target && !isPaused && (
        <button
          className="absolute w-12 h-12 -ml-6 -mt-6 rounded-full bg-neon-cyan shadow-[0_0_20px_#00f5ff] flex items-center justify-center animate-zoomIn pointer-events-auto"
          style={{ left: target.x, top: target.y }}
          onClick={handleTargetClick}
          onTouchStart={handleTargetClick}
        >
          <div className="w-4 h-4 rounded-full bg-brand-deep" />
        </button>
      )}

      {/* Paused Overlay */}
      {isPaused && (
        <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-30">
          <span className="font-gaming text-gray-400 text-sm tracking-[0.2em]">PAUSED</span>
        </div>
      )}
    </div>
  );
};
