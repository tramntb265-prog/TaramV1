import {
  expect,
  Locator,
  Page
} from '@playwright/test';
import { healLocator } from './healLocator.js';
import { buildFailedElementFromLocator } from './locatorParser.js';

interface HealableAssertionOptions {
  test?: string;
  timeout?: number;
  pageUrl?: string;
  /** Optional explicit metadata – preferred over parsing locator.toString() */
  failedMeta?: Partial<{
    tag: string;
    text: string;
    role: string;
    attributes: Record<string, string>;
  }>;
}

/**
 * Public API – page is REQUIRED (no private _frame).
 *
 * Usage:
 *   await healableToBeVisible(page, page.getByRole('button', { name: 'Submit' }));
 */
export async function healableToBeVisible(
  page: Page,
  locator: Locator,
  options: HealableAssertionOptions = {}
): Promise<void> {
  const timeout = options.timeout;
  const assertion =
    timeout === undefined
      ? () => expect(locator).toBeVisible()
      : () => expect(locator).toBeVisible({ timeout });

  await runHealableAssertion(
    page,
    locator,
    'assertVisible',
    'visibility',
    assertion,
    options
  );
}

export async function healableToBeHidden(
  page: Page,
  locator: Locator,
  options: HealableAssertionOptions = {}
): Promise<void> {
  const timeout = options.timeout;
  const assertion =
    timeout === undefined
      ? () => expect(locator).toBeHidden()
      : () => expect(locator).toBeHidden({ timeout });

  await runHealableAssertion(
    page,
    locator,
    'assertHidden',
    'visibility',
    assertion,
    options
  );
}

export async function healableToHaveText(
  page: Page,
  locator: Locator,
  text: string | RegExp,
  options: HealableAssertionOptions = {}
): Promise<void> {
  const timeout = options.timeout;
  const assertion =
    timeout === undefined
      ? () => expect(locator).toHaveText(text)
      : () => expect(locator).toHaveText(text, { timeout });

  await runHealableAssertion(
    page,
    locator,
    'assertText',
    'text-match',
    assertion,
    {
      ...options,
      expected: text
    }
  );
}

async function runHealableAssertion(
  page: Page,
  locator: Locator,
  action: 'assertVisible' | 'assertHidden' | 'assertText',
  intent: 'visibility' | 'text-match',
  assertion: () => Promise<void>,
  options: HealableAssertionOptions & {
    expected?: string | RegExp;
  } = {}
): Promise<void> {
  const locatorText = locator.toString();
  const failedElement = buildFailedElementFromLocator(
    locatorText,
    undefined,
    options.failedMeta
  );

  const result = await healLocator(page, assertion, {
    intent,
    action,
    expected: options.expected,
    value:
      typeof options.expected === 'string' ? options.expected : undefined,
    failedElement,
    originalLocator: locatorText,
    test: options.test,
    pageUrl: options.pageUrl ?? page.url()
  });

  // ─── LOG ───
  if (result?.healed) {
    console.log(`\n=================== [MCP HEALING LOG] ===================`);
    console.log(`🎯 Selector gốc bị hỏng : ${locatorText}`);

    const finalSelector =
      result.locatorUsed ||
      result.selectedCandidate?.playwrightLocator ||
      'N/A';

    console.log(`🩹 Selector AI đề xuất   : "${finalSelector}"`);

    if (result.fromCache) {
      console.log(`💾 Nguồn                : Cache`);
    }

    if (result.confidence !== undefined) {
      console.log(
        `📊 Độ tự tin             : ${result.confidence.toFixed(1)}%`
      );
    }

    const aiReasons =
      result.reasoning ||
      result.selectedCandidate?.reasons ||
      [];

    if (aiReasons.length > 0) {
      console.log(`📝 Lý do lựa chọn       :`);
      aiReasons.forEach((reason, index) => {
        console.log(`   [${index + 1}] ${reason}`);
      });
    }

    console.log(`=========================================================\n`);
  } else if (result?.error) {
    console.log(`\n[HEALING] 🚨 Quá trình tự sửa lỗi thất bại`);
    console.log(`🎯 Selector bị hỏng : ${locatorText}`);
    console.log(`❌ Mã lỗi báo về    : "${result.error}"`);
  }

  if (!result.healed && result.error) {
    throw new Error(result.error);
  }
}
