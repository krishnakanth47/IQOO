import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSessionStore } from '../store/sessionStore';
import { TiltChart } from '../components/TiltChart';
import { EventTimeline } from '../components/EventTimeline';
import { TILT_COLORS } from '../utils/constants';
import { requestSessionSummary } from '../services/aiService';
import { formatSeconds } from '../utils/calculations';
import { generateId } from '../utils/calculations';
import { StoredSession } from '../utils/types';

export const Summary: React.FC = () => {
  const navigate = useNavigate();
  const {
    finalStats, setup, sessionStartMs, tiltHistory, gameEvents,
    resetHistory, aiInsight, setAiInsight,
    addStoredSession, resetApp, geminiApiKey,
  } = useSessionStore();

  const [summaryLoading, setSummaryLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'timeline' | 'chart'>('overview');

  useEffect(() => {
    if (!finalStats || !setup) {
      navigate('/');
      return;
    }
    generateSummary();
    // Save session
    const session: StoredSession = {
      id: generateId(),
      date: Date.now(),
      setup,
      stats: finalStats,
      aiInsight: '',
    };
    addStoredSession(session);
  }, []);

  const generateSummary = async () => {
    if (!finalStats || !setup) { setSummaryLoading(false); return; }
    try {
      const summary = await requestSessionSummary(finalStats, setup, geminiApiKey);
      setAiInsight(summary.narrative);
    } catch {
      setAiInsight(
        `Your session lasted ${Math.round(((finalStats.endTime ?? Date.now()) - finalStats.startTime) / 60000)} minutes with a peak tilt risk of ${finalStats.peakTiltScore}%.`
      );
    }
    setSummaryLoading(false);
  };

  if (!finalStats || !setup) return null;

  const durationSeconds = Math.round(((finalStats.endTime ?? Date.now()) - finalStats.startTime) / 1000);
  const peakColor = TILT_COLORS[
    finalStats.peakTiltScore >= 76 ? 'HIGH'
      : finalStats.peakTiltScore >= 56 ? 'ELEVATED'
        : finalStats.peakTiltScore >= 31 ? 'WATCH' : 'STABLE'
  ];

  const stats = [
    { label: 'DURATION', value: formatSeconds(durationSeconds), color: '#00f5ff' },
    { label: 'PEAK TILT', value: `${finalStats.peakTiltScore}%`, color: peakColor },
    { label: 'AVG TILT', value: `${finalStats.avgTiltScore}%`, color: '#ffd600' },
    { label: 'EVENTS', value: finalStats.totalEvents, color: '#ff6b35' },
    { label: 'INTERVENTIONS', value: finalStats.interventions, color: '#7c3aed' },
    { label: 'RESETS', value: finalStats.resets, color: '#00ff88' },
  ];

  return (
    <div className="min-h-screen bg-brand-deep pb-12">
      {/* Header */}
      <div className="bg-[rgba(2,2,6,0.95)] border-b border-neon-cyan/10 px-4 py-4">
        <div className="max-w-lg mx-auto">
          <div className="label-tag text-[10px] text-gray-500 mb-1">SESSION COMPLETE</div>
          <h1 className="font-display text-2xl font-bold text-white">MATCH SUMMARY</h1>
          <p className="text-gray-500 text-xs">{setup.gameName} · {setup.gameType.replace('_', ' ')}</p>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 pt-5">
        {/* Tabs */}
        <div className="flex gap-1 mb-4 bg-[#0a0a1f] rounded-lg p-1">
          {(['overview', 'timeline', 'chart'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              id={`summary-tab-${tab}`}
              className={`flex-1 py-2 rounded-md text-[11px] font-gaming font-semibold uppercase tracking-wider transition-all ${
                activeTab === tab ? 'bg-neon-cyan/15 text-neon-cyan' : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              {tab === 'overview' ? '📊 OVERVIEW' : tab === 'timeline' ? '📋 EVENTS' : '📈 CHART'}
            </button>
          ))}
        </div>

        {/* Overview tab */}
        {activeTab === 'overview' && (
          <div className="space-y-4 animate-fadeIn">
            {/* Stats grid */}
            <div className="grid grid-cols-3 gap-3">
              {stats.map((s) => (
                <div key={s.label} className="glass-card p-3 text-center">
                  <div className="label-tag text-[9px] text-gray-500 mb-1">{s.label}</div>
                  <div className="font-display text-xl font-bold" style={{ color: s.color }}>
                    {s.value}
                  </div>
                </div>
              ))}
            </div>

            {/* AI Insight */}
            <div className="glass-card-elevated p-4">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xl">🧠</span>
                <div className="label-tag text-[11px] text-neon-cyan">AI SESSION INSIGHT</div>
              </div>
              {summaryLoading ? (
                <div className="flex items-center gap-2">
                  <div
                    className="w-4 h-4 border border-t-transparent rounded-full animate-spin-slow"
                    style={{ borderColor: '#00f5ff', borderTopColor: 'transparent' }}
                  />
                  <span className="text-gray-400 text-xs">Generating insight...</span>
                </div>
              ) : (
                <p className="text-gray-300 text-sm leading-relaxed">{aiInsight}</p>
              )}
            </div>

            {/* Performance breakdown */}
            <div className="glass-card p-4">
              <div className="label-tag text-[11px] text-gray-500 mb-3">PERFORMANCE BREAKDOWN</div>
              <div className="space-y-3">
                {[
                  {
                    label: 'Negative Events',
                    value: finalStats.negativeEvents,
                    max: Math.max(finalStats.totalEvents, 1),
                    color: '#ff6b35',
                  },
                  {
                    label: 'Frustration Events',
                    value: finalStats.frustrationEvents,
                    max: Math.max(finalStats.totalEvents, 1),
                    color: '#ff1744',
                  },
                  {
                    label: 'Peak Tilt Risk',
                    value: finalStats.peakTiltScore,
                    max: 100,
                    color: peakColor,
                  },
                ].map((bar) => (
                  <div key={bar.label}>
                    <div className="flex justify-between mb-1">
                      <span className="text-xs text-gray-400 font-gaming">{bar.label}</span>
                      <span className="text-xs font-bold" style={{ color: bar.color }}>
                        {bar.value}{bar.label.includes('Risk') ? '%' : ''}
                      </span>
                    </div>
                    <div className="bg-[#050510] rounded-full h-1.5 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-1000"
                        style={{
                          width: `${(bar.value / bar.max) * 100}%`,
                          backgroundColor: bar.color,
                          boxShadow: `0 0 6px ${bar.color}66`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Timeline tab */}
        {activeTab === 'timeline' && (
          <div className="glass-card p-4 animate-fadeIn">
            <EventTimeline
              events={gameEvents}
              sessionStartMs={sessionStartMs ?? Date.now()}
              resets={resetHistory}
            />
          </div>
        )}

        {/* Chart tab */}
        {activeTab === 'chart' && (
          <div className="glass-card p-4 animate-fadeIn">
            <div className="label-tag text-[11px] mb-3">TILT RISK TIMELINE</div>
            <TiltChart data={tiltHistory} height={200} />
          </div>
        )}

        {/* Actions */}
        <div className="space-y-3 mt-6">
          <button
            className="btn-primary w-full py-4 text-base"
            onClick={() => { resetApp(); navigate('/setup'); }}
            id="new-session-btn"
            aria-label="Start new gaming session"
          >
            NEW SESSION
          </button>
          <button
            className="btn-secondary w-full py-3 text-sm"
            onClick={() => { resetApp(); navigate('/'); }}
            id="back-home-btn"
            aria-label="Return to home"
          >
            BACK TO HOME
          </button>
          <button
            className="w-full py-3 text-sm text-gray-500 hover:text-gray-300 transition-colors font-gaming"
            onClick={() => navigate('/profile')}
            id="view-profile-btn"
            aria-label="View player profile"
          >
            VIEW PLAYER PROFILE
          </button>
        </div>
      </div>
    </div>
  );
};
