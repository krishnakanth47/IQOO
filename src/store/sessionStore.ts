import { create } from 'zustand';
import {
  AppState, SessionSetup, GameEvent, GameEventType,
  BlinkData, SessionStats, StoredSession, GameMetrics
} from '../utils/types';
import { TiltResult, TiltState } from '../engine/tiltEngine';
import { generateId } from '../utils/calculations';
import { TILT_HISTORY_INTERVAL_MS } from '../utils/constants';

interface SessionStore {
  // App state
  appState: AppState;
  setAppState: (state: AppState) => void;

  // Dev mode
  devMode: boolean;
  setDevMode: (v: boolean) => void;

  // Gemini API key
  geminiApiKey: string;
  setGeminiApiKey: (key: string) => void;

  // Session setup
  setup: SessionSetup | null;
  setSetup: (setup: SessionSetup) => void;

  // Session timing
  sessionStartMs: number | null;
  startSession: () => void;
  endSession: () => void;

  // Blink & signal data
  blinkData: BlinkData;
  setBlinkData: (data: Partial<BlinkData>) => void;

  // Baseline
  baselineEstablished: boolean;
  baselineBlinkRate: number;
  setBaseline: (rate: number) => void;

  // Tilt engine output
  tiltOutput: TiltResult;
  setTiltOutput: (output: TiltResult) => void;

  // Game events
  gameEvents: GameEvent[];
  addGameEvent: (type: GameEventType) => void;

  // Real-time game metrics
  gameMetrics: GameMetrics | null;
  setGameMetrics: (metrics: GameMetrics) => void;

  // Game pause state (for interventions)
  isPaused: boolean;
  setPaused: (paused: boolean) => void;

  // Tilt history for chart
  tiltHistory: { time: number; score: number }[];
  recordTiltHistory: () => void;

  // Reset tracking
  resetHistory: number[];
  addReset: () => void;

  // Intervention tracking
  interventionCount: number;
  lastInterventionTime: number | null;
  recordIntervention: () => void;

  // Session stats (computed on end)
  finalStats: SessionStats | null;
  aiInsight: string;
  setAiInsight: (insight: string) => void;

  // Stored sessions
  storedSessions: StoredSession[];
  addStoredSession: (session: StoredSession) => void;
  loadStoredSessions: () => void;

  // Reset entire session (not game reset, app reset)
  resetApp: () => void;
}

const DEFAULT_BLINK_DATA: BlinkData = {
  blinkRate: 0,
  baselineBlinkRate: 0,
  blinkDeviation: 0,
  confidence: 0,
  signalQuality: 'UNAVAILABLE',
  faceDetected: false,
  lastBlinkTime: 0,
  totalBlinks: 0,
  dataFreshness: 999,
};

const DEFAULT_TILT_OUTPUT: TiltResult = {
  tiltScore: 0,
  state: 'STABLE',
  blinkDeviation: 0,
  performanceDrop: 0,
  reactionDeviation: 0,
  confidence: 0,
  shouldIntervene: false,
  reasons: ['Awaiting signal'],
};

