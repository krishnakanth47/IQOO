import { GameEvent, GameEventType } from './types';
import { NEGATIVE_EVENTS, FRUSTRATION_EVENTS, EVENT_WEIGHTS } from './constants';

/** Format milliseconds into mm:ss string */
export function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/** Format seconds into mm:ss string */
export function formatSeconds(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Clamp a value between min and max */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Linear interpolate */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

/** Calculate Eye Aspect Ratio from 2D landmark points
 *  EAR = (||p2-p6|| + ||p3-p5||) / (2 * ||p1-p4||)
 *  where p1..p6 are the 6 eye landmarks in order
 */
export function calculateEAR(
  landmarks: { x: number; y: number }[],
  topIndices: number[],
  bottomIndices: number[],
  leftIndex: number,
  rightIndex: number
): number {
  if (!landmarks || landmarks.length === 0) return 0.3;
  
  try {
    const p1 = landmarks[leftIndex];
    const p4 = landmarks[rightIndex];
    
    // Vertical distances
    let verticalSum = 0;
    const pairs = Math.min(topIndices.length, bottomIndices.length);
    for (let i = 0; i < pairs; i++) {
      const top = landmarks[topIndices[i]];
      const bot = landmarks[bottomIndices[i]];
      verticalSum += euclideanDistance(top, bot);
    }
    
    // Horizontal distance
    const horizontal = euclideanDistance(p1, p4);
    if (horizontal === 0) return 0.3;
    
    return verticalSum / (pairs * 2 * horizontal);
  } catch {
    return 0.3;
  }
}

function euclideanDistance(
  a: { x: number; y: number },
  b: { x: number; y: number }
): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

/** Compute rolling blink rate from blink timestamps within a window */
export function computeBlinkRate(
  blinkTimestamps: number[],
  windowSeconds: number,
  nowMs: number
): number {
  const windowMs = windowSeconds * 1000;
  const recent = blinkTimestamps.filter(t => nowMs - t <= windowMs);
  // Rate = count / window in minutes
  return (recent.length / windowSeconds) * 60;
}

/** Count events of given types in last N seconds */
export function countRecentEvents(
  events: GameEvent[],
  types: GameEventType[],
  windowSeconds: number,
  sessionStartMs: number
): number {
  const nowSessionMs = Date.now() - sessionStartMs;
  const windowMs = windowSeconds * 1000;
  return events.filter(
    e => types.includes(e.type) && nowSessionMs - e.timestamp <= windowMs
  ).length;
}

/** Calculate negative event frequency (per minute) over last 10 minutes */
export function calcNegativeEventFrequency(
  events: GameEvent[],
  sessionStartMs: number
): number {
  const nowSessionMs = Date.now() - sessionStartMs;
  const windowMs = 10 * 60 * 1000; // 10 minutes
  const recent = events.filter(
    e => NEGATIVE_EVENTS.includes(e.type) && nowSessionMs - e.timestamp <= windowMs
  );
  const windowMinutes = Math.min(nowSessionMs / 60000, 10);
  if (windowMinutes < 0.5) return 0;
  return recent.length / windowMinutes;
}

/** Calculate event-based contribution to tilt score */
export function calcEventTiltContribution(events: GameEvent[], sessionStartMs: number): number {
  const nowSessionMs = Date.now() - sessionStartMs;
  const recentWindowMs = 10 * 60 * 1000; // last 10 min
  
  let score = 0;
  for (const event of events) {
    const age = nowSessionMs - event.timestamp;
    const recencyFactor = Math.max(0, 1 - age / recentWindowMs);
    score += (EVENT_WEIGHTS[event.type] ?? 0) * recencyFactor;
  }
  
  return clamp(score, -30, 50);
}

/** Count frustration events */
export function countFrustrationEvents(events: GameEvent[]): number {
  return events.filter(e => FRUSTRATION_EVENTS.includes(e.type)).length;
}

/** Generate unique ID */
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/** Average of an array of numbers */
export function average(arr: number[]): number {
  if (arr.length === 0) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

/** Format blink deviation as a string */
export function formatDeviation(deviation: number): string {
  const pct = Math.round(deviation * 100);
  return pct >= 0 ? `+${pct}%` : `${pct}%`;
}

/** Get tilt state from score */
export function getTiltState(score: number): import('../engine/tiltEngine').TiltState {
  if (score <= 30) return 'STABLE';
  if (score <= 55) return 'WATCH';
  if (score <= 75) return 'ELEVATED';
  return 'HIGH';
}
