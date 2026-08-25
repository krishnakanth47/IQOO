// src/engine/tiltEngine.ts

export type TiltState =
  | "STABLE"
  | "WATCH"
  | "ELEVATED"
  | "HIGH";

export interface TiltInput {
  // Camera / vision
  faceDetected: boolean;
  signalConfidence: number; // 0 to 1

  // Blink
  baselineBlinkRate: number; // BPM
  currentBlinkRate: number; // BPM

  // Gameplay
  accuracy: number; // 0 to 100
  averageReactionTime: number; // milliseconds
  baselineReactionTime: number; // milliseconds

  mistakes: number;
  recentMistakes: number;

  // Session
  sessionDurationSeconds: number;

  // Context
  frustrationEvents: number;
  difficultEvents: number;
}

export interface TiltResult {
  tiltScore: number;
  state: TiltState;

  blinkDeviation: number;
  performanceDrop: number;
  reactionDeviation: number;

  confidence: number;

  shouldIntervene: boolean;

  reasons: string[];
}

/**
 * Calculate percentage deviation from personal baseline.
 *
 * Example:
 * baseline = 20
 * current = 14
 *
 * result = -0.30 (-30%)
 */
export function calculateDeviation(
  current: number,
  baseline: number
): number {
  if (baseline <= 0) return 0;

  return (current - baseline) / baseline;
}

/**
 * Calculate Eye Aspect Ratio.
 *
 * p1,p2,p3,p4,p5,p6 are eye landmarks.
 *
 * EAR =
 * (distance(p2,p6) + distance(p3,p5))
 * ----------------------------------
 *       2 * distance(p1,p4)
 */
export function calculateEAR(
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  p3: { x: number; y: number },
  p4: { x: number; y: number },
  p5: { x: number; y: number },
  p6: { x: number; y: number }
): number {
  const distance = (
    a: { x: number; y: number },
    b: { x: number; y: number }
  ) => {
    return Math.sqrt(
      Math.pow(a.x - b.x, 2) +
      Math.pow(a.y - b.y, 2)
    );
  };

  const vertical1 = distance(p2, p6);
  const vertical2 = distance(p3, p5);

  const horizontal = distance(p1, p4);

  if (horizontal === 0) return 0;

  return (
    (vertical1 + vertical2) /
    (2 * horizontal)
  );
}

/**
 * Blink detector.
 *
 * We don't count every frame with a low EAR as a blink.
 * The eye must remain closed for a minimum number of frames.
 */
export class BlinkDetector {
  private closedFrames = 0;
  private blinkCount = 0;

  constructor(
    private earThreshold = 0.21,
    private minimumClosedFrames = 2
  ) {}

  processEAR(ear: number): boolean {
    if (ear < this.earThreshold) {
      this.closedFrames++;

      return false;
    }

    if (
      this.closedFrames >=
      this.minimumClosedFrames
    ) {
      this.blinkCount++;

      this.closedFrames = 0;

      return true;
    }

    this.closedFrames = 0;

    return false;
  }

  getBlinkCount(): number {
    return this.blinkCount;
  }

  reset(): void {
    this.closedFrames = 0;
    this.blinkCount = 0;
  }
}

/**
 * Convert blink count into BPM.
 */
export function calculateBlinkRate(
  blinkCount: number,
  elapsedSeconds: number
): number {
  if (elapsedSeconds <= 0) return 0;

  return (
    blinkCount /
    elapsedSeconds
  ) * 60;
}

/**
 * Calculate gameplay performance deterioration.
 *
 * Accuracy drop contributes strongly.
 * Reaction-time increase also contributes.
 */
function calculatePerformanceDrop(
  accuracy: number,
  baselineAccuracy: number
): number {
  if (baselineAccuracy <= 0) {
    return 0;
  }

  const drop =
    (baselineAccuracy - accuracy) /
    baselineAccuracy;

  return Math.max(0, Math.min(1, drop));
}

function calculateReactionDeviation(
  reactionTime: number,
  baselineReactionTime: number
): number {
  if (baselineReactionTime <= 0) {
    return 0;
  }

  const deviation =
    (reactionTime - baselineReactionTime) /
    baselineReactionTime;

  return Math.max(
    0,
    Math.min(1, deviation)
  );
}

/**
 * MAIN TILT ALGORITHM
 */
