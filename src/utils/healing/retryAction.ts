import {
  expect,
  Locator,
  Page
} from '@playwright/test';
import {
  Candidate,
  HealingActionType,
  StructuredLocator
} from './types.js';
import {
  structuredToPlaywrightString,
  parseLocatorString
} from './locatorParser.js';

export interface RetryActionInput {
  page: Page;
  actionType: HealingActionType;
  value?: string;
  expected?: string | RegExp;
  key?: string;
  selectedCandidate: Candidate;
}

export interface RetryActionResult {
  success: boolean;
  locatorUsed?: string;
  error?: string;
}

/**
 * Build a Playwright Locator from a StructuredLocator.
 * No regex / Function / eval – pure switch on strategy.
 */
export function buildLocatorFromStructured(
  page: Page,
  s: StructuredLocator
): Locator {
  switch (s.strategy) {
    case 'testId':
      return page.getByTestId(s.value);

    case 'label':
      return page.getByLabel(s.value);

    case 'placeholder':
      return page.getByPlaceholder(s.value);

    case 'text':
      return page.getByText(s.value);

    case 'role': {
      const role = s.value as Parameters<Page['getByRole']>[0];
      if (s.options?.name !== undefined) {
        return page.getByRole(role, {
          name: s.options.name,
          ...(s.options.exact !== undefined
            ? { exact: s.options.exact }
            : {})
        });
      }
      return page.getByRole(role);
    }

    case 'name':
      return page.locator(`[name="${cssEscape(s.value)}"]`);

    case 'id':
      return page.locator(`#${cssEscape(s.value)}`);

    case 'css':
    default:
      return page.locator(s.value);
  }
}

/**
 * Preferred entry: use structuredLocator when present,
 * otherwise fall back to a minimal safe parse of the string
 * (kept only for cache entries that pre-date structured form).
 */
export function buildLocator(
  page: Page,
  candidate: Candidate | { playwrightLocator: string; structuredLocator?: StructuredLocator }
): Locator {
  if (candidate.structuredLocator) {
    return buildLocatorFromStructured(page, candidate.structuredLocator);
  }

  // Legacy cache / fallback – re-parse the string once
  const parsed = parseLocatorString(candidate.playwrightLocator);
  if (parsed.structured) {
    return buildLocatorFromStructured(page, parsed.structured);
  }

  throw new Error(
    `[SafeLocator] Cannot build locator – no structuredLocator and unparseable string: ${candidate.playwrightLocator}`
  );
}

export async function retryAction(
  input: RetryActionInput
): Promise<RetryActionResult> {
  try {
    const locator = buildLocator(input.page, input.selectedCandidate);

    switch (input.actionType) {
      case 'click':
        await locator.click();
        break;

      case 'fill':
        await locator.fill(input.value ?? '');
        break;

      case 'hover':
        await locator.hover();
        break;

      case 'select':
        await locator.selectOption(input.value ?? '');
        break;

      case 'assertVisible':
        await expect(locator).toBeVisible();
        break;

      case 'assertHidden':
        await expect(locator).toBeHidden();
        break;

      case 'assertText':
        await expect(locator).toHaveText(
          input.expected ?? input.value ?? ''
        );
        break;

      default:
        return {
          success: false,
          error: `Unsupported actionType: ${input.actionType}`
        };
    }

    const used =
      input.selectedCandidate.structuredLocator
        ? structuredToPlaywrightString(
            input.selectedCandidate.structuredLocator
          )
        : input.selectedCandidate.playwrightLocator;

    return {
      success: true,
      locatorUsed: used
    };
  } catch (error) {
    return {
      success: false,
      error: toErrorMessage(error)
    };
  }
}

function cssEscape(value: string): string {
  // Minimal CSS.escape polyfill for common characters
  return value.replace(/([ !"#$%&'()*+,./:;<=>?@[\\\]^`{|}~])/g, '\\$1');
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}
