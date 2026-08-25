import { useEffect, useRef, useCallback } from 'react';
import { useSessionStore } from '../store/sessionStore';
import { calculateTiltRisk, TiltInput } from '../engine/tiltEngine';
import { BlinkState } from '../services/blinkDetectionService';
import { SignalQuality } from '../utils/types';
import { countFrustrationEvents } from '../utils/calculations';

const ENGINE_TICK_MS = 3000; // run engine every 3 seconds

export function useTiltEngine(
  blinkState: BlinkState,
  signalQuality: SignalQuality,
  baselineBlinkRate: number,
  manualModeOnly: boolean
) {
  const {
    sessionStartMs,
    gameEvents,
    setTiltOutput,
    setBlinkData,
    recordTiltHistory,
    gameMetrics,
  } = useSessionStore();

  const lastTickMs = useRef<number>(0);
  const lastInterventionCheck = useRef<number>(0);
  const INTERVENTION_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes

  const runEngine = useCallback(() => {
    if (!sessionStartMs) return;

    const nowMs = Date.now();
    if (nowMs - lastTickMs.current < ENGINE_TICK_MS) return;
    lastTickMs.current = nowMs;

    const sessionDurationSeconds = (nowMs - sessionStartMs) / 1000;
    const blinkRate = blinkState.blinkRate;

    const frustrationEvents = countFrustrationEvents(gameEvents);
    const difficultEvents = gameEvents.filter(e =>
      ['ROUGH_MATCH', 'BAD_PLAY', 'LOST_FIGHT'].includes(e.type)
    ).length;

    const signalConfidence =
      signalQuality === 'STRONG' ? blinkState.confidence
        : signalQuality === 'WEAK' ? blinkState.confidence * 0.5
          : 0;

    const input: TiltInput = {
      faceDetected: blinkState.faceDetected && signalQuality !== 'LOST' && !manualModeOnly,
      signalConfidence,

      baselineBlinkRate,
      currentBlinkRate: blinkRate,

      accuracy: gameMetrics?.accuracy ?? 100,
      averageReactionTime: gameMetrics?.recentReactionTime ?? 500,
      baselineReactionTime: gameMetrics?.averageReactionTime ?? 500, // Approximate for now

      mistakes: gameMetrics?.mistakes ?? 0,
      recentMistakes: gameMetrics?.mistakes ?? 0, // Fallback, could be calculated based on timeline

      sessionDurationSeconds,

      frustrationEvents,
      difficultEvents,
    };

    // Use 100 as baseline accuracy for now, or the game's expected baseline
    const baselineAccuracy = 100;

    const output = calculateTiltRisk(input, baselineAccuracy);

    // Enforce intervention cooldown
    const timeSinceLastIntervention = nowMs - lastInterventionCheck.current;
    const cooldownPassed = timeSinceLastIntervention >= INTERVENTION_COOLDOWN_MS;

    const finalOutput = {
      ...output,
      shouldIntervene: output.shouldIntervene && cooldownPassed,
    };

    if (finalOutput.shouldIntervene) {
      lastInterventionCheck.current = nowMs;
    }

    setTiltOutput(finalOutput);

    // Update blink data in store
    setBlinkData({
      blinkRate,
      baselineBlinkRate,
      blinkDeviation: output.blinkDeviation,
      confidence: blinkState.confidence,
      signalQuality,
      faceDetected: blinkState.faceDetected,
      lastBlinkTime: blinkState.blinkTimestamps[blinkState.blinkTimestamps.length - 1] ?? 0,
      totalBlinks: blinkState.blinkCount,
      dataFreshness: 0,
    });

    recordTiltHistory();
  }, [
    sessionStartMs, blinkState, signalQuality, baselineBlinkRate,
    gameEvents, manualModeOnly,
    setTiltOutput, setBlinkData, recordTiltHistory,
    gameMetrics,
  ]);

  // Run engine on an interval
  useEffect(() => {
    const interval = setInterval(runEngine, 1000);
    return () => clearInterval(interval);
  }, [runEngine]);
}
