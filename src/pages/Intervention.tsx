import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSessionStore } from '../store/sessionStore';
import { GAME_TYPE_RESET_MSG, TILT_COLORS } from '../utils/constants';
import { requestAIIntervention } from '../services/aiService';
import { AIInterventionResponse } from '../utils/types';

export const Intervention: React.FC = () => {
  const navigate = useNavigate();
  const {
    setup, tiltOutput, blinkData, gameEvents,
    resetHistory, sessionStartMs, addReset, setAppState,
    geminiApiKey, setPaused, gameMetrics
  } = useSessionStore();

  const [aiResponse, setAiResponse] = useState<AIInterventionResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const tiltColor = TILT_COLORS[tiltOutput.state];

  useEffect(() => {
    setPaused(true);
    loadAIResponse();
  }, [setPaused]);

  const loadAIResponse = async () => {
    if (!setup) { setLoading(false); return; }

    // Build deterministic fallback
    const negEvents = gameEvents.filter(e =>
      ['ROUGH_MATCH', 'BAD_PLAY', 'LOST_FIGHT', 'FRUSTRATED'].includes(e.type)
    ).length;
    const frustEvents = gameEvents.filter(e => e.type === 'FRUSTRATED').length;
    const recentNeg = gameEvents.filter(e => {
      const ageMins = (Date.now() - e.wallTime) / 60000;
      return ['ROUGH_MATCH', 'BAD_PLAY', 'LOST_FIGHT', 'FRUSTRATED'].includes(e.type) && ageMins <= 10;
    }).length;
    const timeSinceReset = resetHistory.length > 0
      ? Math.round((Date.now() - resetHistory[resetHistory.length - 1]) / 60000)
      : null;
    const sessionMin = sessionStartMs ? Math.round((Date.now() - sessionStartMs) / 60000) : 0;
    const blinkDevPct = Math.round(blinkData.blinkDeviation * 100);

    try {
      const response = await requestAIIntervention(
        {
          sessionDurationMinutes: sessionMin,
          baselineBlinkRate: blinkData.baselineBlinkRate,
          currentBlinkRate: blinkData.blinkRate,
          blinkDeviationPct: blinkDevPct,
          signalConfidence: blinkData.confidence,
          negativeEvents: negEvents,
          frustrationEvents: frustEvents,
          recentNegativeEvents: recentNeg,
          timeSinceLastResetMinutes: timeSinceReset,
          gameType: setup.gameType,
          gameName: setup.gameName,
          accuracy: gameMetrics?.accuracy,
          mistakes: gameMetrics?.mistakes,
          reactionTime: gameMetrics?.averageReactionTime,
        },
        geminiApiKey
      );
      setAiResponse(response);
    } catch {
      // Use built-in fallback
      setAiResponse({
        shouldIntervene: true,
        severity: tiltOutput.state === 'HIGH' ? 'HIGH' : 'MODERATE',
        headline: 'Your gameplay pattern has shifted',
        explanation: tiltOutput.reasons.join('. ') || 'Your behavioral signals show a meaningful change from your personal baseline.',
        suggestion: GAME_TYPE_RESET_MSG[setup.gameType],
        resetDuration: 2,
      });
    }
    setLoading(false);
  };

  const handleReset = () => {
    addReset();
    setAppState('RESET');
    navigate('/reset');
  };

  const handleContinue = () => {
    setPaused(false);
    setAppState('MONITORING');
    navigate(-1);
  };

  const blinkDevPct = Math.round(blinkData.blinkDeviation * 100);

  return (
    <div className="min-h-screen bg-brand-deep flex items-start justify-center px-4 py-8">
      {/* Background pulse */}
      <div
        className="fixed inset-0 pointer-events-none opacity-5 animate-tiltPulse"
        style={{ background: `radial-gradient(circle at 50% 30%, ${tiltColor}, transparent 70%)` }}
      />

      <div className="relative z-10 max-w-md w-full animate-fadeInUp">
        {/* Warning badge */}
        <div className="text-center mb-6">
          <div
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border mb-4"
            style={{
              borderColor: `${tiltColor}50`,
              backgroundColor: `${tiltColor}12`,
            }}
          >
            <div
              className="pulse-dot"
              style={{ backgroundColor: tiltColor, boxShadow: `0 0 8px ${tiltColor}` }}
            />
            <span className="label-tag text-sm" style={{ color: tiltColor }}>
              TILT ALERT
            </span>
          </div>

          <h1 className="font-display text-3xl font-black text-white mb-2">
            {loading ? 'ANALYZING...' : (aiResponse?.headline?.toUpperCase() ?? 'YOUR PATTERN HAS SHIFTED')}
          </h1>
        </div>

        {loading ? (
          <div className="flex flex-col items-center gap-3 py-8">
            <div
              className="w-10 h-10 border-2 border-t-transparent rounded-full animate-spin-slow"
              style={{ borderColor: tiltColor, borderTopColor: 'transparent' }}
            />
            <span className="label-tag text-xs text-gray-400">AI ANALYZING YOUR SESSION...</span>
          </div>
        ) : (
          <>
            {/* Signal context */}
            <div className="glass-card-elevated p-4 mb-4">
              <div className="label-tag text-[10px] text-gray-500 mb-3">SIGNAL CONTEXT</div>
              <div className="grid grid-cols-3 gap-3 mb-3">
                <div className="text-center">
                  <div className="label-tag text-[9px] text-gray-500">TILT RISK</div>
                  <div className="font-display text-lg font-bold" style={{ color: tiltColor }}>
                    {tiltOutput.tiltScore}%
                  </div>
                </div>
                <div className="text-center">
                  <div className="label-tag text-[9px] text-gray-500">BLINK CHANGE</div>
                  <div className="font-display text-lg font-bold text-neon-orange">
                    {blinkDevPct > 0 ? `+${blinkDevPct}` : blinkDevPct}%
                  </div>
                </div>
                <div className="text-center">
                  <div className="label-tag text-[9px] text-gray-500">EVENTS</div>
                  <div className="font-display text-lg font-bold text-neon-yellow">
                    {gameEvents.filter(e => ['ROUGH_MATCH', 'BAD_PLAY', 'LOST_FIGHT', 'FRUSTRATED'].includes(e.type)).length}
                  </div>
                </div>
              </div>

              {/* AI explanation */}
              <div className="pt-3 border-t border-[rgba(0,245,255,0.08)]">
                <p className="text-gray-300 text-sm leading-relaxed">
                  {aiResponse?.explanation ?? tiltOutput.reasons.join('. ')}
                </p>
              </div>
            </div>

            {/* Suggestion */}
            {aiResponse?.suggestion && (
              <div
                className="glass-card p-4 mb-6"
                style={{ borderColor: `${tiltColor}30` }}
              >
                <div className="label-tag text-[10px] text-gray-500 mb-2">SUGGESTED RESET</div>
                <p className="text-white text-sm font-gaming font-semibold leading-relaxed">
                  {aiResponse.suggestion}
                </p>
              </div>
            )}

            {/* Actions */}
            <div className="space-y-3">
              <button
                className="btn-primary w-full py-4 text-base"
                onClick={handleReset}
                id="take-reset-btn"
                aria-label="Take a 2-minute reset"
              >
                TAKE A {aiResponse?.resetDuration ?? 2}-MINUTE RESET
              </button>
              <button
                className="btn-secondary w-full py-3 text-sm"
                onClick={handleContinue}
                id="continue-playing-btn"
                aria-label="Continue playing"
              >
                CONTINUE PLAYING
              </button>
            </div>

            <p className="text-center text-gray-600 text-xs mt-4">
              This is a performance suggestion, not a medical assessment.
            </p>
          </>
        )}
      </div>
    </div>
  );
};
