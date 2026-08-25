import React from 'react';
import { useNavigate } from 'react-router-dom';
import { GAME_REGISTRY } from '../games/GameRegistry';
import { useSessionStore } from '../store/sessionStore';

export const GameLibrary: React.FC = () => {
  const navigate = useNavigate();
  const { setSetup } = useSessionStore();

  const handleSelectGame = (gameId: string) => {
    const game = GAME_REGISTRY.find(g => g.id === gameId);
    if (!game) return;

    // Pre-fill the setup
    setSetup({
      gameType: game.gameTypeKey as any,
      gameName: game.name,
      sessionGoal: 'TRAINING',
    });

    navigate('/setup');
  };

  return (
    <div className="min-h-screen bg-brand-deep px-4 py-8">
      {/* Background elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full opacity-10 blur-3xl"
          style={{ background: 'radial-gradient(circle, #00f5ff, transparent 60%)' }} />
        <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full opacity-5 blur-3xl"
          style={{ background: 'radial-gradient(circle, #7c3aed, transparent 60%)' }} />
      </div>

      <div className="relative z-10 max-w-lg mx-auto">
        <header className="mb-8">
          <button
            onClick={() => navigate('/')}
            className="p-2 rounded-lg border border-neon-cyan/20 text-neon-cyan hover:bg-neon-cyan/10 transition-colors mb-4 inline-block"
            aria-label="Go back"
          >
            ←
          </button>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xl">🛡</span>
            <div className="label-tag text-[10px] text-neon-cyan">TILTGARD TRAINING SUITE</div>
          </div>
          <h1 className="font-display text-3xl font-black text-white">GAME LIBRARY</h1>
          <p className="text-gray-400 text-sm mt-2 leading-relaxed">
            Select a mini-game. TiltGuard will monitor your behavioral signals in parallel with your game performance to detect tilt.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fadeInUp">
          {GAME_REGISTRY.map((game) => (
            <div
              key={game.id}
              className="glass-card p-5 flex flex-col transition-all duration-300 hover:border-neon-cyan/40 hover:shadow-[0_0_20px_rgba(0,245,255,0.1)] group relative overflow-hidden"
            >
              {/* Subtle hover glow inside card */}
              <div className="absolute inset-0 bg-gradient-to-br from-neon-cyan/0 to-neon-cyan/0 group-hover:from-neon-cyan/5 group-hover:to-transparent transition-all duration-500" />
              
              <div className="relative z-10">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-display text-xl font-bold text-white group-hover:text-neon-cyan transition-colors">{game.name.toUpperCase()}</h3>
                    <div className="text-gray-500 text-xs font-gaming mt-0.5">{game.category}</div>
                  </div>
                  <div className="flex">
                    {[1, 2, 3].map((star) => (
                      <span key={star} className={`text-sm ${star <= game.difficulty ? 'text-neon-yellow' : 'text-gray-700'}`}>
                        ★
                      </span>
                    ))}
                  </div>
                </div>
                
                <p className="text-gray-400 text-xs leading-relaxed mb-5 min-h-[40px]">
                  {game.description}
                </p>

                <div className="flex items-center justify-between mt-auto pt-4 border-t border-[rgba(255,255,255,0.05)]">
                  <div className="flex flex-col">
                    <span className="text-[9px] text-gray-500 font-gaming">PRIMARY METRIC</span>
                    <span className="text-[11px] text-white font-bold">{game.primaryMetric}</span>
                  </div>
                  <button
                    onClick={() => handleSelectGame(game.id)}
                    className="btn-primary py-2 px-6 text-[11px]"
                  >
                    SELECT
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
