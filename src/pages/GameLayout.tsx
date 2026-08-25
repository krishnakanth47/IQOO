import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSessionStore } from '../store/sessionStore';
import { useCamera } from '../hooks/useCamera';
import { useBlinkDetection } from '../hooks/useBlinkDetection';
import { useTiltEngine } from '../hooks/useTiltEngine';
import { requestAIIntervention } from '../services/aiService';
import { GAME_REGISTRY } from '../games/GameRegistry';
import { TiltGuardWidget } from '../components/TiltGuardWidget';
import { GameResults } from '../components/GameResults';

// Import all games
import { ReflexRush } from '../games/ReflexRush';
import { AimStrike } from '../games/AimStrike';
import { ColorClash } from '../games/ColorClash';
import { MemoryGrid } from '../games/MemoryGrid';
import { QuickMath } from '../games/QuickMath';
import { DodgeZone } from '../games/DodgeZone';

const GAME_COMPONENTS: Record<string, React.FC<{ isPaused: boolean; onGameOver: () => void }>> = {
  'reflex-rush': ReflexRush,
  'aim-strike': AimStrike,
  'color-clash': ColorClash,
  'memory-grid': MemoryGrid,
  'quick-math': QuickMath,
  'dodge-zone': DodgeZone,
};

export const GameLayout: React.FC = () => {
  const { gameId } = useParams();
  const navigate = useNavigate();
  const {
    appState, setAppState,
    setup, sessionStartMs,
    tiltOutput, gameEvents, resetHistory,
    recordIntervention, blinkData, setBaseline,
    geminiApiKey, isPaused, gameMetrics
  } = useSessionStore();

  const camera = useCamera();
  const [manualModeOnly, setManualModeOnly] = useState(false);
  const [calibrating, setCalibrating] = useState(true);
  const [isGameOver, setIsGameOver] = useState(false);
  const baselineSet = useRef(false);
  const interventionLock = useRef(false);

  const GameComponent = gameId ? GAME_COMPONENTS[gameId] : null;
  const gameDef = gameId ? GAME_REGISTRY.find(g => g.id === gameId) : null;

  const blinkDetection = useBlinkDetection(
    camera.videoRef,
    camera.isActive && !manualModeOnly,
    calibrating
  );

  useTiltEngine(
    blinkDetection.blinkState,
    blinkDetection.signalQuality,
    blinkDetection.baselineBlinkRate,
    manualModeOnly
  );

  // ── Init Sequence ──
  useEffect(() => {
    if (!GameComponent || !gameDef) {
      navigate('/library');
      return;
    }
    if (appState === 'INITIALIZING') {
      camera.start();
    }
  }, [appState, GameComponent, gameDef]);

  // Handle camera response
  useEffect(() => {
    if (appState !== 'INITIALIZING') return;
    if (camera.error) {
      setManualModeOnly(true);
      setAppState('MANUAL_ONLY');
      setCalibrating(false);
    } else if (camera.isActive) {
      setAppState('CALIBRATING');
    }
  }, [camera.isActive, camera.error, appState]);

  // Calibration completion
  useEffect(() => {
    if (appState !== 'CALIBRATING') return;
    if (!blinkDetection.baselineEstablished) return;
    if (baselineSet.current) return;
    
    baselineSet.current = true;
    setBaseline(blinkDetection.baselineBlinkRate);
    setCalibrating(false);
    setAppState('MONITORING');
  }, [blinkDetection.baselineEstablished, blinkDetection.baselineBlinkRate, appState]);

  // Tilt intervention trigger
  useEffect(() => {
    if (manualModeOnly || isGameOver || isPaused) return;
    if (!tiltOutput.shouldIntervene) return;
    if (interventionLock.current) return;
    
    // Engine signaled intervention.
    interventionLock.current = true;
    triggerIntervention();
  }, [tiltOutput.shouldIntervene, manualModeOnly, isGameOver, isPaused]);

  const triggerIntervention = useCallback(async () => {
    recordIntervention();
    // Navigate to intervention screen which will overlay and setPaused(true)
    setAppState('INTERVENTION');
    navigate('/intervention');
    // Lock resets when component remounts
    setTimeout(() => { interventionLock.current = false; }, 2000);
  }, []);

  const handleGameOver = useCallback(() => {
    setIsGameOver(true);
  }, []);

  const handleEndSession = useCallback(() => {
    const { endSession } = useSessionStore.getState();
    endSession();
    camera.stop();
    setAppState('SUMMARY');
    navigate('/summary');
  }, [camera]);

  const handlePlayAgain = useCallback(() => {
    setIsGameOver(false);
    // Game components should reset themselves on remount or via props,
    // but easiest is to re-render. We can rely on React keying if needed, 
    // or just let the component handle it.
  }, []);

  // Show Calibration screen if calibrating
  if (appState === 'INITIALIZING' || appState === 'CALIBRATING') {
    const pct = Math.round(blinkDetection.calibrationProgress * 100);
    return (
      <div className="min-h-screen bg-brand-deep flex items-center justify-center px-6">
        <div className="max-w-sm w-full text-center">
          <div className="text-4xl mb-4">👁</div>
          <h2 className="font-display text-xl font-bold text-white mb-2">CALIBRATING BASELINE</h2>
          <p className="text-gray-400 text-sm mb-6">Analyzing your blink rate before starting {gameDef?.name}.</p>
          <div className="bg-[#0a0a1f] rounded-full h-2 mb-2">
            <div className="h-full bg-neon-cyan rounded-full transition-all" style={{ width: `${pct}%` }} />
          </div>
          <span className="text-[10px] text-gray-500">{pct}% COMPLETE</span>
          
          <div className="mt-6 w-28 h-20 mx-auto rounded-lg overflow-hidden bg-[#0a0a1f] border border-neon-cyan/10">
             <video ref={camera.videoRef} autoPlay playsInline muted className="w-full h-full object-cover scale-x-[-1]" />
          </div>
        </div>
      </div>
    );
  }

  if (!GameComponent) return null;

  return (
    <div className="min-h-screen bg-brand-deep relative">
      {/* Hidden camera element needed for mediapipe */}
      <video ref={camera.videoRef} autoPlay playsInline muted className="hidden" />

      {/* TiltGuard Overlay */}
      {!isGameOver && (
        <TiltGuardWidget 
          tiltScore={tiltOutput.tiltScore} 
          tiltState={tiltOutput.state} 
          isMonitoring={!isPaused && (appState === 'MONITORING' || appState === 'ELEVATED')}
        />
      )}

      {/* Game Area */}
      <div className="w-full h-screen relative z-10 flex flex-col">
        {isGameOver ? (
          <GameResults
            gameName={gameDef?.name || 'Game'}
            metrics={gameMetrics || { score: 0, accuracy: 100, mistakes: 0, averageReactionTime: 0, recentReactionTime: 0, streak: 0, difficulty: 1, positiveEvents: 0, negativeEvents: 0 }}
            tiltOutput={tiltOutput}
            interventions={useSessionStore.getState().interventionCount}
            onPlayAgain={handlePlayAgain}
            onEndSession={handleEndSession}
          />
        ) : (
          <GameComponent isPaused={isPaused} onGameOver={handleGameOver} />
        )}
      </div>
    </div>
  );
};
