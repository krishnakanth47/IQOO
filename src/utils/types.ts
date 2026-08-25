// Application state machine
export type AppState =
  | 'IDLE'
  | 'INITIALIZING'
  | 'CALIBRATING'
  | 'MONITORING'
  | 'MANUAL_ONLY'
  | 'ELEVATED'
  | 'INTERVENTION'
  | 'RESET'
  | 'RESUMED'
  | 'SUMMARY';

export type GameType = 'FPS' | 'BATTLE_ROYALE' | 'MOBA' | 'RACING' | 'STRATEGY' | 'OTHER';
export type SessionGoal = 'RANK_PUSH' | 'TOURNAMENT' | 'CASUAL' | 'TRAINING';

export type SignalQuality = 'STRONG' | 'WEAK' | 'LOST' | 'UNAVAILABLE';

export type GameEventType =
  | 'ROUGH_MATCH'
  | 'BAD_PLAY'
  | 'LOST_FIGHT'
  | 'FRUSTRATED'
  | 'GREAT_PLAY'
  | 'WIN'
  | 'GAME_STARTED'
  | 'ROUND_COMPLETED'
  | 'GOOD_PERFORMANCE'
  | 'MISTAKE'
  | 'SLOW_RESPONSE'
  | 'MISS'
  | 'WRONG_ANSWER'
  | 'COLLISION'
  | 'COMBO'
  | 'GAME_OVER'
  | 'GAME_COMPLETED';

export interface GameEvent {
  id: string;
  type: GameEventType;
  timestamp: number; // ms since session start
  wallTime: number; // actual Date.now()
}

export interface GameMetrics {
  score: number;
  accuracy: number;
  mistakes: number;
  averageReactionTime: number;
  recentReactionTime: number;
  streak: number;
  difficulty: number;
  positiveEvents: number;
  negativeEvents: number;
}

export interface BlinkData {
  blinkRate: number; // blinks per minute, rolling 60s window
  baselineBlinkRate: number;
  blinkDeviation: number; // fraction e.g. -0.31 = -31%
  confidence: number; // 0–1
  signalQuality: SignalQuality;
  faceDetected: boolean;
  lastBlinkTime: number;
  totalBlinks: number;
  dataFreshness: number; // seconds since last reliable detection
}

export interface SessionSetup {
  gameType: GameType;
  gameName: string;
  sessionGoal: SessionGoal | null;
}

export interface SessionStats {
  startTime: number;
  endTime?: number;
  peakTiltScore: number;
  avgTiltScore: number;
  totalEvents: number;
  negativeEvents: number;
  frustrationEvents: number;
  interventions: number;
  resets: number;
  tiltHistory: { time: number; score: number }[];
  eventLog: GameEvent[];
  
  // Game metrics summary
  gameMetrics?: {
    score: number;
    accuracy: number;
    mistakes: number;
    reactionTime: number;
    bestReactionTime?: number;
  };
}

export interface StoredSession {
  id: string;
  date: number;
  setup: SessionSetup;
  stats: SessionStats;
  aiInsight: string;
}

export interface AIInterventionResponse {
  shouldIntervene: boolean;
  severity: 'MILD' | 'MODERATE' | 'HIGH';
  headline: string;
  explanation: string;
  suggestion: string;
  resetDuration: number; // minutes
}

export interface AISessionSummary {
  narrative: string;
  keyInsight: string;
  recommendation: string;
}
