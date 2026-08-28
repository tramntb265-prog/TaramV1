import { McpClient } from './MCPClient.js';
import {
  AiHealingDecision,
  Candidate,
  FailedElement,
  HealingIntent
} from './types.js';

export interface HealElementSkillRequest {
  failedElement: FailedElement;
  intent: HealingIntent;
  enrichedCandidates: Candidate[];
}

/**
 * AI judgment layer ONLY.
 * Does NOT invent scores for non-selected candidates.
 * Returns a single recommendation or falls back to heuristic path.
 */
export interface HealElementSkillResult {
  aiDecision?: AiHealingDecision;
  source: 'ai' | 'heuristic';
}

const MCP_CONFIDENCE_THRESHOLD = 60; // align with engine AI_MEDIUM

const mcpClient = new McpClient();

export async function healElementSkill(
  input: HealElementSkillRequest
): Promise<HealElementSkillResult> {
  if (!input.enrichedCandidates?.length) {
    return { source: 'heuristic' };
  }

  console.log(
    '\n[MCP Pipeline] 🚀 Initiating AI Self-Healing for Element...'
  );

  try {
    const originalElement = {
      selector:
        (input.failedElement as any)?.originalLocator ?? '',
      intent: input.intent,
      attributes: {
        tag: input.failedElement.tag ?? 'unknown',
        text: input.failedElement.text ?? '',
        role: input.failedElement.role ?? 'unknown'
      }
    };

    const candidatesPayload = input.enrichedCandidates.map(candidate => ({
      id: candidate.id,
      attributes: {
        tag: candidate.tag ?? 'unknown',
        role: candidate.attributes?.role ?? 'unknown',
        'data-testid': candidate.attributes?.['data-testid'],
        'data-test': candidate.attributes?.['data-test'],
        'aria-label': candidate.attributes?.['aria-label']
      },
      text: candidate.text ?? '',
      context: {
        uiZone: candidate.context?.uiZone,
        heading: candidate.context?.heading,
        section: candidate.context?.section,
        rowText: candidate.context?.rowText,
        dialogTitle: candidate.context?.dialogTitle,
        menuContext: candidate.context?.menuContext,
        accessibleName: candidate.context?.accessibleName,
        nearbyLabels: candidate.context?.nearbyLabels,
        containerText: candidate.context?.containerText,
        hierarchyContext: candidate.context?.hierarchyContext
      },
      deterministicScore: candidate.score
    }));

    const aiResponse = await mcpClient.runHealElementSkill(
      originalElement,
      candidatesPayload
    );

    if (
      aiResponse &&
      aiResponse.confidence >= MCP_CONFIDENCE_THRESHOLD &&
      input.enrichedCandidates.some(c => c.id === aiResponse.candidateId)
    ) {
      console.log(
        `[MCP Success] AI recommends candidate #${aiResponse.candidateId} with ${aiResponse.confidence}% confidence.`
      );

      const decision: AiHealingDecision = {
        candidateId: aiResponse.candidateId,
        confidence: aiResponse.confidence,
        reason: Array.isArray(aiResponse.reason)
          ? aiResponse.reason
          : [String(aiResponse.reason ?? '')]
      };

      return {
        aiDecision: decision,
        source: 'ai'
      };
    }

    console.warn(
      `[MCP Warning] AI response confidence too low or inconclusive – falling back to heuristic.`
    );
  } catch (aiError) {
    console.error(
      `[MCP Error] AI Pipeline failed. Proceeding to heuristic fallback...`,
      aiError
    );
  }

  return { source: 'heuristic' };
}
