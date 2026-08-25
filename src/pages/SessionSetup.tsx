import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSessionStore } from '../store/sessionStore';
import { GameType, SessionGoal } from '../utils/types';
import { GAME_TYPE_LABELS, GAME_TYPE_ICONS } from '../utils/constants';

import { GAME_REGISTRY } from '../games/GameRegistry';

const SESSION_GOALS: { value: SessionGoal; label: string }[] = [
  { value: 'RANK_PUSH', label: 'Rank Push' },
  { value: 'TOURNAMENT', label: 'Tournament Practice' },
  { value: 'CASUAL', label: 'Casual' },
  { value: 'TRAINING', label: 'Training' },
];

export const SessionSetup: React.FC = () => {
  const navigate = useNavigate();
  const { setup, setSetup, setAppState, geminiApiKey, setGeminiApiKey, startSession } = useSessionStore();

  const [selectedGoal, setSelectedGoal] = useState<SessionGoal | null>(setup?.sessionGoal ?? null);
  const [apiKeyInput, setApiKeyInput] = useState(geminiApiKey);
  const [showApiKey, setShowApiKey] = useState(false);

  const handleStart = () => {
    if (apiKeyInput && apiKeyInput !== geminiApiKey) {
      setGeminiApiKey(apiKeyInput);
    }
    if (setup) {
      setSetup({ ...setup, sessionGoal: selectedGoal });
    }
    
    // Find the selected game ID
    const game = GAME_REGISTRY.find(g => g.name === setup?.gameName);
    
    setAppState('INITIALIZING');
    startSession();
    
    if (game) {
      navigate(`/play/${game.id}`);
    } else {
      navigate('/monitor'); // Fallback for original flow if needed
    }
  };

  return (
    <div className="min-h-screen bg-brand-deep px-4 py-6">
      {/* Fixed background glow */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-80 h-80 rounded-full opacity-10"
          style={{ background: 'radial-gradient(circle, #3d5afe, transparent 70%)' }} />
      </div>

      <div className="relative z-10 max-w-md mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <button
            onClick={() => navigate('/')}
            className="p-2 rounded-lg border border-neon-cyan/20 text-neon-cyan hover:bg-neon-cyan/10 transition-colors"
            aria-label="Go back"
          >
            ←
          </button>
          <div>
            <h1 className="font-display text-xl font-bold text-white">NEW SESSION</h1>
            <p className="text-gray-500 text-xs">Configure your gaming session</p>
          </div>
        </div>

        <div className="mb-6 animate-fadeInUp">
          <div className="glass-card-elevated p-5 border-neon-cyan/30 text-center">
            <h2 className="font-display text-2xl font-bold text-white mb-1">{setup?.gameName?.toUpperCase()}</h2>
            <p className="text-gray-400 text-xs">
              TiltGuard will monitor your session while you play.
            </p>
          </div>
        </div>

        {/* Session Goal */}
        <div className="mb-6">
          <div className="label-tag text-[11px] mb-3">SESSION GOAL (OPTIONAL)</div>
          <div className="grid grid-cols-2 gap-2">
            {SESSION_GOALS.map((goal) => (
              <button
                key={goal.value}
                onClick={() => setSelectedGoal(selectedGoal === goal.value ? null : goal.value)}
                id={`goal-${goal.value.toLowerCase()}`}
                aria-label={`Set session goal: ${goal.label}`}
                aria-pressed={selectedGoal === goal.value}
                className={`
                  p-3 rounded-lg border text-sm font-gaming font-semibold transition-all
                  ${selectedGoal === goal.value
                    ? 'border-neon-purple/50 bg-neon-purple/10 text-neon-purple'
                    : 'border-gray-700/40 text-gray-400 hover:border-gray-600/60'
                  }
                `}
              >
                {goal.label}
              </button>
            ))}
          </div>
        </div>

        {/* Gemini API Key */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="api-key-input" className="label-tag text-[11px]">
              GEMINI API KEY (OPTIONAL)
            </label>
            <button
              onClick={() => setShowApiKey(!showApiKey)}
              className="text-[10px] text-gray-500 hover:text-gray-300 transition-colors"
            >
              {showApiKey ? 'HIDE' : 'SHOW'}
            </button>
          </div>
          <input
            id="api-key-input"
            type={showApiKey ? 'text' : 'password'}
            value={apiKeyInput}
            onChange={(e) => setApiKeyInput(e.target.value)}
            placeholder="AIza... (enables AI reasoning)"
            className="w-full bg-[#0a0a1f] border border-neon-cyan/15 rounded-lg px-4 py-3
                       text-white placeholder-gray-600 font-mono text-xs
                       focus:outline-none focus:border-neon-cyan/40 focus:ring-1 focus:ring-neon-cyan/20
                       transition-colors"
          />
          <p className="text-[10px] text-gray-600 mt-1.5">
            Used for personalized AI reasoning. Falls back to deterministic engine if not provided.
          </p>
        </div>

        <button
          onClick={handleStart}
          id="start-monitoring-btn"
          aria-label="Start game"
          className="btn-primary w-full py-4 text-base transition-all"
        >
          START GAME
        </button>

        <p className="text-center text-gray-600 text-xs mt-3">
          Camera access will be requested on the next screen
        </p>
      </div>
    </div>
  );
};
