/**
 * aiService.ts
 * Sends structured behavioral data to Gemini API for AI reasoning.
 * Does NOT send raw video or images — only derived metrics.
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import {
  AIInterventionResponse,
  AISessionSummary,
  GameType,
  SessionStats,
} from '../utils/types';
import { GEMINI_MODEL, GAME_TYPE_RESET_MSG } from '../utils/constants';

function getClient(apiKey: string): GoogleGenerativeAI {
  return new GoogleGenerativeAI(apiKey);
}

interface BehavioralContext {
  sessionDurationMinutes: number;
  baselineBlinkRate: number;
  currentBlinkRate: number;
  blinkDeviationPct: number;
  signalConfidence: number;
  negativeEvents: number;
  frustrationEvents: number;
  recentNegativeEvents: number; // last 10 min
  timeSinceLastResetMinutes: number | null;
  gameType: GameType;
  gameName: string;
  accuracy?: number;
  mistakes?: number;
  reactionTime?: number;
}

/**
 * Request AI assessment of tilt risk and intervention suggestion.
 * Returns a structured JSON response.
 */
export async function requestAIIntervention(
  context: BehavioralContext,
  apiKey: string
): Promise<AIInterventionResponse> {
  const fallback = buildFallbackIntervention(context);
  if (!apiKey) return fallback;

  try {
    const client = getClient(apiKey);
    const model = client.getGenerativeModel({ model: GEMINI_MODEL });

    const prompt = buildInterventionPrompt(context);

    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        maxOutputTokens: 300,
        temperature: 0.3,
      },
    });

    const text = result.response.text();
    const parsed = JSON.parse(text) as AIInterventionResponse;
    return validateInterventionResponse(parsed, context);
  } catch (err) {
    console.warn('AI intervention request failed, using fallback:', err);
    return fallback;
  }
}

/**
 * Generate a personalized session summary narrative.
 */
export async function requestSessionSummary(
  stats: SessionStats,
  setup: { gameType: GameType; gameName: string },
  apiKey: string
): Promise<AISessionSummary> {
  const fallback = buildFallbackSummary(stats);
  if (!apiKey) return fallback;

  try {
    const client = getClient(apiKey);
    const model = client.getGenerativeModel({ model: GEMINI_MODEL });

    const prompt = buildSummaryPrompt(stats, setup);

    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        maxOutputTokens: 400,
        temperature: 0.5,
      },
    });

    const text = result.response.text();
    return JSON.parse(text) as AISessionSummary;
  } catch (err) {
    console.warn('AI session summary failed, using fallback:', err);
    return fallback;
  }
}

// ────────── Prompt builders ──────────

function buildInterventionPrompt(ctx: BehavioralContext): string {
  return `You are TiltGuard, an AI gaming performance companion. Analyze this player's behavioral data and provide an intervention assessment.

BEHAVIORAL DATA:
- Game: ${ctx.gameName || ctx.gameType}
- Session duration: ${ctx.sessionDurationMinutes} minutes
- Baseline blink rate: ${ctx.baselineBlinkRate} BPM (personal baseline)
- Current blink rate: ${ctx.currentBlinkRate} BPM
- Blink deviation from baseline: ${ctx.blinkDeviationPct > 0 ? '+' : ''}${ctx.blinkDeviationPct}%
- Signal confidence: ${Math.round(ctx.signalConfidence * 100)}%
- Negative game events (total): ${ctx.negativeEvents}
- Frustration events: ${ctx.frustrationEvents}
- Negative events (last 10 min): ${ctx.recentNegativeEvents}
- Time since last reset: ${ctx.timeSinceLastResetMinutes !== null ? `${ctx.timeSinceLastResetMinutes} minutes` : 'No reset taken'}
${ctx.accuracy !== undefined ? `- Gameplay Accuracy: ${ctx.accuracy}%\n- Mistakes: ${ctx.mistakes}\n- Avg Reaction Time: ${ctx.reactionTime} ms` : ''}

RULES:
1. NEVER make medical claims or diagnoses.
2. Use gaming language ("match", "reset", "queue", "tilt").
3. Be encouraging, not shaming. Goal is performance, not quitting.
4. Keep explanation concise (2-3 sentences max).
5. Tailor suggestion to: ${ctx.gameType}

Respond with ONLY valid JSON matching this exact schema:
{
  "shouldIntervene": boolean,
  "severity": "MILD" | "MODERATE" | "HIGH",
  "headline": "Short punchy headline (max 8 words)",
  "explanation": "2-3 sentence explanation of what the signals suggest about gameplay state",
  "suggestion": "Specific, game-type-appropriate reset suggestion (1-2 sentences)",
  "resetDuration": 2
}`;
}

