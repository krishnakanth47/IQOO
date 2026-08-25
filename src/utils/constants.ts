import { GameType, GameEventType } from './types';
import { TiltState } from '../engine/tiltEngine';

// Tilt thresholds
export const TILT_THRESHOLDS = {
  STABLE: { min: 0, max: 30 },
  WATCH: { min: 31, max: 55 },
  ELEVATED: { min: 56, max: 75 },
  HIGH: { min: 76, max: 100 },
} as const;

export const TILT_COLORS: Record<TiltState, string> = {
  STABLE: '#00ff88',
  WATCH: '#ffd600',
  ELEVATED: '#ff6b35',
  HIGH: '#ff1744',
};

export const TILT_STATE_LABEL: Record<TiltState, string> = {
  STABLE: 'STABLE',
  WATCH: 'WATCH',
  ELEVATED: 'ELEVATED',
  HIGH: 'HIGH RISK',
};

// Baseline calibration
export const CALIBRATION_DURATION_MS = 25000; // 25 seconds
export const MIN_CALIBRATION_BLINKS = 5;

// Blink detection
export const EAR_THRESHOLD = 0.21; // Eye Aspect Ratio threshold for blink
export const BLINK_WINDOW_SECONDS = 60;
export const MIN_BLINK_DURATION_MS = 50;
export const MAX_BLINK_DURATION_MS = 400;

// Signal quality thresholds
export const SIGNAL_STRONG_CONFIDENCE = 0.80;
export const SIGNAL_WEAK_CONFIDENCE = 0.50;
export const FACE_LOST_TIMEOUT_SECONDS = 3;

// Tilt engine gating
export const INTERVENTION_MIN_CONFIDENCE = 0.60;
export const INTERVENTION_MIN_TILT_SCORE = 56;
export const INTERVENTION_MIN_SIGNAL_CONFIDENCE = 0.75;
export const INTERVENTION_MIN_BLINK_DEVIATION = -0.20; // -20%
export const INTERVENTION_MIN_SESSION_SECONDS = 120; // 2 min minimum before any intervention

// Reset
export const DEFAULT_RESET_DURATION_MINUTES = 2;

// Session
export const TILT_HISTORY_INTERVAL_MS = 10000; // record tilt score every 10s

// Game event weights for tilt scoring
export const EVENT_WEIGHTS: Partial<Record<GameEventType, number>> = {
  ROUGH_MATCH: 8,
  BAD_PLAY: 6,
  LOST_FIGHT: 5,
  FRUSTRATED: 12,
  GREAT_PLAY: -5,
  WIN: -8,
};

export const NEGATIVE_EVENTS: GameEventType[] = ['ROUGH_MATCH', 'BAD_PLAY', 'LOST_FIGHT', 'FRUSTRATED'];
export const FRUSTRATION_EVENTS: GameEventType[] = ['FRUSTRATED'];
export const POSITIVE_EVENTS: GameEventType[] = ['GREAT_PLAY', 'WIN'];

// Game type display
export const GAME_TYPE_LABELS: Record<GameType, string> = {
  FPS: 'FPS',
  BATTLE_ROYALE: 'Battle Royale',
  MOBA: 'MOBA',
  RACING: 'Racing',
  STRATEGY: 'Strategy',
  OTHER: 'Other',
};

export const GAME_TYPE_ICONS: Record<GameType, string> = {
  FPS: '🎯',
  BATTLE_ROYALE: '🪂',
  MOBA: '⚔️',
  RACING: '🏎️',
  STRATEGY: '🧠',
  OTHER: '🎮',
};

// Game type specific reset messages
export const GAME_TYPE_RESET_MSG: Record<GameType, string> = {
  FPS: 'Reset your aim before the next fight.',
  BATTLE_ROYALE: 'Take two minutes before your next drop.',
  MOBA: 'Reset before queueing your next match.',
  RACING: 'Clear the last race before starting another.',
  STRATEGY: 'Clear your head before the next round.',
  OTHER: 'Reset before your next match.',
};

// MediaPipe
export const MEDIAPIPE_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';

// Left eye landmark indices (MediaPipe Face Mesh 468 landmarks)
export const LEFT_EYE_INDICES = {
  top: [159, 160, 161],
  bottom: [145, 144, 163],
  left: 33,
  right: 133,
};

export const RIGHT_EYE_INDICES = {
  top: [386, 385, 384],
  bottom: [374, 373, 380],
  left: 362,
  right: 263,
};

// Gemini
export const GEMINI_MODEL = 'gemini-2.5-flash';
