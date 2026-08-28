import {
  Locator,
  Page
} from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { enrichCandidates } from './candidateEnricher.js';
import { captureDOM } from './captureDOM.js';
import { extractCandidates } from './extractCandidates.js';
import { healElementSkill } from './healElementSkill.js';
import { healingEngine } from './healingEngine.js';
import {
  getCachedHealing,
  putCachedHealing
} from './healingCache.js';
import {
  retryAction,
  RetryActionInput,
  buildLocator,
  buildLocatorFromStructured
} from './retryAction.js';
import {
  buildFailedElementFromLocator
} from './locatorParser.js';
import {
  FailedElement,
  HealingExecutionReport,
  HealingActionType,
  HealingIntent,
  HealingResult,
  StructuredLocator
} from './types.js';
import { structuredToPlaywrightString } from './locatorParser.js';

export interface HealLocatorOptions {
  failedElement: FailedElement;
  intent: HealingIntent;
  action: HealingActionType;
  value?: string;
  expected?: RetryActionInput['expected'];
  key?: string;
  originalLocator?: string;
  test?: string;
  pageUrl?: string;
}

interface ActionOptions {
  value?: string;
  expected?: string | RegExp;
  key?: string;
  test?: string;
  pageUrl?: string;
  /** Optional explicit metadata – preferred over parsing locator.toString() */
  failedMeta?: Partial<
    Pick<FailedElement, 'tag' | 'text' | 'role' | 'attributes' | 'structuredLocator'>
  >;
}

/**
 * Public API – page is REQUIRED (no private _frame access).
 */
export async function runActionWithHealing(
  page: Page,
  locator: Locator,
  actionType: Extract<
    HealingActionType,
    'click' | 'fill' | 'hover' | 'select'
  >,
  operation: () => Promise<void>,
  options: ActionOptions = {}
): Promise<void> {
  const intent = mapActionToIntent(actionType);
  const locatorText = locator.toString();

  const result = await healLocator(page, operation, {
    intent,
    action: actionType,
    value: options.value,
    key: options.key,
    failedElement: buildFailedElementFromLocator(
      locatorText,
      actionType,
      options.failedMeta
    ),
    originalLocator: locatorText,
    test: options.test,
    pageUrl: options.pageUrl ?? page.url()
  });

  if (!result.healed && result.error) {
    throw new Error(result.error);
  }
}

