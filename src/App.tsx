import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Landing } from './pages/Landing';
import { SessionSetup } from './pages/SessionSetup';
import { Monitoring } from './pages/Monitoring';
import { Intervention } from './pages/Intervention';
import { ResetScreen } from './pages/ResetScreen';
import { Summary } from './pages/Summary';
import { Profile } from './pages/Profile';
import { GameLibrary } from './pages/GameLibrary';
import { GameLayout } from './pages/GameLayout';
import { useSessionStore } from './store/sessionStore';

// Dev mode panel (only shown when devMode is active)
const DevPanel: React.FC = () => {
  const { devMode, setDevMode, setAppState, setBlinkData, setTiltOutput, setBaseline, startSession, setSetup } = useSessionStore();

  if (!devMode) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 glass-card p-3 max-w-[200px]">
      <div className="label-tag text-[9px] text-neon-yellow mb-2">⚠ DEV MODE</div>
      <div className="space-y-1.5">
        <button
          className="w-full text-[10px] py-1.5 rounded border border-neon-cyan/20 text-neon-cyan hover:bg-neon-cyan/10 font-gaming"
          onClick={() => {
            setSetup({ gameType: 'FPS', gameName: 'Reflex Rush', sessionGoal: 'TRAINING' });
            setAppState('MONITORING');
            startSession();
            setBaseline(19);
            setBlinkData({ blinkRate: 12, baselineBlinkRate: 19, blinkDeviation: -0.37, confidence: 0.92, signalQuality: 'STRONG', faceDetected: true, lastBlinkTime: Date.now(), totalBlinks: 24, dataFreshness: 0 });
            setTiltOutput({ tiltScore: 68, blinkDeviation: -0.37, performanceDrop: 0, reactionDeviation: 0, confidence: 0.85, state: 'ELEVATED', reasons: ['Blink rate reduced -37% from baseline'], shouldIntervene: false });
            window.location.href = '/play/reflex-rush';
          }}
        >
          SIM: ELEVATED TILT
        </button>
        <button
          className="w-full text-[10px] py-1.5 rounded border border-red-500/20 text-red-400 hover:bg-red-500/10 font-gaming"
          onClick={() => {
            setSetup({ gameType: 'FPS', gameName: 'Aim Strike', sessionGoal: 'TRAINING' });
            setAppState('MONITORING');
            startSession();
            setBaseline(19);
            setBlinkData({ blinkRate: 8, baselineBlinkRate: 19, blinkDeviation: -0.58, confidence: 0.94, signalQuality: 'STRONG', faceDetected: true, lastBlinkTime: Date.now(), totalBlinks: 18, dataFreshness: 0 });
            setTiltOutput({ tiltScore: 82, blinkDeviation: -0.58, performanceDrop: 0.2, reactionDeviation: 0.1, confidence: 0.90, state: 'HIGH', reasons: ['Blink rate dropped 58%, multiple frustration events'], shouldIntervene: true });
            window.location.href = '/play/aim-strike';
          }}
        >
          SIM: HIGH TILT
        </button>
        <button
          className="w-full text-[10px] py-1.5 rounded border border-orange-500/20 text-orange-400 hover:bg-orange-500/10 font-gaming"
          onClick={() => {
            setSetup({ gameType: 'STRATEGY', gameName: 'Color Clash', sessionGoal: 'CASUAL' });
            setAppState('MANUAL_ONLY');
            startSession();
            window.location.href = '/play/color-clash';
          }}
        >
          SIM: MANUAL MODE
        </button>
        <button
          className="w-full text-[10px] py-1.5 rounded border border-gray-500/20 text-gray-400 hover:bg-gray-500/10 font-gaming"
          onClick={() => setDevMode(false)}
        >
          EXIT DEV MODE
        </button>
      </div>
    </div>
  );
};

export default function App() {
  const { setDevMode } = useSessionStore();

  // Enable dev mode with keyboard shortcut Ctrl+Shift+D
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'D') {
        setDevMode(true);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/library" element={<GameLibrary />} />
        <Route path="/setup" element={<SessionSetup />} />
        <Route path="/play/:gameId" element={<GameLayout />} />
        <Route path="/monitor" element={<Monitoring />} />
        <Route path="/intervention" element={<Intervention />} />
        <Route path="/reset" element={<ResetScreen />} />
        <Route path="/summary" element={<Summary />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <DevPanel />
    </BrowserRouter>
  );
}
