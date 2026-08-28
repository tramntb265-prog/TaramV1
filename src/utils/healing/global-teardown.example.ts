/**
 * Example Playwright global teardown.
 *
 * In playwright.config.ts:
 *   export default defineConfig({
 *     globalTeardown: './global-teardown.ts',
 *     ...
 *   });
 *
 * Copy this file to your project root as global-teardown.ts
 * (or point the config to this path).
 */
import { mergeHealingCaches } from './healingCache.js';

export default async function globalTeardown() {
  mergeHealingCaches();
}
