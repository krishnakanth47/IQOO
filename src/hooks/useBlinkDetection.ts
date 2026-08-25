import { useRef, useState, useCallback, useEffect } from 'react';
import { BlinkState, processFrame, resetBlinkTracker } from '../services/blinkDetectionService';
import {
  initFaceLandmarker,
  detectFaceLandmarks,
  isLandmarkerReady,
} from '../services/faceDetectionService';
import { SignalQuality } from '../utils/types';
import {
  SIGNAL_STRONG_CONFIDENCE,
  SIGNAL_WEAK_CONFIDENCE,
  FACE_LOST_TIMEOUT_SECONDS,
  CALIBRATION_DURATION_MS,
  MIN_CALIBRATION_BLINKS,
} from '../utils/constants';
import { computeBlinkRate } from '../utils/calculations';

export interface BlinkDetectionState {
  blinkState: BlinkState;
  signalQuality: SignalQuality;
  modelReady: boolean;
  modelLoading: boolean;
  isCalibrating: boolean;
  calibrationProgress: number; // 0–1
  baselineBlinkRate: number;
  baselineEstablished: boolean;
  dataFreshness: number; // seconds since last valid detection
}

const DEFAULT_BLINK_STATE: BlinkState = {
  leftEAR: 0,
  rightEAR: 0,
  avgEAR: 0,
  isBlinking: false,
  blinkCount: 0,
  blinkTimestamps: [],
  blinkRate: 0,
  faceDetected: false,
  confidence: 0,
  eyeOpenness: 0,
};

export function useBlinkDetection(
  videoRef: React.RefObject<HTMLVideoElement>,
  active: boolean,
  calibrating: boolean
) {
  const [modelReady, setModelReady] = useState(false);
  const [modelLoading, setModelLoading] = useState(false);
  const [blinkState, setBlinkState] = useState<BlinkState>(DEFAULT_BLINK_STATE);
  const [signalQuality, setSignalQuality] = useState<SignalQuality>('UNAVAILABLE');
  const [calibrationProgress, setCalibrationProgress] = useState(0);
  const [baselineBlinkRate, setBaselineBlinkRate] = useState(0);
  const [baselineEstablished, setBaselineEstablished] = useState(false);
  const [dataFreshness, setDataFreshness] = useState(999);

  const rafRef = useRef<number>(0);
  const lastDetectionMs = useRef<number>(0);
  const calibrationStartMs = useRef<number>(0);
  const calibrationBlinkTimestamps = useRef<number[]>([]);
  const lastValidFaceMs = useRef<number>(Date.now());

  // Load model
  useEffect(() => {
    let cancelled = false;
    setModelLoading(true);
    initFaceLandmarker().then((ok) => {
      if (!cancelled) {
        setModelReady(ok);
        setModelLoading(false);
      }
    });
    return () => { cancelled = true; };
  }, []);

  // Detection loop
  const detectionLoop = useCallback(() => {
    if (!videoRef.current || !isLandmarkerReady()) {
      rafRef.current = requestAnimationFrame(detectionLoop);
      return;
    }

    const nowMs = performance.now();

    // Throttle: run detection at ~15fps to save CPU
    if (nowMs - lastDetectionMs.current < 67) {
      rafRef.current = requestAnimationFrame(detectionLoop);
      return;
    }
    lastDetectionMs.current = nowMs;

    const result = detectFaceLandmarks(videoRef.current, nowMs);
    const state = result
      ? processFrame(result, Date.now())
      : { ...DEFAULT_BLINK_STATE, faceDetected: false };

    setBlinkState(state);

    // Data freshness
    if (state.faceDetected && state.confidence > 0.4) {
      lastValidFaceMs.current = Date.now();
    }
    const freshnessSeconds = (Date.now() - lastValidFaceMs.current) / 1000;
    setDataFreshness(freshnessSeconds);

    // Signal quality
    let quality: SignalQuality;
    if (!state.faceDetected || freshnessSeconds > FACE_LOST_TIMEOUT_SECONDS) {
      quality = 'LOST';
    } else if (state.confidence >= SIGNAL_STRONG_CONFIDENCE) {
      quality = 'STRONG';
    } else if (state.confidence >= SIGNAL_WEAK_CONFIDENCE) {
      quality = 'WEAK';
    } else {
      quality = 'LOST';
    }
    setSignalQuality(quality);

    // Calibration
    if (calibrating && calibrationStartMs.current > 0) {
      const elapsed = Date.now() - calibrationStartMs.current;
      const progress = Math.min(elapsed / CALIBRATION_DURATION_MS, 1);
      setCalibrationProgress(progress);

      // Accumulate blink timestamps for baseline
      if (state.faceDetected && state.confidence > 0.5) {
        calibrationBlinkTimestamps.current = state.blinkTimestamps.filter(
          t => t >= calibrationStartMs.current
        );
      }

      if (progress >= 1 && !baselineEstablished) {
        // Calculate baseline from calibration window
        const windowSeconds = CALIBRATION_DURATION_MS / 1000;
        const rate = computeBlinkRate(
          calibrationBlinkTimestamps.current,
          windowSeconds,
          Date.now()
        );
        // Fallback if we didn't detect enough blinks
        const finalRate = rate < 2 || calibrationBlinkTimestamps.current.length < MIN_CALIBRATION_BLINKS
          ? 15 // population average fallback
          : rate;
        setBaselineBlinkRate(finalRate);
        setBaselineEstablished(true);
      }
    }

    rafRef.current = requestAnimationFrame(detectionLoop);
  }, [videoRef, calibrating, baselineEstablished]);

  useEffect(() => {
    if (!active || !modelReady) return;

    resetBlinkTracker();
    lastValidFaceMs.current = Date.now();
    rafRef.current = requestAnimationFrame(detectionLoop);

    return () => {
      cancelAnimationFrame(rafRef.current);
    };
  }, [active, modelReady, detectionLoop]);

  // Start calibration timer
  useEffect(() => {
    if (calibrating && calibrationStartMs.current === 0) {
      calibrationStartMs.current = Date.now();
      calibrationBlinkTimestamps.current = [];
    }
    if (!calibrating) {
      calibrationStartMs.current = 0;
    }
  }, [calibrating]);

  return {
    blinkState,
    signalQuality,
    modelReady,
    modelLoading,
    isCalibrating: calibrating,
    calibrationProgress,
    baselineBlinkRate,
    baselineEstablished,
    dataFreshness,
  };
}