export async function healLocator(
  page: Page,
  originalAction: () => Promise<void>,
  options: HealLocatorOptions
): Promise<HealingResult> {
  const originalLocator =
    options.originalLocator ??
    options.failedElement.originalLocator;

  // ---------- 0. Try original action ----------
  try {
    await originalAction();
    return {
      healed: false,
      retrySucceeded: false,
      originalLocator,
      attemptedCandidates: []
    };
  } catch (originalError) {
    if (!isHealingTriggerError(originalError)) {
      throw originalError;
    }

    // ---------- 1. Cache lookup ----------
    if (originalLocator) {
      const cached = getCachedHealing(
        originalLocator,
        options.test,
        options.pageUrl
      );
      if (cached) {
        console.log(
          `[HEALING] 💾 Cache hit – trying previously healed locator`
        );
        try {
          const cacheCandidate = {
            schemaVersion: 'v2' as const,
            id: -1,
            tag: '',
            text: '',
            score: cached.confidence,
            playwrightLocator: cached.healedLocator,
            structuredLocator:
              cached.structuredLocator ??
              ({ strategy: 'css', value: cached.healedLocator } as StructuredLocator),
            attributes: {},
            reasons: ['from cache'],
            context: {
              uiZone: 'unknown' as const,
              hierarchyContext: { parentPath: [], landmarks: [] }
            }
          };

          const cacheRetry = await retryAction({
            page,
            actionType: options.action,
            value: options.value,
            expected: options.expected,
            key: options.key,
            selectedCandidate: cacheCandidate
          });

          if (cacheRetry.success) {
            console.log(`[HEALING] ✅ Cache locator succeeded`);
            return {
              healed: true,
              retrySucceeded: true,
              originalLocator,
              locatorUsed: cached.healedLocator,
              confidence: cached.confidence,
              reasoning: ['Served from healing cache'],
              attemptedCandidates: [],
              fromCache: true
            };
          }
        } catch {
          // cache stale – continue to full pipeline
        }
      }
    }

    // ---------- 2. Full healing pipeline ----------
    try {
      console.log(
        options.action.startsWith('assert')
          ? '[HEALING] Assertion failed'
          : '[HEALING] Action failed'
      );
      console.log('[HEALING] Capturing DOM');

      const domSnapshot = await captureDOM(page);

      const debugPath = path.join(
        process.cwd(),
        'artifacts',
        'healing',
        'debug-snapshot.html'
      );
      fs.mkdirSync(path.dirname(debugPath), { recursive: true });
      fs.writeFileSync(debugPath, domSnapshot, 'utf8');
      console.log(`[DEBUG] DOM đã được ghi vào: ${debugPath}`);

      const failedElement: FailedElement = {
        ...options.failedElement,
        intent: options.intent,
        action: options.action,
        ...(originalLocator ? { originalLocator } : {})
      };

      const extractedCandidates = extractCandidates({
        failedElement,
        domSnapshot
      });

      console.log('[HEALING] Candidates extracted', {
        count: extractedCandidates.length
      });
      writeCandidatesArtifact(extractedCandidates);

      const enrichedCandidates = enrichCandidates(
        extractedCandidates,
        domSnapshot
      );

      console.log('[HEALING] Candidates enriched', {
        count: enrichedCandidates.length
      });

      const semanticResult = await healElementSkill({
        failedElement,
        intent: options.intent,
        enrichedCandidates
      });

      const engineResult = healingEngine(
        enrichedCandidates,
        failedElement,
        semanticResult
      );

      if (!engineResult.retryPlan.topCandidates.length) {
        const manualAttentionMessage = buildManualAttentionMessage(
          originalLocator,
          options,
          engineResult.retryPlan.decisionReason || 'NO_CANDIDATE_ABOVE_THRESHOLD'
        );

        const noCandidateResult: HealingResult = {
          healed: false,
          retrySucceeded: false,
          originalLocator,
          attemptedCandidates: [],
          error: manualAttentionMessage,
          decisionOutcome: engineResult.retryPlan.decisionOutcome,
          aiDecision: engineResult.retryPlan.aiDecision
        };

        console.log(`[HEALING] ❌ Decision: ${engineResult.retryPlan.decisionOutcome}`);
        console.log(`[HEALING] ${engineResult.retryPlan.decisionReason}`);

        await writeReport(
          options,
          originalLocator,
          noCandidateResult,
          engineResult.scoringBreakdown,
          0,
          engineResult.retryPlan
        );
        return noCandidateResult;
      }

      console.log(`[HEALING] Decision: ${engineResult.retryPlan.decisionOutcome}`);
      console.log(`[HEALING] ${engineResult.retryPlan.decisionReason}`);

      console.log(
        options.action.startsWith('assert')
          ? '[HEALING] Retrying assertion'
          : '[HEALING] Retrying action'
      );

      let retryResult: Awaited<ReturnType<typeof retryAction>> | undefined;
      let selectedCandidate: RetryActionInput['selectedCandidate'] | undefined;
      let attempts = 0;

      for (const candidate of engineResult.retryPlan.topCandidates) {
        attempts += 1;
        const currentResult = await retryAction({
          page,
          actionType: options.action,
          value: options.value,
          expected: options.expected,
          key: options.key,
          selectedCandidate: candidate
        });

        if (currentResult.success) {
          retryResult = currentResult;
          selectedCandidate = candidate;
          break;
        }
        retryResult = currentResult;
      }

      if (!retryResult || !selectedCandidate || !retryResult.success) {
        const failedResult: HealingResult = {
          healed: false,
          retrySucceeded: false,
          originalLocator,
          attemptedCandidates: [...engineResult.retryPlan.topCandidates],
          error: retryResult?.error ?? toErrorMessage(originalError)
        };

        await writeReport(
          options,
          originalLocator,
          failedResult,
          engineResult.scoringBreakdown,
          attempts
        );
        return failedResult;
      }

      // ---------- 3. Persist successful healing ----------
      if (originalLocator && selectedCandidate) {
        putCachedHealing({
          originalLocator,
          healedLocator:
            selectedCandidate.playwrightLocator ||
            structuredToPlaywrightString(selectedCandidate.structuredLocator),
          structuredLocator: selectedCandidate.structuredLocator,
          confidence: selectedCandidate.score,
          testName: options.test,
          pageUrl: options.pageUrl,
          timestamp: new Date().toISOString(),
          hitCount: 1
        });
      }

      const result: HealingResult = {
        healed: true,
        retrySucceeded: true,
        originalLocator,
        selectedCandidate,
        attemptedCandidates: [...engineResult.retryPlan.topCandidates],
        confidence: selectedCandidate.score,
        reasoning: [
          ...selectedCandidate.reasons,
          ...(engineResult.retryPlan.aiDecision?.reason ?? [])
        ],
        locatorUsed: retryResult.locatorUsed,
        scoreBreakdown: selectedCandidate.scoreBreakdown,
        decisionOutcome: engineResult.retryPlan.decisionOutcome,
        aiDecision: engineResult.retryPlan.aiDecision
      };

      console.log(
        options.action.startsWith('assert')
          ? '[HEALING] Assertion passed'
          : '[HEALING] Action passed'
      );

      await writeReport(
        options,
        originalLocator,
        result,
        engineResult.scoringBreakdown,
        attempts
      );

      return result;
    } catch (healingError) {
      return {
        healed: false,
        retrySucceeded: false,
        originalLocator,
        attemptedCandidates: [],
        error: toErrorMessage(healingError)
      };
    }
  }
}

