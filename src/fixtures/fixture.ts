import { test as base, expect } from '@playwright/test';
import type { BrowserContext, Page } from '@playwright/test';
import { LeftMenuPage } from '../ui/common/leftMenu.page.js';
import { DashboardPage } from '../ui/common/dashboard.page.js';
import { LoginPage } from '../ui/common/login.page.js';
import { STORAGE_STATE } from '../../config/playwright.config.js';
import crypto from 'crypto';

// ─── Fixture type declarations ──────────────────────────────────────────────

/**
 * Worker-scoped fixtures — created ONCE per Playwright worker process.
 * All tests sharing a worker reuse the same BrowserContext, Page, and page
 * object instances. No app reload happens between tests.
 */
type WorkerFixtures = {
  /** The single shared Playwright Page for this worker. */
  appPage: Page;
  /** DashboardPage POM wrapping the shared page — worker-scoped. */
  dashboardPage: DashboardPage;
  /** LeftMenuPage POM wrapping the shared page — worker-scoped. */
  leftMenu: LeftMenuPage;
};

/**
 * Test-scoped fixtures — currently empty.
 * Tests should use worker-scoped fixtures (appPage, leftMenu, dashboardPage)
 * and navigate via leftMenu.navigateTo().
 */
type TestFixtures = {};

// ─── Extended test object ────────────────────────────────────────────────────

export const test = base.extend<TestFixtures, WorkerFixtures>({

  /**
   * Creates one BrowserContext (loaded with the auth storageState produced by
   * globalSetup) and one Page per worker.  Navigates to the dashboard exactly
   * once; all subsequent navigation is done by individual fixtures or tests
   * through the left-menu — no full page reload between tests.
   */
  appPage: [
    async ({ browser }, use) => {
      let context: BrowserContext | null = null;
      let page: Page | null = null;
      let lastError: unknown;

      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          context = await browser.newContext({ storageState: STORAGE_STATE });
          page = await context.newPage();

          const baseUrl = process.env.BASE_URL || 'https://dev.flexigrow.app';
          await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });

          const dashboard = new DashboardPage(page);
          try {
            await dashboard.expectLoaded();
          } catch {
            await loginIfRedirected(page, context);
            await dashboard.expectLoaded();
          }

          console.log('[appPage] Worker context ready — dashboard loaded');
          break;
        } catch (error) {
          lastError = error;
          await context?.close().catch(() => undefined);
          context = null;
          page = null;

          if (attempt === 2) {
            throw lastError;
          }
        }
      }

      if (!context || !page) {
        throw new Error('[appPage] Failed to initialize worker context/page.');
      }

      await use(page);

      // Teardown: close the context (and its page) when the worker finishes.
      await context.close();
    },
    { scope: 'worker', timeout: 120000 },
  ],

  /**
   * DashboardPage POM instance shared for the lifetime of the worker.
   * Useful for any test that needs to assert dashboard state after navigation.
   */
  dashboardPage: [
    async ({ appPage }, use) => {
      await use(new DashboardPage(appPage));
    },
    { scope: 'worker' },
  ],

  /**
   * LeftMenuPage POM instance shared for the lifetime of the worker.
   * Use leftMenu.navigateTo() / leftMenu.navigateIfNeeded() inside tests
   * or other fixtures instead of calling page.goto() directly.
   */
  leftMenu: [
    async ({ appPage }, use) => {
      await use(new LeftMenuPage(appPage));
    },
    { scope: 'worker' },
  ],

});

export { expect };

async function loginIfRedirected(page: Page, context: BrowserContext): Promise<void> {
  const currentUrl = page.url().toLowerCase();
  const redirectedToLogin =
    currentUrl.includes('/login') ||
    currentUrl.includes('authstaging.flexigrowapi.com');

  if (!redirectedToLogin) {
    return;
  }

  const loginPage = new LoginPage(page);
  await loginPage.expectLoaded();

  const email = process.env.TEST_LOGIN_EMAIL || 'testy132_16@yopmail.com';
  const password = process.env.TEST_LOGIN_PASSWORD || 'PasswordA@12';
  const otpSecret = process.env.TEST_OTP_SECRET || 'TEAA3D5E5NDXYKMC';

  await loginPage.emailInput.fill(email);
  await loginPage.signInButton.click();
  await loginPage.expectPasswordStep();

  await loginPage.passwordInput.fill(password);
  await loginPage.continueButton.click();
  await loginPage.expectMfaStep();

  await loginPage.otpCodeInput.fill(generateTotp(otpSecret));
  await loginPage.continueButton.click();
  await loginPage.expectLoggedIn();

  await context.storageState({ path: STORAGE_STATE });
}

function generateTotp(secretBase32: string): string {
  const timeStep = 30;
  const digits = 6;
  const counter = Math.floor(Date.now() / 1000 / timeStep);

  const key = base32ToBuffer(secretBase32);
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter), 0);

  const hmac = crypto.createHmac('sha1', key).update(msg).digest();
  const offset = hmac[hmac.length - 1]! & 0x0f;

  const code =
    ((hmac[offset]! & 0x7f) << 24) |
    ((hmac[offset + 1]! & 0xff) << 16) |
    ((hmac[offset + 2]! & 0xff) << 8) |
    (hmac[offset + 3]! & 0xff);

  const otp = (code % 10 ** digits).toString();
  return otp.padStart(digits, '0');
}

function base32ToBuffer(input: string): Buffer {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const clean = input.toUpperCase().replace(/[^A-Z2-7]/g, '');

  let bits = '';
  for (const char of clean) {
    const value = alphabet.indexOf(char);
    bits += value.toString(2).padStart(5, '0');
  }

  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }

  return Buffer.from(bytes);
}