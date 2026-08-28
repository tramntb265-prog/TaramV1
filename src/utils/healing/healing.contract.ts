/**
 * Formal contract between healing layers.
 * Aligned with Phase-1 decision-gate architecture:
 *   deterministic evidence → AI recommendation → decision gate → retry | reject
 */

import type {
  AiHealingDecision,
  Candidate,
  DecisionOutcome,
  FailedElement,
  HealingActionType,
  HealingIntent,
  HealingResult,
  RetryPlan
} from './types.js';

/** Input contract for the main orchestrator */
export interface HealingContext {
  failedLocator: string;
  actionType: HealingActionType;
  intent: HealingIntent;
  pageSnapshot?: string;
  testName?: string;
  pageUrl?: string;
  expected?: string | RegExp;
  value?: string;
}

/** Output of DOM capture stage */
export interface DomCaptureResult {
  html: string;
  artifactPath: string;
}

/** Output of candidate extraction stage */
export interface ExtractionResult {
  candidates: Candidate[];
  count: number;
}

/** Output of enrichment stage */
export interface EnrichmentResult {
  candidates: Candidate[];
  enrichedCount: number;
}

/**
 * AI judgment result (NOT per-candidate semantic scores).
 * When source === 'ai', aiDecision is present.
 * When source === 'heuristic', engine uses deterministic fallback only.
 */
export interface SemanticDecisionResult {
  aiDecision?: AiHealingDecision;
  source: 'ai' | 'heuristic';
}

/** Output of the decision engine */
export interface EngineResult {
  retryPlan: RetryPlan;
  scoringBreakdown: Array<{
    candidateId: number;
    deterministic: number;
    aiSelected: boolean;
    aiConfidence?: number;
    decision: string;
    reasons: string[];
  }>;
}

/** Final execution report contract */
export interface HealingReportContract {
  timestamp: string;
  context: HealingContext;
  result: HealingResult;
  scoringBreakdown: EngineResult['scoringBreakdown'];
  decisionOutcome?: DecisionOutcome;
  decisionReason?: string;
  aiDecision?: AiHealingDecision;
}

/** Minimum shape the AI skill must return */
export interface AiHealingDecisionContract {
  candidateId: number;
  confidence: number; // 0-100
  reason: string[];
}

/** Safe locator builder contract */
export interface LocatorBuilder {
  build(
    page: import('@playwright/test').Page,
    locatorSource: string
  ): import('@playwright/test').Locator;
}
