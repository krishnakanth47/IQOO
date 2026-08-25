import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSessionStore } from '../store/sessionStore';

export const Landing: React.FC = () => {
  const navigate = useNavigate();
  const { loadStoredSessions, storedSessions } = useSessionStore();
  const heroRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadStoredSessions();
  }, []);

  const signals = [
    { label: 'BLINK PATTERN', icon: '👁', value: 'REAL-TIME', color: '#00f5ff' },
    { label: 'TILT RISK', icon: '🧠', value: '42%', color: '#ffd600' },
    { label: 'SIGNAL', icon: '📡', value: 'STRONG', color: '#00ff88' },
    { label: 'SESSION', icon: '⏱', value: '38:14', color: '#7c3aed' },
  ];

  return (
    <div className="min-h-screen bg-brand-deep overflow-x-hidden">
      {/* Background effects */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div
          className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] rounded-full opacity-10"
          style={{ background: 'radial-gradient(circle, #3d5afe, transparent 70%)' }}
        />
        <div
          className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] rounded-full opacity-8"
          style={{ background: 'radial-gradient(circle, #7c3aed, transparent 70%)' }}
        />
        {/* Grid overlay */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `
              linear-gradient(rgba(0,245,255,0.5) 1px, transparent 1px),
              linear-gradient(90deg, rgba(0,245,255,0.5) 1px, transparent 1px)
            `,
            backgroundSize: '40px 40px',
          }}
        />
      </div>

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-4 max-w-5xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #3d5afe, #00f5ff)' }}>
            <span className="text-xs font-bold text-black font-display">TG</span>
          </div>
          <span className="font-display text-sm font-bold tracking-widest text-neon-cyan">TILTGUARD</span>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/profile')}
            className="btn-secondary py-2 px-4 text-xs hidden sm:block"
            aria-label="View player profile"
          >
            PROFILE
          </button>
          {storedSessions.length > 0 && (
            <span className="label-tag text-[10px] text-neon-cyan hidden sm:block">
              {storedSessions.length} SESSIONS
            </span>
          )}
        </div>
      </nav>

      {/* Hero */}
      <div ref={heroRef} className="relative z-10 px-6 pt-8 pb-12 max-w-5xl mx-auto">
        <div className="flex flex-col lg:flex-row items-center gap-12">
          {/* Left: Text */}
          <div className="flex-1 text-center lg:text-left animate-fadeInUp">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 mb-6 px-3 py-1.5 rounded-full border border-neon-cyan/20 bg-neon-cyan/5">
              <div className="w-1.5 h-1.5 rounded-full bg-neon-green animate-pulse" />
              <span className="label-tag text-[10px] text-neon-cyan">AI GAMING COMPANION</span>
            </div>

            <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-black mb-4 leading-tight">
              <span className="text-white">TILT</span>
              <span
                className="text-neon-cyan"
                style={{ textShadow: '0 0 30px rgba(0,245,255,0.5)' }}
              >
                GUARD
              </span>
            </h1>

            <p className="text-2xl sm:text-3xl font-gaming font-bold text-white mb-4 leading-tight">
              Don't let tilt play{' '}
              <span
                className="text-neon-cyan"
                style={{ textShadow: '0 0 15px rgba(0,245,255,0.4)' }}
              >
                your game.
              </span>
            </p>

            <p className="text-gray-400 text-base sm:text-lg mb-8 max-w-lg mx-auto lg:mx-0 leading-relaxed">
              AI-powered gaming awareness that detects early signs of fatigue and frustration
              before they affect your performance.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
              <button
                className="btn-primary px-8 py-4 text-base"
                onClick={() => navigate('/library')}
                id="cta-start-session"
                aria-label="Start gaming session"
              >
                START GAMING SESSION
              </button>
              <button
                className="btn-secondary px-8 py-4 text-base"
                onClick={() => {
                  document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
                }}
                aria-label="Learn how TiltGuard works"
              >
                HOW IT WORKS
              </button>
            </div>

            {/* Stats row */}
            <div className="flex items-center gap-6 mt-8 justify-center lg:justify-start">
              {[
                { label: 'Real CV', desc: 'MediaPipe' },
                { label: 'Privacy First', desc: 'Local only' },
                { label: 'Any Game', desc: 'Universal' },
              ].map((s) => (
                <div key={s.label} className="text-center">
                  <div className="font-gaming font-bold text-neon-cyan text-sm">{s.label}</div>
                  <div className="text-gray-500 text-[11px]">{s.desc}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Dashboard preview */}
          <div className="flex-1 w-full max-w-sm mx-auto lg:mx-0 animate-float">
            <div className="glass-card-elevated rounded-2xl p-5 relative overflow-hidden">
              {/* Decorative glow */}
              <div className="absolute top-0 right-0 w-32 h-32 opacity-20 pointer-events-none"
                style={{ background: 'radial-gradient(circle, #00f5ff, transparent)' }}
              />

              {/* Header */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="pulse-dot" style={{ backgroundColor: '#00ff88', boxShadow: '0 0 6px #00ff88' }} />
                  <span className="label-tag text-[10px] text-neon-green">PLAYER MONITORING</span>
                </div>
                <span className="font-display text-xs text-neon-cyan">38:14</span>
              </div>

              {/* Tilt risk preview */}
              <div className="text-center py-4 border-b border-[rgba(0,245,255,0.08)] mb-4">
                <div className="label-tag text-[10px] text-gray-500 mb-1">TILT RISK</div>
                <div
                  className="font-display text-5xl font-black text-neon-yellow mb-1"
                  style={{ textShadow: '0 0 20px rgba(255,214,0,0.4)' }}
                >
                  42%
                </div>
                <div className="inline-block px-3 py-0.5 rounded-full bg-yellow-500/15 border border-yellow-500/30">
                  <span className="label-tag text-neon-yellow text-[10px]">WATCH</span>
                </div>
              </div>

              {/* Signals */}
              <div className="grid grid-cols-2 gap-3">
                {signals.map((s) => (
                  <div key={s.label} className="bg-[#050510] rounded-lg p-2.5">
                    <div className="label-tag text-[9px] text-gray-500 mb-1">{s.label}</div>
                    <div className="font-display text-sm font-bold" style={{ color: s.color }}>
                      {s.icon} {s.value}
                    </div>
                  </div>
                ))}
              </div>

              {/* Bottom bar */}
              <div className="mt-3 pt-3 border-t border-[rgba(0,245,255,0.08)] flex items-center gap-2">
                <span className="text-xs text-gray-500">BGMI · BATTLE ROYALE</span>
                <div className="ml-auto flex gap-1">
                  {[...Array(5)].map((_, i) => (
                    <div
                      key={i}
                      className="w-1 rounded-full"
                      style={{
                        height: `${8 + Math.sin(i * 1.2) * 6}px`,
                        backgroundColor: i < 3 ? '#00f5ff' : '#1a1a70',
                        opacity: i < 3 ? 0.8 : 0.3,
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* How it works */}
      <div id="how-it-works" className="relative z-10 px-6 py-16 max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="font-display text-3xl font-bold text-white mb-3">HOW IT WORKS</h2>
          <p className="text-gray-400">Real signals. Real analysis. Real interventions.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {[
            {
              icon: '👁',
              title: 'PLAYER SIGNALS',
              desc: 'MediaPipe computer vision tracks eye landmarks and blink patterns — the primary behavioral signal.',
              color: '#00f5ff',
            },
            {
              icon: '🧠',
              title: 'AI ANALYSIS',
              desc: 'Your signals are compared against your personal baseline. Deviation + game context = tilt assessment.',
              color: '#7c3aed',
            },
            {
              icon: '⚡',
              title: 'SMART RESET',
              desc: 'When evidence is strong enough, TiltGuard suggests a targeted reset before tilt affects your game.',
              color: '#ffd600',
            },
          ].map((step) => (
            <div key={step.title} className="glass-card p-6 text-center">
              <div className="text-4xl mb-4">{step.icon}</div>
              <h3
                className="font-gaming font-bold text-sm mb-2 tracking-widest"
                style={{ color: step.color }}
              >
                {step.title}
              </h3>
              <p className="text-gray-400 text-sm leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Differentiation */}
      <div className="relative z-10 px-6 py-16 max-w-5xl mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {/* Old way */}
          <div className="glass-card p-6 opacity-50">
            <h3 className="label-tag text-[11px] text-gray-400 mb-4">TRADITIONAL GAMING TECH</h3>
            <div className="space-y-2">
              {['DEVICE', 'FPS', 'TOUCH RESPONSE', 'COOLING', 'NETWORK'].map((item) => (
                <div key={item} className="flex items-center gap-2">
                  <div className="w-1 h-1 rounded-full bg-gray-500" />
                  <span className="text-gray-400 text-sm font-gaming">{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* TiltGuard */}
          <div className="glass-card-elevated p-6" style={{ borderColor: 'rgba(0,245,255,0.25)' }}>
            <div className="flex items-center gap-2 mb-4">
              <div className="pulse-dot" style={{ backgroundColor: '#00f5ff', boxShadow: '0 0 6px #00f5ff' }} />
              <h3 className="label-tag text-[11px] text-neon-cyan">TILTGUARD</h3>
            </div>
            <div className="space-y-2">
              {['PLAYER', 'BEHAVIOR', 'AI ANALYSIS', 'TILT DETECTION', 'SMART RESET'].map((item, i) => (
                <div key={item} className="flex items-center gap-2">
                  <div
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: '#00f5ff', boxShadow: '0 0 4px #00f5ff' }}
                  />
                  <span className="text-white text-sm font-gaming font-bold">{item}</span>
                  {i < 4 && (
                    <span className="text-gray-600 text-xs ml-auto">→</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Privacy section */}
      <div className="relative z-10 px-6 py-12 max-w-5xl mx-auto">
        <div className="glass-card p-6 border-neon-cyan/10 text-center">
          <div className="text-3xl mb-3">🔒</div>
          <h3 className="font-gaming font-bold text-sm text-neon-cyan mb-2 tracking-widest">PRIVACY FIRST</h3>
          <p className="text-gray-400 text-sm max-w-md mx-auto leading-relaxed">
            Camera analysis is used only for behavioral signals.
            TiltGuard does not continuously record or store gameplay video.
            Only derived metrics are used for AI analysis.
          </p>
        </div>
      </div>

      {/* CTA bottom */}
      <div className="relative z-10 px-6 py-16 text-center">
        <h2 className="font-display text-3xl font-bold text-white mb-2">PLAY BETTER.</h2>
        <h2
          className="font-display text-3xl font-bold text-neon-cyan mb-6"
          style={{ textShadow: '0 0 20px rgba(0,245,255,0.4)' }}
        >
          RESET SMARTER.
        </h2>
        <button
          className="btn-primary px-10 py-5 text-lg"
          onClick={() => navigate('/library')}
          id="cta-bottom"
          aria-label="Start gaming session"
        >
          START GAMING SESSION
        </button>
      </div>
    </div>
  );
};
