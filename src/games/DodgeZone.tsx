import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useGameSignals } from '../hooks/useGameSignals';

interface DodgeZoneProps {
  isPaused: boolean;
  onGameOver: () => void;
}

export const DodgeZone: React.FC<DodgeZoneProps> = ({ isPaused, onGameOver }) => {
  const { metrics, recordMistake, recordSuccess, dispatchEvent } = useGameSignals();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Game state refs for animation loop
  const state = useRef({
    player: { x: 50, y: 80, width: 10, height: 10, speed: 1.2 }, // relative coords (0-100)
    obstacles: [] as { x: number, y: number, width: number, height: number, speed: number }[],
    lastFrameTime: 0,
    scoreTimer: 0,
    difficultyMultiplier: 1,
    isGameOver: false,
    keys: { left: false, right: false }
  });

  const initGame = useCallback(() => {
    state.current.player = { x: 50, y: 80, width: 10, height: 10, speed: 1.2 };
    state.current.obstacles = [];
    state.current.scoreTimer = 0;
    state.current.difficultyMultiplier = 1;
    state.current.isGameOver = false;
    dispatchEvent('GAME_STARTED');
  }, [dispatchEvent]);

  useEffect(() => {
    initGame();
  }, [initGame]);

  // Input handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') state.current.keys.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd') state.current.keys.right = true;
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') state.current.keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd') state.current.keys.right = false;
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Main Loop
  useEffect(() => {
    let animationId: number;
    
    const loop = (time: number) => {
      if (!state.current.lastFrameTime) state.current.lastFrameTime = time;
      const deltaTime = time - state.current.lastFrameTime;
      state.current.lastFrameTime = time;

      if (!isPaused && !state.current.isGameOver) {
        update(deltaTime);
      }
      draw();
      animationId = requestAnimationFrame(loop);
    };
    
    animationId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationId);
  }, [isPaused]);

  const update = (dt: number) => {
    const s = state.current;
    
    // Player movement
    if (s.keys.left) s.player.x -= s.player.speed;
    if (s.keys.right) s.player.x += s.player.speed;
    s.player.x = Math.max(0, Math.min(100 - s.player.width, s.player.x));

    // Increase difficulty slowly
    s.difficultyMultiplier += dt * 0.00005;

    // Spawn obstacles
    if (Math.random() < 0.03 * s.difficultyMultiplier) {
      s.obstacles.push({
        x: Math.random() * (100 - 15),
        y: -10,
        width: 10 + Math.random() * 10,
        height: 5 + Math.random() * 10,
        speed: (0.3 + Math.random() * 0.4) * s.difficultyMultiplier
      });
    }

    // Move obstacles and check collisions
    let collision = false;
    s.obstacles = s.obstacles.filter(obs => {
      obs.y += obs.speed;
      
      // AABB Collision
      if (
        s.player.x < obs.x + obs.width &&
        s.player.x + s.player.width > obs.x &&
        s.player.y < obs.y + obs.height &&
        s.player.y + s.player.height > obs.y
      ) {
        collision = true;
      }
      return obs.y < 110;
    });

    if (collision) {
      recordMistake('COLLISION');
      dispatchEvent('GAME_COMPLETED');
      s.isGameOver = true;
      onGameOver();
    } else {
      // Score tick
      s.scoreTimer += dt;
      if (s.scoreTimer > 1000) {
        recordSuccess(10);
        s.scoreTimer = 0;
      }
    }
  };

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Auto resize
    const { width, height } = canvas.getBoundingClientRect();
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    const s = state.current;
    
    // Clear
    ctx.fillStyle = '#050a14';
    ctx.fillRect(0, 0, width, height);
    
    // Draw player
    ctx.fillStyle = '#00f5ff';
    ctx.shadowColor = '#00f5ff';
    ctx.shadowBlur = 15;
    ctx.fillRect(
      (s.player.x / 100) * width,
      (s.player.y / 100) * height,
      (s.player.width / 100) * width,
      (s.player.height / 100) * height
    );
    
    // Draw obstacles
    ctx.fillStyle = '#ff1744';
    ctx.shadowColor = '#ff1744';
    ctx.shadowBlur = 10;
    s.obstacles.forEach(obs => {
      ctx.fillRect(
        (obs.x / 100) * width,
        (obs.y / 100) * height,
        (obs.width / 100) * width,
        (obs.height / 100) * height
      );
    });
    
    ctx.shadowBlur = 0; // reset
  };

  const handleTouchStart = (dir: 'left'|'right') => {
    if (dir === 'left') state.current.keys.left = true;
    if (dir === 'right') state.current.keys.right = true;
  };
  const handleTouchEnd = (dir: 'left'|'right') => {
    if (dir === 'left') state.current.keys.left = false;
    if (dir === 'right') state.current.keys.right = false;
  };

  return (
    <div className="w-full h-full relative touch-none bg-[#050a14]">
      <canvas ref={canvasRef} className="w-full h-full block" />
      
      {/* HUD */}
      <div className="absolute top-6 right-6 text-right">
        <div className="font-display text-3xl font-bold text-white drop-shadow-md">{metrics.score}</div>
        <div className="font-gaming text-xs text-neon-cyan">SCORE</div>
      </div>

      {/* Mobile Controls */}
      <div className="absolute bottom-12 w-full flex justify-between px-10 md:hidden">
        <button 
          className="w-24 h-24 rounded-full bg-white/10 active:bg-white/20 flex items-center justify-center backdrop-blur-sm border border-white/10"
          onTouchStart={() => handleTouchStart('left')}
          onTouchEnd={() => handleTouchEnd('left')}
        >
          <span className="text-3xl">←</span>
        </button>
        <button 
          className="w-24 h-24 rounded-full bg-white/10 active:bg-white/20 flex items-center justify-center backdrop-blur-sm border border-white/10"
          onTouchStart={() => handleTouchStart('right')}
          onTouchEnd={() => handleTouchEnd('right')}
        >
          <span className="text-3xl">→</span>
        </button>
      </div>

      {isPaused && (
        <div className="absolute inset-0 bg-black/70 backdrop-blur-sm z-30" />
      )}
    </div>
  );
};
