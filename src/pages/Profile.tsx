import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSessionStore } from '../store/sessionStore';
import { formatSeconds } from '../utils/calculations';
import { TILT_COLORS } from '../utils/constants';

export const Profile: React.FC = () => {
  const navigate = useNavigate();
  const { storedSessions, loadStoredSessions } = useSessionStore();

  useEffect(() => {
    loadStoredSessions();
  }, []);

  const totalSessions = storedSessions.length;
  const avgDuration = totalSessions
    ? Math.round(
        storedSessions.reduce((acc, s) => {
          const dur = ((s.stats.endTime ?? s.stats.startTime) - s.stats.startTime) / 1000;
          return acc + dur;
        }, 0) / totalSessions
      )
    : 0;
  const avgTilt = totalSessions
    ? Math.round(storedSessions.reduce((a, s) => a + s.stats.avgTiltScore, 0) / totalSessions)
    : 0;
  const totalResets = storedSessions.reduce((a, s) => a + s.stats.resets, 0);
  const bestStability = totalSessions
    ? Math.max(
        ...storedSessions.map((s) => {
          const dur = ((s.stats.endTime ?? s.stats.startTime) - s.stats.startTime) / 1000;
          const stableScore = (100 - s.stats.avgTiltScore) / 100;
          return Math.round(dur * stableScore);
        })
      )
    : 0;

  const profileStats = [
    { label: 'SESSIONS', value: totalSessions, color: '#00f5ff', icon: '🎮' },
    { label: 'AVG DURATION', value: formatSeconds(avgDuration), color: '#7c3aed', icon: '⏱' },
    { label: 'AVG TILT RISK', value: `${avgTilt}%`, color: '#ffd600', icon: '🧠' },
    { label: 'RESETS TAKEN', value: totalResets, color: '#ff6b35', icon: '🔄' },
    { label: 'BEST STABILITY', value: formatSeconds(bestStability), color: '#00ff88', icon: '⚡' },
  ];

  // Insight calculations
  const tiltWindowMin = totalSessions >= 3
    ? Math.round(
        storedSessions.slice(-3).reduce((a, s) => {
          // Find time when tilt first exceeded 55%
          const firstHigh = s.stats.tiltHistory.find(h => h.score > 55);
          return a + (firstHigh?.time ?? 3600);
        }, 0) / 3 / 60
      )
    : null;

  const mostCommonTrigger = totalSessions >= 2
    ? (
        storedSessions.reduce((acc, s) => {
          acc.rough += s.stats.negativeEvents - s.stats.frustrationEvents;
          acc.frustration += s.stats.frustrationEvents;
          return acc;
        }, { rough: 0, frustration: 0 })
      )
    : null;

  return (
    <div className="min-h-screen bg-brand-deep pb-12">
      {/* Header */}
      <div className="bg-[rgba(2,2,6,0.95)] border-b border-neon-cyan/10 px-4 py-4">
        <div className="max-w-lg mx-auto flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-lg border border-neon-cyan/20 text-neon-cyan hover:bg-neon-cyan/10 transition-colors"
            aria-label="Go back"
          >
            ←
          </button>
          <div>
            <h1 className="font-display text-xl font-bold text-white">PLAYER PROFILE</h1>
            <p className="text-gray-500 text-xs">Your gaming performance history</p>
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 pt-5 space-y-5">
        {totalSessions === 0 ? (
          <div className="text-center py-16">
            <div className="text-5xl mb-4">🎮</div>
            <h2 className="font-gaming text-lg font-bold text-white mb-2">NO SESSIONS YET</h2>
            <p className="text-gray-500 text-sm mb-6">Complete a session to build your profile.</p>
            <button
              className="btn-primary px-8 py-4"
              onClick={() => navigate('/setup')}
              id="start-first-session"
            >
              START FIRST SESSION
            </button>
          </div>
        ) : (
          <>
            {/* Player avatar / header */}
            <div className="glass-card-elevated p-5 flex items-center gap-4">
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center text-2xl border-2"
                style={{
                  borderColor: '#00f5ff50',
                  background: 'linear-gradient(135deg, #0a0a1f, #141450)',
                  boxShadow: '0 0 20px rgba(0,245,255,0.1)',
                }}
              >
                🎮
              </div>
              <div>
                <div className="label-tag text-[10px] text-gray-500 mb-0.5">GAMER</div>
                <div className="font-display text-lg font-bold text-white">PLAYER ONE</div>
                <div className="text-gray-400 text-xs">{totalSessions} session{totalSessions !== 1 ? 's' : ''} tracked</div>
              </div>
            </div>

            {/* Stats grid */}
            <div className="grid grid-cols-2 gap-3">
              {profileStats.map((s) => (
                <div key={s.label} className="glass-card p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xl">{s.icon}</span>
                    <div className="label-tag text-[9px] text-gray-500">{s.label}</div>
                  </div>
                  <div className="font-display text-2xl font-bold" style={{ color: s.color }}>
                    {s.value}
                  </div>
                </div>
              ))}
            </div>

            {/* Personal Insights */}
            {totalSessions >= 2 && (
              <div className="glass-card p-4">
                <div className="label-tag text-[11px] text-neon-cyan mb-3">PERSONAL INSIGHTS</div>
                <div className="space-y-4">
                  {tiltWindowMin !== null && (
                    <div>
                      <div className="label-tag text-[10px] text-gray-500 mb-1">YOUR TILT WINDOW</div>
                      <p className="text-gray-300 text-sm">
                        Tilt risk typically increases after{' '}
                        <span className="text-neon-yellow font-bold">~{tiltWindowMin} minutes</span> of play.
                      </p>
                    </div>
                  )}
                  {mostCommonTrigger && (
                    <div>
                      <div className="label-tag text-[10px] text-gray-500 mb-1">MOST COMMON TRIGGER</div>
                      <p className="text-gray-300 text-sm">
                        {mostCommonTrigger.frustration > mostCommonTrigger.rough
                          ? 'Frustration events are your primary tilt trigger.'
                          : 'Repeated difficult matches are your primary tilt trigger.'}
                      </p>
                    </div>
                  )}
                  <div>
                    <div className="label-tag text-[10px] text-gray-500 mb-1">BEST RESET DURATION</div>
                    <p className="text-gray-300 text-sm">
                      2–3 minute resets work best for most competitive players.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Recent sessions */}
            <div className="glass-card p-4">
              <div className="label-tag text-[11px] text-gray-500 mb-3">RECENT SESSIONS</div>
              <div className="space-y-2">
                {[...storedSessions].reverse().slice(0, 5).map((s, idx) => {
                  const dur = Math.round(((s.stats.endTime ?? s.stats.startTime) - s.stats.startTime) / 60000);
                  const peakColor = TILT_COLORS[
                    s.stats.peakTiltScore >= 76 ? 'HIGH'
                      : s.stats.peakTiltScore >= 56 ? 'ELEVATED'
                        : s.stats.peakTiltScore >= 31 ? 'WATCH' : 'STABLE'
                  ];
                  return (
                    <div
                      key={s.id}
                      className="flex items-center justify-between py-2 border-b border-[rgba(0,245,255,0.05)] last:border-0"
                    >
                      <div>
                        <div className="text-white text-sm font-gaming font-semibold">{s.setup.gameName}</div>
                        <div className="text-gray-500 text-xs">{dur} min · {new Date(s.date).toLocaleDateString()}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-display text-sm font-bold" style={{ color: peakColor }}>
                          {s.stats.peakTiltScore}%
                        </div>
                        <div className="label-tag text-[9px] text-gray-500">PEAK TILT</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              className="btn-primary w-full py-4"
              onClick={() => navigate('/setup')}
              id="new-session-from-profile"
              aria-label="Start new session"
            >
              NEW SESSION
            </button>
          </>
        )}
      </div>
    </div>
  );
};