export function calculateTiltRisk(
  input: TiltInput,
  baselineAccuracy: number
): TiltResult {

  const reasons: string[] = [];

  // ------------------------------------------------
  // 1. Validate camera signal
  // ------------------------------------------------

  const validCamera =
    input.faceDetected &&
    input.signalConfidence >= 0.70;

  // ------------------------------------------------
  // 2. Blink deviation
  // ------------------------------------------------

  const blinkDeviation =
    calculateDeviation(
      input.currentBlinkRate,
      input.baselineBlinkRate
    );

  /*
   * We are particularly interested in a meaningful
   * decrease from the personal baseline.
   *
   * Example:
   *
   * baseline = 20 BPM
   * current  = 13 BPM
   *
   * deviation = -35%
   */

  let blinkScore = 0;

  if (blinkDeviation < -0.15) {
    blinkScore = Math.min(
      1,
      Math.abs(blinkDeviation) / 0.50
    );

    reasons.push(
      "Blink pattern has changed from personal baseline."
    );
  }

  // ------------------------------------------------
  // 3. Gameplay performance
  // ------------------------------------------------

  const performanceDrop =
    calculatePerformanceDrop(
      input.accuracy,
      baselineAccuracy
    );

  if (performanceDrop > 0.15) {
    reasons.push(
      "Gameplay performance has declined."
    );
  }

  // ------------------------------------------------
  // 4. Reaction time
  // ------------------------------------------------

  const reactionDeviation =
    calculateReactionDeviation(
      input.averageReactionTime,
      input.baselineReactionTime
    );

  let reactionScore =
    reactionDeviation;

  if (reactionDeviation > 0.15) {
    reasons.push(
      "Reaction time has increased."
    );
  }

  // ------------------------------------------------
  // 5. Recent mistakes
  // ------------------------------------------------

  const mistakeScore = Math.min(
    1,
    input.recentMistakes / 5
  );

  if (input.recentMistakes >= 3) {
    reasons.push(
      "Multiple recent gameplay mistakes detected."
    );
  }

  // ------------------------------------------------
  // 6. Frustration context
  // ------------------------------------------------

  const frustrationScore = Math.min(
    1,
    input.frustrationEvents / 3
  );

  if (input.frustrationEvents >= 2) {
    reasons.push(
      "Recent frustration events detected."
    );
  }

  // ------------------------------------------------
  // 7. Difficult gameplay context
  // ------------------------------------------------

  const difficultyScore = Math.min(
    1,
    input.difficultEvents / 4
  );

  // ------------------------------------------------
  // 8. Session duration
  // ------------------------------------------------

  /*
   * Longer sessions provide more context,
   * but duration alone NEVER causes intervention.
   */

  let durationScore = 0;

  if (input.sessionDurationSeconds >= 30 * 60) {
    durationScore = 1;
  } else if (
    input.sessionDurationSeconds >= 20 * 60
  ) {
    durationScore = 0.6;
  } else if (
    input.sessionDurationSeconds >= 10 * 60
  ) {
    durationScore = 0.3;
  }

  // ------------------------------------------------
  // 9. Weighted risk score
  // ------------------------------------------------

  /*
   * IMPORTANT:
   *
   * Blink signal alone is NOT enough.
   *
   * Gameplay + behavioral signals are combined.
   */

  let rawScore =
      blinkScore * 0.30
    + performanceDrop * 0.25
    + reactionScore * 0.15
    + mistakeScore * 0.10
    + frustrationScore * 0.10
    + difficultyScore * 0.05
    + durationScore * 0.05;

  // ------------------------------------------------
  // 10. Signal confidence
  // ------------------------------------------------

  const confidence =
    input.signalConfidence;

  // Reduce confidence if face is not detected.

  if (!input.faceDetected) {
    rawScore *= 0.25;

    reasons.push(
      "Face signal unavailable."
    );
  }

  // ------------------------------------------------
  // 11. Clamp final score
  // ------------------------------------------------

  const tiltScore =
    Math.round(
      Math.max(
        0,
        Math.min(
          100,
          rawScore * 100
        )
      )
    );

  // ------------------------------------------------
  // 12. Determine state
  // ------------------------------------------------

  let state: TiltState;

  if (tiltScore <= 30) {
    state = "STABLE";
  } else if (tiltScore <= 55) {
    state = "WATCH";
  } else if (tiltScore <= 75) {
    state = "ELEVATED";
  } else {
    state = "HIGH";
  }

  // ------------------------------------------------
  // 13. STRICT INTERVENTION GATING
  // ------------------------------------------------

  /*
   * Intervention requires:
   *
   * 1. Valid camera
   * 2. High signal confidence
   * 3. Meaningful blink deviation
   * 4. Sufficient session duration
   * 5. High enough tilt risk
   * 6. Some gameplay/context evidence
   */

  const meaningfulBlinkChange =
    Math.abs(blinkDeviation) >= 0.15;

  const sufficientSession =
    input.sessionDurationSeconds >=
    5 * 60;

  const gameplayEvidence =
    performanceDrop >= 0.15 ||
    reactionDeviation >= 0.15 ||
    input.recentMistakes >= 3 ||
    input.frustrationEvents >= 2;

  const shouldIntervene =
    validCamera &&
    confidence >= 0.75 &&
    meaningfulBlinkChange &&
    sufficientSession &&
    gameplayEvidence &&
    tiltScore >= 65;

  return {
    tiltScore,
    state,

    blinkDeviation,
    performanceDrop,
    reactionDeviation,

    confidence,

    shouldIntervene,

    reasons
  };
}