export const useSessionStore = create<SessionStore>((set, get) => ({
  appState: 'IDLE',
  setAppState: (state) => set({ appState: state }),

  devMode: false,
  setDevMode: (v) => set({ devMode: v }),

  geminiApiKey: localStorage.getItem('tg_gemini_key') ?? '',
  setGeminiApiKey: (key) => {
    localStorage.setItem('tg_gemini_key', key);
    set({ geminiApiKey: key });
  },

  setup: null,
  setSetup: (setup) => set({ setup }),

  sessionStartMs: null,
  startSession: () => set({ sessionStartMs: Date.now() }),
  endSession: () => {
    const store = get();
    const sessionStartMs = store.sessionStartMs;
    if (!sessionStartMs) return;

    const tiltScores = store.tiltHistory.map(h => h.score);
    const avgTilt = tiltScores.length
      ? Math.round(tiltScores.reduce((a, b) => a + b, 0) / tiltScores.length)
      : 0;

    const stats: SessionStats = {
      startTime: sessionStartMs,
      endTime: Date.now(),
      peakTiltScore: store.tiltHistory.length
        ? Math.max(...store.tiltHistory.map(h => h.score))
        : 0,
      avgTiltScore: avgTilt,
      totalEvents: store.gameEvents.length,
      negativeEvents: store.gameEvents.filter(e =>
        ['ROUGH_MATCH', 'BAD_PLAY', 'LOST_FIGHT', 'FRUSTRATED', 'MISTAKE', 'SLOW_RESPONSE', 'MISS', 'WRONG_ANSWER', 'COLLISION'].includes(e.type)
      ).length,
      frustrationEvents: store.gameEvents.filter(e => e.type === 'FRUSTRATED').length,
      interventions: store.interventionCount,
      resets: store.resetHistory.length,
      tiltHistory: store.tiltHistory,
      eventLog: store.gameEvents,
      gameMetrics: store.gameMetrics ? {
        score: store.gameMetrics.score,
        accuracy: store.gameMetrics.accuracy,
        mistakes: store.gameMetrics.mistakes,
        reactionTime: store.gameMetrics.averageReactionTime,
      } : undefined,
    };

    set({ finalStats: stats });
  },

  blinkData: DEFAULT_BLINK_DATA,
  setBlinkData: (data) => set((s) => ({ blinkData: { ...s.blinkData, ...data } })),

  baselineEstablished: false,
  baselineBlinkRate: 0,
  setBaseline: (rate) => set({
    baselineEstablished: true,
    baselineBlinkRate: rate,
    blinkData: { ...get().blinkData, baselineBlinkRate: rate },
  }),

  tiltOutput: DEFAULT_TILT_OUTPUT,
  setTiltOutput: (output) => set({ tiltOutput: output }),

  gameEvents: [],
  addGameEvent: (type) => {
    const sessionStartMs = get().sessionStartMs;
    if (!sessionStartMs) return;
    const event: GameEvent = {
      id: generateId(),
      type,
      timestamp: Date.now() - sessionStartMs,
      wallTime: Date.now(),
    };
    set((s) => ({ gameEvents: [...s.gameEvents, event] }));
  },

  gameMetrics: null,
  setGameMetrics: (metrics) => set({ gameMetrics: metrics }),

  isPaused: false,
  setPaused: (paused) => set({ isPaused: paused }),

  tiltHistory: [],
  recordTiltHistory: () => {
    const { sessionStartMs, tiltOutput, tiltHistory } = get();
    if (!sessionStartMs) return;
    const now = Date.now() - sessionStartMs;
    // Only record if enough time has passed
    const last = tiltHistory[tiltHistory.length - 1];
    if (last && now - last.time < TILT_HISTORY_INTERVAL_MS) return;
    set((s) => ({
      tiltHistory: [...s.tiltHistory, { time: Math.floor(now / 1000), score: tiltOutput.tiltScore }],
    }));
  },

  resetHistory: [],
  addReset: () => {
    set((s) => ({ resetHistory: [...s.resetHistory, Date.now()] }));
  },

  interventionCount: 0,
  lastInterventionTime: null,
  recordIntervention: () => {
    set((s) => ({
      interventionCount: s.interventionCount + 1,
      lastInterventionTime: Date.now(),
    }));
  },

  finalStats: null,
  aiInsight: '',
  setAiInsight: (insight) => set({ aiInsight: insight }),

  storedSessions: [],
  addStoredSession: (session) => {
    const sessions = [...get().storedSessions, session];
    localStorage.setItem('tg_sessions', JSON.stringify(sessions));
    set({ storedSessions: sessions });
  },
  loadStoredSessions: () => {
    try {
      const raw = localStorage.getItem('tg_sessions');
      if (raw) set({ storedSessions: JSON.parse(raw) });
    } catch { /* ignore */ }
  },

  resetApp: () => set({
    appState: 'IDLE',
    setup: null,
    sessionStartMs: null,
    blinkData: DEFAULT_BLINK_DATA,
    baselineEstablished: false,
    baselineBlinkRate: 0,
    tiltOutput: DEFAULT_TILT_OUTPUT,
    gameEvents: [],
    gameMetrics: null,
    isPaused: false,
    tiltHistory: [],
    resetHistory: [],
    interventionCount: 0,
    lastInterventionTime: null,
    finalStats: null,
    aiInsight: '',
  }),
}));
