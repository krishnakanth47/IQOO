/**
 * blinkDetectionService.ts
 * Calculates Eye Aspect Ratio (EAR) from MediaPipe face landmarks.
 * Detects blink events and maintains a rolling blink rate.
 */

import { FaceLandmarkerResult } from '@mediapipe/tasks-vision';
import {
  LEFT_EYE_INDICES,
  RIGHT_EYE_INDICES,
  BLINK_WINDOW_SECONDS,
} from '../utils/constants';
import { BlinkDetector, calculateEAR, calculateBlinkRate as calculateBpm } from '../engine/tiltEngine';

export interface BlinkState {
  leftEAR: number;
  rightEAR: number;
  avgEAR: number;
  isBlinking: boolean;
  blinkCount: number;
  blinkTimestamps: number[];
  blinkRate: number; // BPM rolling 60s
  faceDetected: boolean;
  confidence: number; // 0–1, based on landmark presence + quality
  eyeOpenness: number; // 0–1 normalized
}

interface BlinkTracker {
  detector: BlinkDetector;
  blinkTimestamps: number[];
}

// Singleton tracker state
const tracker: BlinkTracker = {
  detector: new BlinkDetector(0.21, 2),
  blinkTimestamps: [],
};

export function processFrame(
  result: FaceLandmarkerResult,
  nowMs: number
): BlinkState {
  const currentBlinkCount = tracker.detector.getBlinkCount();
  
  // Calculate rolling rate from timestamps
  const fiveMinAgo = nowMs - 5 * 60 * 1000;
  tracker.blinkTimestamps = tracker.blinkTimestamps.filter(t => t >= fiveMinAgo);
  
  // Custom simple rolling 60s count
  const oneMinAgo = nowMs - 60 * 1000;
  const blinksLastMinute = tracker.blinkTimestamps.filter(t => t >= oneMinAgo).length;

  const defaultState: BlinkState = {
    leftEAR: 0,
    rightEAR: 0,
    avgEAR: 0,
    isBlinking: false,
    blinkCount: currentBlinkCount,
    blinkTimestamps: [...tracker.blinkTimestamps],
    blinkRate: blinksLastMinute,
    faceDetected: false,
    confidence: 0,
    eyeOpenness: 0,
  };

  if (!result || !result.faceLandmarks || result.faceLandmarks.length === 0) {
    return defaultState;
  }

  const landmarks = result.faceLandmarks[0];
  if (!landmarks || landmarks.length < 468) {
    return { ...defaultState, faceDetected: true, confidence: 0.3 };
  }

  // Wait, the constants only define top, bottom, left, right for the eye. The user's calculateEAR takes 6 points. 
  // Let me look at how MediaPipe face landmarks work. 
  // For simplicity, we can just pass the raw points to a fixed 6-point EAR.
  // Actually, MediaPipe eye contours are dense. The standard 6 points are:
  const getPoint = (idx: number) => landmarks[idx];
  
  // Left eye points (MediaPipe indices): 33(L), 160(TL), 158(TR), 133(R), 153(BR), 144(BL)
  const leftE = calculateEAR(
    getPoint(33), getPoint(160), getPoint(158),
    getPoint(133), getPoint(153), getPoint(144)
  );

  // Right eye points (MediaPipe indices): 362(L), 385(TL), 387(TR), 263(R), 373(BR), 380(BL)
  const rightE = calculateEAR(
    getPoint(362), getPoint(385), getPoint(387),
    getPoint(263), getPoint(373), getPoint(380)
  );

  const avgEAR = (leftE + rightE) / 2;

  // Process through blink detector
  const isCurrentlyBlinking = tracker.detector.processEAR(avgEAR);

  if (isCurrentlyBlinking) {
    tracker.blinkTimestamps.push(nowMs);
  }

  // Confidence: based on landmark symmetry and ear values being in reasonable range
  const earReasonable = leftE > 0.1 && leftE < 0.5 && rightE > 0.1 && rightE < 0.5;
  const symmetry = Math.abs(leftE - rightE) < 0.08;
  let confidence = earReasonable ? 0.7 : 0.4;
  if (symmetry) confidence = Math.min(confidence + 0.2, 1.0);
  
  // Normalize eye openness: EAR typically ranges 0.1 (closed) to 0.4 (open)
  const eyeOpenness = Math.min(1, Math.max(0, (avgEAR - 0.1) / 0.3));

  // Recalculate rolling rate
  const updatedBlinksLastMinute = tracker.blinkTimestamps.filter(t => t >= oneMinAgo).length;

  return {
    leftEAR: leftE,
    rightEAR: rightE,
    avgEAR,
    isBlinking: isCurrentlyBlinking,
    blinkCount: tracker.detector.getBlinkCount(),
    blinkTimestamps: [...tracker.blinkTimestamps],
    blinkRate: updatedBlinksLastMinute,
    faceDetected: true,
    confidence,
    eyeOpenness,
  };
}

export function resetBlinkTracker(): void {
  tracker.detector.reset();
  tracker.blinkTimestamps = [];
}

export function getBlinkTimestamps(): number[] {
  return [...tracker.blinkTimestamps];
}
