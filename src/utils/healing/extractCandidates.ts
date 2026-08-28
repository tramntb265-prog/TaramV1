import { load } from 'cheerio';
import { Element } from 'domhandler';
import {
  Candidate,
  ExtractCandidatesRequest,
  StructuredLocator
} from './types.js';
import { structuredToPlaywrightString } from './locatorParser.js';

export function extractCandidates(
  request: ExtractCandidatesRequest
): Candidate[] {
  const $ = load(request.domSnapshot);
  const candidates: Candidate[] = [];

  const selectors = [
    'button',
    'input',
    'textarea',
    'select',
    'a',
    'label',
    '[data-testid]',
    '[data-test]',
    '[aria-label]',
    '[placeholder]',
    '[role="button"]',
    '[role="textbox"]',
    '[role="link"]',
    '[role="checkbox"]',
    '[role="radio"]',
    '[role="menu"]',
    '[role="menuitem"]',
    '[role="dialog"]',
    '[role="combobox"]',
    '[role="listbox"]',
    '[role="option"]',
    '[role="tab"]',
    '[role="tabpanel"]',
    '[role="gridcell"]',
    '[aria-haspopup]'
  ];

  let candidateId = 1;

  $(selectors.join(',')).each((_, node) => {
    const element = node as Element;
    const attrs = (element.attribs ?? {}) as Record<string, string>;
    const tag = element.tagName?.toLowerCase() ?? '';

    const rawText = $(element)
      .text()
      .trim()
      .replace(/\s+/g, ' ');

    const semanticText =
      rawText ||
      attrs['aria-label'] ||
      attrs.placeholder ||
      attrs.title ||
      attrs.name ||
      attrs.value ||
      '';

    const role = attrs.role || inferImplicitRole(tag, attrs);

    const reasons: string[] = ['dom extracted'];

    if (attrs['data-testid'] || attrs['data-test']) {
      reasons.push('stable test id');
    }
    if (attrs['aria-label']) {
      reasons.push('accessible label');
    }
    if (role === 'menuitem') reasons.push('menu action');
    if (role === 'tab') reasons.push('tab navigation');
    if (role === 'option') reasons.push('list option');

    const structured = buildStructuredLocator(tag, semanticText, attrs, role);
    const playwrightLocator = structuredToPlaywrightString(structured);

    candidates.push({
      schemaVersion: 'v2',
      id: candidateId++,
      tag,
      text: semanticText,
      score: 0,
      playwrightLocator,
      structuredLocator: structured,
      attributes: attrs,
      reasons,
      context: {
        uiZone: 'unknown',
        hierarchyContext: {
          parentPath: [],
          landmarks: []
        }
      },
      scoreBreakdown: {
        deterministic: 0
      }
    });
  });

  // Soft dedup only on exact same node identity (id or testid alone).
  // Context-aware dedup happens AFTER enrichment in healLocator.
  const unique = new Map<string, Candidate>();
  for (const candidate of candidates) {
    const strongId =
      candidate.attributes?.id ||
      candidate.attributes?.['data-testid'] ||
      candidate.attributes?.['data-test'];
    // If no stable id, keep all – do not merge by text alone
    const key = strongId
      ? `${candidate.tag}|${strongId}`
      : `${candidate.tag}|${candidate.text}|${candidate.id}`;

    if (!unique.has(key)) {
      unique.set(key, candidate);
    }
  }

  return Array.from(unique.values());
}

function buildStructuredLocator(
  tag: string,
  text: string,
  attrs: Record<string, string>,
  role?: string
): StructuredLocator {
  if (attrs['data-testid']) {
    return { strategy: 'testId', value: attrs['data-testid'] };
  }
  if (attrs['data-test']) {
    return { strategy: 'testId', value: attrs['data-test'] };
  }
  if (attrs['aria-label']) {
    return { strategy: 'label', value: attrs['aria-label'] };
  }
  if (attrs.placeholder) {
    return { strategy: 'placeholder', value: attrs.placeholder };
  }

  const effectiveRole = role || inferImplicitRole(tag, attrs);

  if (effectiveRole && text) {
    return {
      strategy: 'role',
      value: effectiveRole,
      options: { name: text }
    };
  }

  if (tag === 'button' && text) {
    return {
      strategy: 'role',
      value: 'button',
      options: { name: text }
    };
  }

  if (attrs.name) {
    return { strategy: 'name', value: attrs.name };
  }

  if (attrs.id) {
    return { strategy: 'id', value: attrs.id };
  }

  return { strategy: 'css', value: tag };
}

function inferImplicitRole(
  tag: string,
  attrs: Record<string, string>
): string | undefined {
  if (tag === 'button') return 'button';
  if (tag === 'a' && attrs.href) return 'link';
  if (tag === 'textarea') return 'textbox';
  if (tag === 'select') return 'combobox';
  if (tag === 'input') {
    const type = attrs.type?.toLowerCase();
    if (type === 'checkbox') return 'checkbox';
    if (type === 'radio') return 'radio';
    if (type === 'button' || type === 'submit' || type === 'reset') {
      return 'button';
    }
    return 'textbox';
  }
  return undefined;
}
