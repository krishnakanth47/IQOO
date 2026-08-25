import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSessionStore } from '../store/sessionStore';
import { useCamera } from '../hooks/useCamera';
import { useBlinkDetection } from '../hooks/useBlinkDetection';
import { useTiltEngine } from '../hooks/useTiltEngine';
import { TiltGauge } from '../components/TiltGauge';
import { CameraPreview } from '../components/CameraPreview';
import { SignalIndicator } from '../components/SignalIndicator';
import { GameEventLogger } from '../components/GameEventLogger';
import { SessionTimer } from '../components/SessionTimer';
import { EventTimeline } from '../components/EventTimeline';
import { TiltChart } from '../components/TiltChart';
import { GameEventType } from '../utils/types';
import { requestAIIntervention } from '../services/aiService';
import { formatSeconds } from '../utils/calculations';
import { CALIBRATION_DURATION_MS } from '../utils/constants';

type MonitorTab = 'dashboard' | 'events' | 'chart';

export const Monitoring: React.FC = () => {
  const navigate = useNavigate();
  const {
    appState, setAppState,
    setup, sessionStartMs, startSession,
    tiltOutput, gameEvents, tiltHistory,
    resetHistory, addReset, recordIntervention,
    setBaseline, addGameEvent,
    blinkData, setBlinkData,
    geminiApiKey, devMode,
  } = useSessionStore();

  const camera = useCamera();
  const [manualModeOnly, setManualModeOnly] = useState(false);
  const [calibrating, setCalibrating] = useState(false);
  const [activeTab, setActiveTab] = useState<MonitorTab>('dashboard');
  const [aiCheckPending, setAiCheckPending] = useState(false);
  const interventionLock = useRef(false);
  const baselineSet = useRef(false);

  const blinkDetection = useBlinkDetection(
    camera.videoRef,
    camera.isActive && !manualModeOnly,
    calibrating
  );

  // Run tilt engine
  useTiltEngine(
    blinkDetection.blinkState,
    blinkDetection.signalQuality,
    blinkDetection.baselineBlinkRate,
    manualModeOnly
  );

  // ── Init sequence ──
  useEffect(() => {
    if (appState === 'INITIALIZING') {
      initializeSession();
    }
  }, [appState]);

  const initializeSession = async () => {
    if (!camera.isActive) {
      await camera.start();
    }
  };

  // Handle camera result
  useEffect(() => {
    if (appState !== 'INITIALIZING') return;

    if (camera.error) {
      // Camera failed — switch to manual mode
      setManualModeOnly(true);
      setAppState('MANUAL_ONLY');
      startSession();
    } else if (camera.isActive) {
      // Camera good — start calibration
      setAppState('CALIBRATING');
      setCalibrating(true);
      startSession();
    }
  }, [camera.isActive, camera.error, appState]);

  // Calibration complete
  useEffect(() => {
    if (appState !== 'CALIBRATING') return;
    if (!blinkDetection.baselineEstablished) return;
    if (baselineSet.current) return;

    baselineSet.current = true;
    setBaseline(blinkDetection.baselineBlinkRate);
    setCalibrating(false);
    setAppState('MONITORING');
  }, [blinkDetection.baselineEstablished, blinkDetection.baselineBlinkRate, appState]);

  // Monitor for intervention trigger
  useEffect(() => {
    if (manualModeOnly) return; // MANUAL_ONLY → INTERVENTION blocked
    if (!tiltOutput.shouldIntervene) return;
    if (interventionLock.current) return;
    if (appState !== 'MONITORING' && appState !== 'ELEVATED') return;

    interventionLock.current = true;
    triggerIntervention();
  }, [tiltOutput.shouldIntervene, appState, manualModeOnly]);

  // Update elevated state
  useEffect(() => {
    if (appState === 'MONITORING' && tiltOutput.state === 'ELEVATED') {
      setAppState('ELEVATED');
    } else if (appState === 'ELEVATED' && tiltOutput.state !== 'ELEVATED' && tiltOutput.state !== 'HIGH') {
      setAppState('MONITORING');
    }
  }, [tiltOutput.state, appState]);

  const triggerIntervention = useCallback(async () => {
    setAiCheckPending(true);
    recordIntervention();

    // Run AI check
    if (setup && geminiApiKey) {
      const sessionDurationMs = sessionStartMs ? Date.now() - sessionStartMs : 0;
      const blinkDevPct = Math.round(blinkData.blinkDeviation * 100);
      const timeSinceReset = resetHistory.length > 0
        ? Math.round((Date.now() - resetHistory[resetHistory.length - 1]) / 60000)
        : null;

      try {
        await requestAIIntervention({
          sessionDurationMinutes: Math.round(sessionDurationMs / 60000),
          baselineBlinkRate: blinkData.baselineBlinkRate,
          currentBlinkRate: blinkData.blinkRate,
          blinkDeviationPct: blinkDevPct,
          signalConfidence: blinkData.confidence,
          negativeEvents: gameEvents.filter(e =>
            ['ROUGH_MATCH', 'BAD_PLAY', 'LOST_FIGHT', 'FRUSTRATED'].includes(e.type)
          ).length,
          frustrationEvents: gameEvents.filter(e => e.type === 'FRUSTRATED').length,
          recentNegativeEvents: gameEvents.filter(e => {
            const age = (Date.now() - e.wallTime) / 60000;
            return ['ROUGH_MATCH', 'BAD_PLAY', 'LOST_FIGHT', 'FRUSTRATED'].includes(e.type) && age <= 10;
          }).length,
          timeSinceLastResetMinutes: timeSinceReset,
          gameType: setup.gameType,
          gameName: setup.gameName,
        }, geminiApiKey);
      } catch { /* use deterministic reasoning */ }
    }

    setAiCheckPending(false);
    setAppState('INTERVENTION');
    navigate('/intervention');
  }, [setup, geminiApiKey, blinkData, gameEvents, resetHistory, sessionStartMs]);

  const handleManualMode = () => {
    setManualModeOnly(true);
    camera.stop();
    if (appState === 'INITIALIZING' || appState === 'CALIBRATING') {
      setAppState('MANUAL_ONLY');
      startSession();
    }
  };

  const handleEndSession = () => {
    const { endSession } = useSessionStore.getState();
    endSession();
    camera.stop();
    setAppState('SUMMARY');
    navigate('/summary');
  };

  // ── Calibration screen ──
  if (appState === 'INITIALIZING' || appState === 'CALIBRATING') {
    return <CalibrationScreen
      appState={appState}
      calibrationProgress={blinkDetection.calibrationProgress}
      videoRef={camera.videoRef}
      faceDetected={blinkDetection.blinkState.faceDetected}
    />;
  }

  const isMonitoring = appState === 'MONITORING' || appState === 'ELEVATED' || appState === 'MANUAL_ONLY';
  if (!isMonitoring) return null;

  const blinkDeviation = blinkData.blinkDeviation;

  return (
    <div className="min-h-screen bg-brand-deep pb-20">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-[rgba(2,2,6,0.95)] border-b border-neon-cyan/10 px-4 py-3">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div
              className="pulse-dot"
              style={{
                backgroundColor: manualModeOnly ? '#ff6b35' : '#00ff88',
                boxShadow: `0 0 6px ${manualModeOnly ? '#ff6b35' : '#00ff88'}`,
              }}
            />
            <span
              className="label-tag text-[10px]"
              style={{ color: manualModeOnly ? '#ff6b35' : '#00ff88' }}
            >
              {manualModeOnly ? 'MANUAL MODE' : 'PLAYER MONITORING'}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <SessionTimer startMs={sessionStartMs} compact />
            <button
              onClick={handleEndSession}
              className="btn-secondary py-1.5 px-3 text-[11px]"
              id="end-session-btn"
              aria-label="End gaming session"
            >
              END
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-lg mx-auto px-4 pt-4">
        {/* Dev mode banner */}
        {devMode && (
          <div className="mb-3 px-3 py-2 rounded-lg bg-yellow-500/10 border border-yellow-500/30 text-center">
            <span className="label-tag text-[10px] text-neon-yellow">⚠ DEVELOPMENT MODE — SIMULATED DATA</span>
          </div>
        )}

        {/* Manual mode warning */}
        {manualModeOnly && (
          <div className="mb-4 glass-card p-4 border-orange-500/25">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-orange-400 text-lg">⚠️</span>
              <span className="label-tag text-[11px] text-orange-400">AI PLAYER MONITORING OFF</span>
            </div>
            <p className="text-gray-400 text-xs leading-relaxed">
              Game events can still be logged, but TiltGuard cannot calculate player tilt risk without a valid behavioral signal.
            </p>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 mb-4 bg-[#0a0a1f] rounded-lg p-1">
          {(['dashboard', 'events', 'chart'] as MonitorTab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              id={`tab-${tab}`}
              aria-label={`Switch to ${tab} tab`}
              className={`flex-1 py-2 rounded-md text-[11px] font-gaming font-semibold uppercase tracking-wider transition-all ${
                activeTab === tab
                  ? 'bg-neon-cyan/15 text-neon-cyan'
                  : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              {tab === 'dashboard' ? '📊 STATS' : tab === 'events' ? '📋 EVENTS' : '📈 CHART'}
            </button>
          ))}
        </div>

        {/* Dashboard tab */}
        {activeTab === 'dashboard' && (
          <div className="space-y-4 animate-fadeIn">
            {/* Tilt gauge + camera row */}
            <div className="flex gap-4">
              {/* Tilt gauge */}
              <div className="glass-card-elevated p-4 flex flex-col items-center justify-center flex-1">
                <TiltGauge
                  score={tiltOutput.tiltScore}
                  state={tiltOutput.state}
                  confidence={tiltOutput.confidence}
                  size="md"
                />
              </div>

              {/* Camera preview */}
              <div className="w-[170px] shrink-0">
                {!manualModeOnly ? (
                  <CameraPreview
                    videoRef={camera.videoRef}
                    isActive={camera.isActive}
                    isLoading={camera.isLoading}
                    error={camera.error}
                    errorMessage={camera.errorMessage}
                    signalQuality={blinkDetection.signalQuality}
                    faceDetected={blinkDetection.blinkState.faceDetected}
                    onManualMode={handleManualMode}
                  />
                ) : (
                  <div className="glass-card p-3 text-center h-full flex flex-col items-center justify-center gap-2">
                    <span className="text-3xl">🎮</span>
                    <span className="label-tag text-[9px] text-orange-400">MANUAL LOG</span>
                  </div>
                )}
              </div>
            </div>

            {/* Signal indicator */}
            <SignalIndicator
              quality={manualModeOnly ? 'UNAVAILABLE' : blinkDetection.signalQuality}
              faceDetected={blinkDetection.blinkState.faceDetected}
              blinkRate={blinkData.blinkRate}
              baselineRate={blinkData.baselineBlinkRate}
              deviation={blinkDeviation}
              manualMode={manualModeOnly}
            />

            {/* Stats row */}
            <div className="grid grid-cols-3 gap-3">
              {[
                {
                  label: 'ROUGH MATCHES',
                  value: gameEvents.filter(e => e.type === 'ROUGH_MATCH').length,
                  color: '#ff6b35',
                },
                {
                  label: 'FRUSTRATED',
                  value: gameEvents.filter(e => e.type === 'FRUSTRATED').length,
                  color: '#ff1744',
                },
                {
                  label: 'RESETS',
                  value: resetHistory.length,
                  color: '#7c3aed',
                },
              ].map((stat) => (
                <div key={stat.label} className="glass-card p-3 text-center">
                  <div className="label-tag text-[9px] text-gray-500 mb-1">{stat.label}</div>
                  <div className="font-display text-xl font-bold" style={{ color: stat.color }}>
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>

            {/* Tilt reason */}
            {tiltOutput.reasons && tiltOutput.reasons.length > 0 && (
              <div className="glass-card p-3">
                <div className="label-tag text-[9px] text-gray-500 mb-1">ENGINE ANALYSIS</div>
                <p className="text-gray-300 text-xs leading-relaxed">{tiltOutput.reasons.join(', ')}</p>
              </div>
            )}

            {/* Event logger */}
            <GameEventLogger onEvent={addGameEvent} />
          </div>
        )}

        {/* Events tab */}
        {activeTab === 'events' && (
          <div className="glass-card p-4 animate-fadeIn">
            <div className="label-tag text-[11px] mb-3">EVENT TIMELINE</div>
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
            <div className="label-tag text-[11px] mb-3">TILT RISK OVER TIME</div>
            <TiltChart data={tiltHistory} height={200} />
            <div className="mt-3 flex gap-3 justify-center">
              {[
                { label: 'STABLE', color: '#00ff88' },
                { label: 'WATCH', color: '#ffd600' },
                { label: 'ELEVATED', color: '#ff6b35' },
                { label: 'HIGH', color: '#ff1744' },
              ].map((z) => (
                <div key={z.label} className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-sm" style={{ backgroundColor: z.color }} />
                  <span className="label-tag text-[9px]" style={{ color: z.color }}>{z.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ── Calibration sub-screen ──
const CalibrationScreen: React.FC<{
  appState: string;
  calibrationProgress: number;
  videoRef: React.RefObject<HTMLVideoElement>;
  faceDetected: boolean;
}> = ({ appState, calibrationProgress, videoRef, faceDetected }) => {
  const pct = Math.round(calibrationProgress * 100);

  return (
    <div className="min-h-screen bg-brand-deep flex items-center justify-center px-6">
      <div className="max-w-sm w-full text-center animate-fadeInUp">
        {appState === 'INITIALIZING' ? (
          <>
            <div className="w-12 h-12 border-2 border-t-transparent border-neon-cyan rounded-full animate-spin-slow mx-auto mb-6" />
            <h2 className="font-display text-xl font-bold text-white mb-2">INITIALIZING</h2>
            <p className="text-gray-400 text-sm">Setting up camera and AI model...</p>
          </>
        ) : (
          <>
            <div className="mb-6">
              <div className="text-4xl mb-4">👁</div>
              <h2 className="font-display text-xl font-bold text-white mb-2">
                CALIBRATING PLAYER BASELINE
              </h2>
              <p className="text-gray-400 text-sm leading-relaxed mb-2">
                Keep your face visible and continue normally.
              </p>
              {faceDetected ? (
                <div className="flex items-center gap-2 justify-center">
                  <div className="pulse-dot" style={{ backgroundColor: '#00ff88', boxShadow: '0 0 6px #00ff88' }} />
                  <span className="text-neon-green text-xs font-gaming">FACE DETECTED</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 justify-center">
                  <div className="w-2 h-2 rounded-full bg-yellow-500 opacity-60" />
                  <span className="text-yellow-500 text-xs font-gaming">SEARCHING FOR FACE...</span>
                </div>
              )}
            </div>

            {/* Progress bar */}
            <div className="bg-[#0a0a1f] rounded-full h-2 overflow-hidden mb-2">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${pct}%`,
                  background: 'linear-gradient(90deg, #3d5afe, #00f5ff)',
                  boxShadow: '0 0 8px rgba(0,245,255,0.4)',
                }}
              />
            </div>
            <span className="label-tag text-[10px] text-gray-500">{pct}% COMPLETE</span>

            {/* Small preview */}
            <div className="mt-6 w-28 h-20 mx-auto rounded-lg overflow-hidden bg-[#0a0a1f] border border-neon-cyan/10">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover scale-x-[-1]"
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
};