async function writeReport(
  options: HealLocatorOptions,
  originalLocator: string | undefined,
  result: HealingResult,
  scoringBreakdown: HealingExecutionReport['scoringBreakdown'],
  attempts = 0,
  retryPlan?: { decisionOutcome?: string; decisionReason?: string; aiDecision?: HealingResult['aiDecision'] }
): Promise<void> {
  const report: HealingExecutionReport = {
    timestamp: new Date().toISOString(),
    failedLocator: originalLocator ?? '',
    intent: options.intent,
    domSnapshotRef: path.join('artifacts', 'healing', 'raw.html'),
    candidateList: result.attemptedCandidates,
    scoringBreakdown,
    ...(result.selectedCandidate
      ? { selectedCandidate: result.selectedCandidate }
      : {}),
    ...(result.aiDecision || retryPlan?.aiDecision
      ? { aiDecision: result.aiDecision ?? retryPlan?.aiDecision }
      : {}),
    decisionOutcome: result.decisionOutcome ?? (retryPlan?.decisionOutcome as any),
    decisionReason: retryPlan?.decisionReason,
    retryResult: {
      success: result.healed,
      attempts,
      ...(result.locatorUsed ? { locatorUsed: result.locatorUsed } : {}),
      ...(result.error ? { error: result.error } : {}),
      ...(result.fromCache ? { fromCache: true } : {})
    }
  };

  const outputDir = path.join(process.cwd(), 'artifacts', 'healing');
  fs.mkdirSync(outputDir, { recursive: true });

  fs.writeFileSync(
    path.join(outputDir, 'report.json'),
    JSON.stringify(report, null, 2),
    'utf8'
  );
}

function isHealingTriggerError(error: unknown): boolean {
  const message = toErrorMessage(error).toLowerCase();
  return [
    'locator',
    'element is not attached',
    'strict mode violation',
    'timeout',
    'element not found',
    'waiting for locator',
    'to be visible',
    'to be hidden',
    'to have text',
    'to exist'
  ].some(token => message.includes(token));
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}

function writeCandidatesArtifact(
  candidates: RetryActionInput['selectedCandidate'][]
): void {
  const outputDir = path.join(process.cwd(), 'artifacts', 'healing');
  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(
    path.join(outputDir, 'candidates.json'),
    JSON.stringify(candidates, null, 2),
    'utf8'
  );
}

function mapActionToIntent(
  actionType: Extract<
    HealingActionType,
    'click' | 'fill' | 'hover' | 'select'
  >
): HealingIntent {
  switch (actionType) {
    case 'click':
      return 'click';
    case 'fill':
      return 'fill';
    case 'hover':
      return 'hover';
    case 'select':
      return 'select';
  }
}

function buildManualAttentionMessage(
  originalLocator: string | undefined,
  options: HealLocatorOptions,
  reason: string
): string {
  const parts = [
    `[HEALING_MANUAL_ATTENTION] ${reason}`,
    `Action: ${options.action}`,
    `Locator: ${originalLocator ?? 'unknown'}`,
    `Test: ${options.test ?? 'unknown'}`,
    `Page: ${options.pageUrl ?? 'unknown'}`,
    'Suggested manual update:',
    '1) Verify application state is healthy (not maintenance/error page).',
    '2) Re-inspect target element and update locator in page object.',
    '3) Re-run test and confirm healing artifacts under artifacts/healing/.'
  ];

  return parts.join('\n');
}
