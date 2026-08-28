import {
  AiHealingDecision,
  Candidate,
  DecisionOutcome,
  FailedElement,
  RetryPlan
} from './types.js';
import { HealElementSkillResult } from './healElementSkill.js';

/** Minimum deterministic evidence to accept any healing */
const MIN_DETERMINISTIC_SCORE = 55;

/** AI confidence thresholds */
const AI_STRONG = 80;
const AI_MEDIUM = 60; // conf < 60 must not reach here (skill threshold = 60)

/** When AI fails, heuristic must clear this bar */
const HEURISTIC_THRESHOLD = 70;

const MAX_RETRY = 2;

export interface HealingEngineResult {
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

/**
 * Decision gate:
 *   deterministic evidence → AI judgment → ACCEPT | REJECT
 *
 * A. AI + conf ≥ 80 + det ≥ MIN          → ACCEPT
 * B. AI + conf ≥ 80 + det < MIN         → REJECT_LOW_EVIDENCE
 * C. AI winner ≠ det winner (gap ≥ 10)  → REJECT_AI_CONFLICT
 * D. Medium AI + aligns det winner      → ACCEPT
 * E. No AI → heuristic if det ≥ 70      → ACCEPT_HEURISTIC
 * F. Otherwise                          → REJECT_NO_CANDIDATE
 */
export function healingEngine(
  candidates: Candidate[],
  failedElement: FailedElement,
  skillResult: HealElementSkillResult
): HealingEngineResult {
  const scored = candidates.map(candidate => {
    const { score, reasons, components } = calculateDeterministicScore(
      failedElement,
      candidate
    );
    return {
      ...candidate,
      score,
      reasons,
      scoreBreakdown: { deterministic: score, components }
    } as Candidate;
  });

  scored.sort((a, b) => b.score - a.score);

  const detWinner = scored[0];
  const ai = skillResult.aiDecision;
  const aiSelected = ai
    ? scored.find(c => c.id === ai.candidateId)
    : undefined;

  const breakdown = scored.map(c => ({
    candidateId: c.id,
    deterministic: c.score,
    aiSelected: ai?.candidateId === c.id,
    aiConfidence: ai?.candidateId === c.id ? ai.confidence : undefined,
    decision: 'pending',
    reasons: c.reasons
  }));

  let outcome: DecisionOutcome = 'REJECT_NO_CANDIDATE';
  let decisionReason = 'No candidate met acceptance criteria';
  let topCandidates: Candidate[] = [];

  if (ai && aiSelected) {
    const conf = ai.confidence;
    const det = aiSelected.score;

    if (conf >= AI_STRONG && det < MIN_DETERMINISTIC_SCORE) {
      outcome = 'REJECT_LOW_EVIDENCE';
      decisionReason = `AI selected #${ai.candidateId} with ${conf}% confidence, but deterministic evidence (${det}) is below minimum (${MIN_DETERMINISTIC_SCORE})`;
      mark(breakdown, ai.candidateId, 'REJECT_LOW_EVIDENCE');
    } else if (
      conf >= AI_STRONG &&
      detWinner &&
      detWinner.id !== ai.candidateId &&
      detWinner.score - det >= 10
    ) {
      outcome = 'REJECT_AI_CONFLICT';
      decisionReason = `Conflict: deterministic winner is #${detWinner.id} (${detWinner.score}) but AI selected #${ai.candidateId} (${conf}%). Refusing automatic heal.`;
      mark(breakdown, ai.candidateId, 'REJECT_AI_CONFLICT');
      mark(breakdown, detWinner.id, 'deterministic_winner_not_ai');
    } else if (conf >= AI_STRONG && det >= MIN_DETERMINISTIC_SCORE) {
      outcome = 'ACCEPT';
      decisionReason = `AI + evidence agree on #${ai.candidateId} (conf ${conf}%, det ${det})`;
      topCandidates = [aiSelected];
      mark(breakdown, ai.candidateId, 'ACCEPT');
    } else if (
      conf >= AI_MEDIUM &&
      detWinner &&
      detWinner.id === ai.candidateId &&
      det >= HEURISTIC_THRESHOLD
    ) {
      outcome = 'ACCEPT';
      decisionReason = `Medium AI confidence (${conf}%) aligns with deterministic winner #${ai.candidateId} (det ${det})`;
      topCandidates = [aiSelected];
      mark(breakdown, ai.candidateId, 'ACCEPT');
    } else {
      outcome = 'REJECT_NO_CANDIDATE';
      decisionReason = `AI recommendation #${ai.candidateId} (conf ${conf}%, det ${det}) did not clear decision gates`;
      mark(breakdown, ai.candidateId, 'REJECT_GATES');
    }
  } else {
    const heuristicTop = scored.filter(c => c.score >= HEURISTIC_THRESHOLD);
    if (heuristicTop.length > 0) {
      outcome = 'ACCEPT_HEURISTIC';
      decisionReason = `No usable AI decision – accepting heuristic top (det ≥ ${HEURISTIC_THRESHOLD})`;
      topCandidates = heuristicTop.slice(0, MAX_RETRY);
      for (const c of topCandidates) mark(breakdown, c.id, 'ACCEPT_HEURISTIC');
    } else {
      outcome = 'REJECT_NO_CANDIDATE';
      decisionReason = `Heuristic: no candidate reached deterministic threshold ${HEURISTIC_THRESHOLD}`;
    }
  }

  return {
    retryPlan: {
      threshold: MIN_DETERMINISTIC_SCORE,
      topCandidates,
      filteredCandidates: scored.filter(c => c.score >= MIN_DETERMINISTIC_SCORE),
      decisionOutcome: outcome,
      decisionReason,
      ...(ai ? { aiDecision: ai } : {})
    },
    scoringBreakdown: breakdown
  };
}

function mark(
  breakdown: HealingEngineResult['scoringBreakdown'],
  id: number,
  decision: string
): void {
  const row = breakdown.find(b => b.candidateId === id);
  if (row) row.decision = decision;
}

/**
 * Deterministic evidence 0–100.
 * Context is MATCH-only (never reward mere existence).
 */
export function calculateDeterministicScore(
  failed: FailedElement,
  candidate: Candidate
): {
  score: number;
  reasons: string[];
  components: {
    text: number;
    role: number;
    stableAttr: number;
    context: number;
  };
} {
  const reasons: string[] = [];

  let stableAttr = 0;
  const failedTestId =
    failed.attributes?.['data-testid'] ?? failed.attributes?.['data-test'];
  const candTestId =
    candidate.attributes['data-testid'] ?? candidate.attributes['data-test'];

  if (failedTestId && candTestId) {
    if (failedTestId === candTestId) {
      stableAttr = 40;
      reasons.push('exact data-testid');
    } else {
      const sim = similarity(failedTestId, candTestId);
      stableAttr = Math.round(sim * 30);
      if (sim > 0.7) reasons.push('similar data-testid');
    }
  }

  if (failed.attributes?.id && candidate.attributes.id) {
    if (failed.attributes.id === candidate.attributes.id) {
      stableAttr = Math.max(stableAttr, 35);
      reasons.push('exact id');
    }
  }

  if (failed.attributes?.name && candidate.attributes.name) {
    if (failed.attributes.name === candidate.attributes.name) {
      stableAttr = Math.max(stableAttr, 25);
      reasons.push('exact name');
    }
  }

  const failedAria = failed.attributes?.['aria-label'];
  const candAria = candidate.attributes['aria-label'];
  if (failedAria && candAria) {
    if (failedAria === candAria) {
      stableAttr = Math.max(stableAttr, 30);
      reasons.push('exact aria-label');
    } else {
      const sim = similarity(failedAria, candAria);
      stableAttr = Math.max(stableAttr, Math.round(sim * 20));
      if (sim > 0.7) reasons.push('similar aria-label');
    }
  }

  let roleScore = 0;
  const failedRole = failed.role?.toLowerCase();
  const candRole = (candidate.attributes.role ?? '').toLowerCase();
  if (failedRole && candRole && failedRole === candRole) {
    roleScore = 25;
    reasons.push('same role');
  }

  let textScore = 0;
  const failedText = normalize(failed.text);
  const candText = normalize(candidate.text);
  const candAccessible = normalize(candidate.context?.accessibleName);

  if (failedText) {
    if (candText && failedText === candText) {
      textScore = 25;
      reasons.push('exact text');
    } else if (candAccessible && failedText === candAccessible) {
      textScore = 25;
      reasons.push('exact accessible name');
    } else if (candText) {
      const sim = similarity(failedText, candText);
      textScore = Math.round(sim * 25);
      if (sim > 0.7) reasons.push('similar text');
      else if (sim > 0.4) reasons.push('partial text');
    }
  }

  // Tag match is recorded in reasons only – not part of weighted score
  if (failed.tag && candidate.tag === failed.tag) {
    reasons.push('same tag');
  }

  // Context MATCH only
  let contextScore = 0;
  const fCtx = failed.context;
  const cCtx = candidate.context;

  if (fCtx?.uiZone && cCtx?.uiZone && fCtx.uiZone !== 'unknown') {
    if (fCtx.uiZone === cCtx.uiZone) {
      contextScore += 8;
      reasons.push(`same ui zone (${cCtx.uiZone})`);
    }
  }
  if (fCtx?.heading && cCtx?.heading) {
    if (normalize(fCtx.heading) === normalize(cCtx.heading)) {
      contextScore += 6;
      reasons.push('same heading');
    }
  }
  if (fCtx?.dialogTitle && cCtx?.dialogTitle) {
    if (normalize(fCtx.dialogTitle) === normalize(cCtx.dialogTitle)) {
      contextScore += 8;
      reasons.push('same dialog title');
    }
  }
  if (fCtx?.section && cCtx?.section) {
    if (normalize(fCtx.section) === normalize(cCtx.section)) {
      contextScore += 5;
      reasons.push('same section');
    }
  }
  contextScore = Math.min(20, contextScore);

  // Weights sum to 100: stable 35 + role 25 + text 25 + context 15
  const raw =
    (stableAttr / 40) * 35 +
    (roleScore / 25) * 25 +
    (textScore / 25) * 25 +
    (contextScore / 20) * 15;

  const score = clamp(Math.round(raw), 0, 100);
  if (!reasons.length) reasons.push('low deterministic evidence');

  return {
    score,
    reasons,
    components: {
      text: textScore,
      role: roleScore,
      stableAttr,
      context: contextScore
    }
  };
}

function normalize(value?: string): string {
  return (value ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function similarity(a: string, b: string): number {
  const source = a.toLowerCase();
  const target = b.toLowerCase();
  const longer = source.length > target.length ? source : target;
  const shorter = source.length > target.length ? target : source;
  if (!longer.length) return 1;
  return (longer.length - levenshtein(longer, shorter)) / longer.length;
}

function levenshtein(a: string, b: string): number {
  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0]![j] = j;
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i]![j] = matrix[i - 1]?.[j - 1] ?? 0;
      } else {
        matrix[i]![j] = Math.min(
          (matrix[i - 1]?.[j - 1] ?? 0) + 1,
          (matrix[i]?.[j - 1] ?? 0) + 1,
          (matrix[i - 1]?.[j] ?? 0) + 1
        );
      }
    }
  }
  return matrix[b.length]?.[a.length] ?? 0;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
