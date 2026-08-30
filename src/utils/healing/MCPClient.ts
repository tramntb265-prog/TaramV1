import { GoogleGenerativeAI } from '@google/generative-ai';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import type { AiHealingDecision } from './types.js';

dotenv.config();

export interface McpHealingResponse {
  candidateId: number;
  confidence: number;
  reason: string[];
}

export class McpClient {
  private genAI: GoogleGenerativeAI;
  private model: string;
  private skillFilePath: string;
  private maxRetries = 2;

  constructor() {
    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      throw new Error(
        '[MCP Error] GOOGLE_GENERATIVE_AI_API_KEY is missing in environment variables.'
      );
    }

    this.genAI = new GoogleGenerativeAI(apiKey);
    this.model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

    const filename = fileURLToPath(import.meta.url);
    const dirname = path.dirname(filename);
    this.skillFilePath = path.join(dirname, '..', 'healing', 'skills', 'SKILL.md');
  }

  private getSkillSystemPrompt(): string {
    try {
      if (fs.existsSync(this.skillFilePath)) {
        return fs.readFileSync(this.skillFilePath, 'utf-8');
      }
      throw new Error(
        `Critical: Skill specification file not found at: ${this.skillFilePath}`
      );
    } catch (error) {
      console.error(
        '[MCP Warning] Failed to read SKILL.md. Using native fallback prompt.',
        error
      );
      return `You are a Playwright self-healing expert. Analyze the failed element and the list of candidates.
Return ONLY valid JSON with properties:
- candidateId (number): id of the best matching candidate
- confidence (number 0-100)
- reason (array of strings explaining why)`;
    }
  }

  /**
   * Call the LLM with rich candidate context.
   * Retries on transient failures.
   */
  async runHealElementSkill(
    originalElement: {
      selector: string;
      intent?: string;
      attributes: Record<string, string>;
    },
    candidates: Array<{
      id: number;
      attributes: Record<string, string>;
      text: string;
      context?: Record<string, unknown>;
    }>
  ): Promise<McpHealingResponse | null> {
    const systemPrompt = this.getSkillSystemPrompt();

    // Rich payload – include all useful context fields
    const userPayload = {
      failedElement: {
        selector: originalElement.selector,
        intent: originalElement.intent ?? 'unknown',
        tag: originalElement.attributes?.tag ?? 'unknown',
        text: originalElement.attributes?.text ?? '',
        role: originalElement.attributes?.role ?? 'unknown'
      },
      candidates: candidates.map(c => ({
        id: c.id,
        tag: c.attributes?.tag ?? 'unknown',
        role: c.attributes?.role ?? 'unknown',
        text: (c.text ?? '').slice(0, 200),
        dataTestId:
          c.attributes?.['data-testid'] ??
          c.attributes?.['data-test'] ??
          null,
        ariaLabel: c.attributes?.['aria-label'] ?? null,
        context: {
          uiZone: c.context?.uiZone,
          heading: c.context?.heading,
          section: c.context?.section,
          dialogTitle: c.context?.dialogTitle,
          menuContext: c.context?.menuContext,
          rowText: c.context?.rowText
            ? String(c.context.rowText).slice(0, 120)
            : undefined,
          accessibleName: c.context?.accessibleName,
          nearbyLabels: c.context?.nearbyLabels,
          hierarchy: c.context?.hierarchyContext
            ? {
                parentPath: (c.context.hierarchyContext as any)?.parentPath,
                landmarks: (c.context.hierarchyContext as any)?.landmarks,
                nearestContainer: (c.context.hierarchyContext as any)
                  ?.nearestContainer
              }
            : undefined
        }
      }))
    };

    let lastError: unknown;

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        const model = this.genAI.getGenerativeModel({
          model: this.model,
          systemInstruction: systemPrompt
        });

        const response = await model.generateContent({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: JSON.stringify(userPayload)
                }
              ]
            }
          ],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json'
          }
        });

        const rawContent = response.response.text();
        if (!rawContent) {
          lastError = new Error('Empty LLM response');
          continue;
        }

        const parsedData: AiHealingDecision = JSON.parse(rawContent.trim());

        if (
          parsedData &&
          typeof parsedData.candidateId === 'number' &&
          candidates.some(c => c.id === parsedData.candidateId)
        ) {
          return {
            candidateId: parsedData.candidateId,
            confidence: Math.min(100, Math.max(0, Number(parsedData.confidence) || 0)),
            reason: Array.isArray(parsedData.reason)
              ? parsedData.reason
              : [String(parsedData.reason ?? '')]
          };
        }

        console.warn(
          `[MCP Warning] AI returned invalid candidateId: ${parsedData?.candidateId}`
        );
        return null;
      } catch (error) {
        lastError = error;
        console.warn(
          `[MCP] Attempt ${attempt + 1}/${this.maxRetries + 1} failed:`,
          error instanceof Error ? error.message : error
        );
        if (attempt < this.maxRetries) {
          await new Promise(r => setTimeout(r, 400 * (attempt + 1)));
        }
      }
    }

    console.error(
      '[MCP Core Exception] Gemini self-healing skill failed after retries:',
      lastError
    );
    return null;
  }
}