function buildSummaryPrompt(
  stats: SessionStats,
  setup: { gameType: GameType; gameName: string }
): string {
  const durationMin = Math.round((stats.endTime! - stats.startTime) / 60000);

  return `You are TiltGuard. Generate a brief, personalized session summary for a ${setup.gameName || setup.gameType} player.

SESSION DATA:
- Duration: ${durationMin} minutes
- Peak tilt risk: ${stats.peakTiltScore}%
- Average tilt risk: ${stats.avgTiltScore}%
- Total game events: ${stats.totalEvents}
- Negative events: ${stats.negativeEvents}
- Frustration events: ${stats.frustrationEvents}
- Interventions triggered: ${stats.interventions}
- Resets taken: ${stats.resets}

RULES:
1. Keep it short and gamer-focused.
2. No medical language.
3. Be honest but encouraging.
4. Use gaming terminology.

Respond with ONLY valid JSON:
{
  "narrative": "2-4 sentences summarizing how the session went and tilt patterns observed",
  "keyInsight": "One key observation about this specific session (1 sentence)",
  "recommendation": "One actionable recommendation for future sessions (1 sentence)"
}`;
}

// ────────── Fallbacks ──────────

function buildFallbackIntervention(ctx: BehavioralContext): AIInterventionResponse {
  const severity = ctx.blinkDeviationPct < -30 ? 'HIGH' : ctx.blinkDeviationPct < -20 ? 'MODERATE' : 'MILD';
  return {
    shouldIntervene: true,
    severity,
    headline: 'Your gameplay pattern has shifted',
    explanation: `Your current behavioral signals show a ${Math.abs(ctx.blinkDeviationPct)}% change from your personal baseline, alongside ${ctx.negativeEvents} difficult match events. This pattern suggests your focus may be affected.`,
    suggestion: GAME_TYPE_RESET_MSG[ctx.gameType],
    resetDuration: 2,
  };
}

function buildFallbackSummary(stats: SessionStats): AISessionSummary {
  const durationMin = Math.round(((stats.endTime ?? Date.now()) - stats.startTime) / 60000);
  const wasRough = stats.negativeEvents >= 3;
  const hadIntervention = stats.interventions > 0;

  return {
    narrative: wasRough
      ? `Your ${durationMin}-minute session saw ${stats.negativeEvents} difficult moments, with peak tilt risk reaching ${stats.peakTiltScore}%. ${hadIntervention ? 'A smart reset helped bring your signals back toward baseline.' : 'Consider taking short resets during rough patches next time.'}`
      : `Your ${durationMin}-minute session was relatively stable, with tilt risk averaging ${stats.avgTiltScore}%. Good mental game control.`,
    keyInsight: stats.peakTiltScore >= 70
      ? 'Tilt risk peaked significantly — watch for clustering of difficult events.'
      : 'Your tilt risk remained manageable throughout the session.',
    recommendation: 'Track your tilt patterns across sessions to identify your personal tilt windows.',
  };
}

function validateInterventionResponse(
  parsed: AIInterventionResponse,
  _ctx: BehavioralContext
): AIInterventionResponse {
  // Sanitize — ensure no medical language sneaked in
  const medicalTerms = ['neurological', 'clinical', 'anxiety', 'adhd', 'medically', 'diagnosis', 'disorder'];
  let explanation = parsed.explanation ?? '';
  let suggestion = parsed.suggestion ?? '';

  for (const term of medicalTerms) {
    if (explanation.toLowerCase().includes(term) || suggestion.toLowerCase().includes(term)) {
      return buildFallbackIntervention(_ctx);
    }
  }

  return {
    shouldIntervene: parsed.shouldIntervene ?? true,
    severity: parsed.severity ?? 'MODERATE',
    headline: parsed.headline ?? 'Your gameplay pattern has shifted',
    explanation: explanation || 'Your signals show a change from your personal baseline.',
    suggestion: suggestion || GAME_TYPE_RESET_MSG[_ctx.gameType],
    resetDuration: parsed.resetDuration ?? 2,
  };
}
