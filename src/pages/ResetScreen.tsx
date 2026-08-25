import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useSessionStore } from '../store/sessionStore';
import { ResetTimer } from '../components/ResetTimer';
import { GAME_REGISTRY } from '../games/GameRegistry';

export const ResetScreen: React.FC = () => {
  const navigate = useNavigate();
  const { setAppState, setup, setPaused } = useSessionStore();

  const handleResumed = () => {
    setPaused(false);
    setAppState('MONITORING');
    const game = GAME_REGISTRY.find(g => g.name === setup?.gameName);
    if (game) {
      navigate(`/play/${game.id}`);
    } else {
      navigate('/monitor');
    }
  };

  return (
    <div className="min-h-screen bg-brand-deep flex items-center justify-center px-6">
      {/* Ambient background */}
      <div className="fixed inset-0 pointer-events-none">
        <div
          className="absolute inset-0 opacity-5"
          style={{ background: 'radial-gradient(ellipse at 50% 50%, #7c3aed, transparent 70%)' }}
        />
      </div>

      <div className="relative z-10 max-w-sm w-full text-center">
        {/* Header */}
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-purple-500/30 bg-purple-500/10 mb-4">
            <span className="label-tag text-[11px] text-neon-purple">RESET MODE</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-white">
            STEP AWAY
          </h1>
          <p className="text-gray-400 text-sm mt-1">Give your mind a moment to reset.</p>
        </div>

        <ResetTimer
          durationMinutes={2}
          onComplete={handleResumed}
          onSkip={handleResumed}
        />
      </div>
    </div>
  );
};
