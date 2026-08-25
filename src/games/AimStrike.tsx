import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useGameSignals } from '../hooks/useGameSignals';

interface AimStrikeProps {
  isPaused: boolean;
  onGameOver: () => void;
}

export const AimStrike: React.FC<AimStrikeProps> = ({ isPaused, onGameOver }) => {
  const { metrics, recordReactionTime, recordMistake, recordSuccess, dispatchEvent } = useGameSignals();
  const [targets, setTargets] = useState<{ id: number; x: number; y: number; size: number; createdAt: number }[]>([]);
  const [targetsSpawned, setTargetsSpawned] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const targetIdCounter = useRef(0);
  const MAX_TARGETS = 30;

  const spawnTarget = useCallback(() => {
    if (isPaused || targetsSpawned >= MAX_TARGETS) return;
    if (!containerRef.current) return;
    
    const { clientWidth, clientHeight } = containerRef.current;
    const padding = 50;
    const size = 30 + Math.random() * 40; // varying size
    const x = padding + Math.random() * (clientWidth - padding * 2);
    const y = padding + Math.random() * (clientHeight - padding * 2 - 100); // leave room for hud
    
    const newTarget = {
      id: targetIdCounter.current++,
      x, y, size,
      createdAt: Date.now()
    };
    
    setTargets(prev => [...prev, newTarget]);
    setTargetsSpawned(prev => prev + 1);
  }, [isPaused, targetsSpawned]);

  // Main loop
  useEffect(() => {
    if (isPaused) return;
    if (targetsSpawned === 0) dispatchEvent('GAME_STARTED');
    
    if (targetsSpawned >= MAX_TARGETS && targets.length === 0) {
      dispatchEvent('GAME_COMPLETED');
      onGameOver();
      return;
    }

    const interval = setInterval(() => {
      // Spawn new targets (faster as game progresses)
      if (Math.random() > 0.4 && targets.length < 3) {
        spawnTarget();
      }
      
      // Expire old targets
      const now = Date.now();
      setTargets(prev => {
        const remaining = prev.filter(t => now - t.createdAt < 2500); // 2.5s to hit
        const expiredCount = prev.length - remaining.length;
        if (expiredCount > 0) {
          recordMistake('MISS');
        }
        return remaining;
      });
    }, 800);
    
    return () => clearInterval(interval);
  }, [isPaused, targetsSpawned, targets.length, spawnTarget, onGameOver, recordMistake, dispatchEvent]);

  const handleTargetClick = (e: React.MouseEvent | React.TouchEvent, id: number, createdAt: number) => {
    e.stopPropagation();
    if (isPaused) return;
    
    const reactionTime = Date.now() - createdAt;
    recordReactionTime(reactionTime, true);
    recordSuccess(15);
    
    setTargets(prev => prev.filter(t => t.id !== id));
  };

  const handleMissClick = () => {
    if (isPaused) return;
    recordMistake('MISTAKE');
  };

  return (
    <div 
      ref={containerRef}
      className="w-full h-full relative bg-[#0a0f18] cursor-crosshair overflow-hidden touch-none"
      onClick={handleMissClick}
    >
      {/* Grid background */}
      <div className="absolute inset-0 opacity-10 pointer-events-none"
           style={{ backgroundImage: 'linear-gradient(#00f5ff 1px, transparent 1px), linear-gradient(90deg, #00f5ff 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 pointer-events-none text-center bg-black/50 px-6 py-2 rounded-full backdrop-blur-sm border border-neon-cyan/20">
        <div className="text-gray-400 text-xs font-gaming mb-1">TARGETS REMAINING</div>
        <div className="text-white font-display text-xl">{MAX_TARGETS - targetsSpawned + targets.length}</div>
      </div>

      {targets.map(t => (
        <button
          key={t.id}
          className="absolute rounded-full border-2 border-red-500 bg-red-500/20 flex items-center justify-center animate-zoomIn pointer-events-auto"
          style={{ left: t.x - t.size/2, top: t.y - t.size/2, width: t.size, height: t.size }}
          onClick={(e) => handleTargetClick(e, t.id, t.createdAt)}
          onTouchStart={(e) => handleTargetClick(e, t.id, t.createdAt)}
        >
          <div className="w-1/3 h-1/3 rounded-full bg-red-500" />
        </button>
      ))}

      {isPaused && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-30" />
      )}
    </div>
  );
};
