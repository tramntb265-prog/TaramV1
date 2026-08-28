# MCP Element Healing (Improved)

Self-healing locator system for Playwright tests.

## Architecture

```
Test code
   │
   ▼
healLocator / healableToBeVisible  (orchestrator)  – page is REQUIRED
   │
   ├─ 1. Try original action
   ├─ 2. Cache lookup (shared + per-worker shards)
   ├─ 3. captureDOM            → cleaned HTML snapshot
   ├─ 4. extractCandidates     → interactive elements + StructuredLocator
   ├─ 5. candidateEnricher     → uiZone, heading, hierarchy, dialog…
   ├─ 6. Deterministic score   → evidence 0–100 (stable / role / text / context match)
   ├─ 7. healElementSkill      → AI single recommendation (or unavailable)
   ├─ 8. healingEngine         → decision gate (ACCEPT | REJECT_*)
   ├─ 9. retryAction           → buildLocatorFromStructured (no regex / eval)
   └─ 10. write report + worker shard
          └─ globalTeardown → mergeHealingCaches()
```

**Not every failure is healed.** The decision gate can refuse (conflict, low evidence).
When AI is unavailable, a **deterministic fallback** may still accept candidates with score ≥ 70.


## Decision model (Phase 1)

```
deterministic evidence (0–100)
         ↓
    AI recommendation (single candidateId + confidence)
         ↓
    Decision gate
         ├─ ACCEPT              – AI + evidence agree
         ├─ ACCEPT_HEURISTIC    – no AI, det ≥ 70
         ├─ REJECT_LOW_EVIDENCE – AI high conf but det too low
         ├─ REJECT_AI_CONFLICT  – AI vs deterministic disagree
         └─ REJECT_NO_CANDIDATE – nothing cleared the bar
```

**Not every failure is healed.** Conflict / weak evidence → test fails with a clear report.

When AI is unavailable or inconclusive, **deterministic fallback** (`ACCEPT_HEURISTIC`) may still heal if evidence ≥ 70. This is resilience, not “AI always participates”.

## Key improvements applied

| Area | Change |
|------|--------|
| **Security** | No `Function` / `eval`. Locator built from `StructuredLocator` via pure switch |
| **FailedElement parsing** | Multi-strategy + **leaf extraction** for chains (`.first()`, `.nth()`, `locator().getByRole()`) |
| **Explicit metadata** | Optional `failedMeta` on public APIs – bypasses string parse when you know role/text/testId |
| **No private API** | `page` is required argument – never touches `locator._frame` |
| **Structured locator** | `Candidate.structuredLocator` is the source of truth; string is only for logs |
| **Multi-worker cache** | Per-PID shard files + atomic write + `mergeHealingCaches()` in globalTeardown |
| **AI model** | Single recommendation only – no fake scores for non-chosen candidates |
| **AI payload** | Full context (uiZone, heading, hierarchy, dialogTitle, accessibleName…) |
| **Decision gate** | ACCEPT / REJECT_LOW_EVIDENCE / REJECT_AI_CONFLICT / ACCEPT_HEURISTIC |
| **AI resilience** | 2 retries with backoff + validation of LLM response |

## Usage example

```ts
import { healableToBeVisible } from './src/healableExpected.js';
import { runActionWithHealing } from './src/healLocator.js';

// Assertion – page is REQUIRED
await healableToBeVisible(
  page,
  page.getByRole('button', { name: 'Submit' }),
  { test: 'checkout-flow' }
);

// Action – page is REQUIRED
await runActionWithHealing(
  page,
  page.getByRole('button', { name: 'Submit' }),
  'click',
  () => page.getByRole('button', { name: 'Submit' }).click(),
  { test: 'checkout-flow' }
);

// Optional: pass explicit metadata (best signal for AI when locator is chained)
await healableToBeVisible(
  page,
  page.locator('.modal').getByRole('button', { name: 'OK' }).first(),
  {
    test: 'dialog-ok',
    failedMeta: { role: 'button', text: 'OK', tag: 'button' }
  }
);
```

## Multi-worker cache setup

Each Playwright worker writes only to `artifacts/healing/healing-cache.<pid>.json`.
After the suite finishes, merge shards into the shared file:

```ts
// playwright.config.ts
export default defineConfig({
  globalTeardown: './global-teardown.ts',
  // ...
});
```

```ts
// global-teardown.ts  (see global-teardown.example.ts)
import { mergeHealingCaches } from './src/healingCache.js';
export default async () => { mergeHealingCaches(); };
```

## Breaking changes (from earlier versions)

1. `healableToBeVisible(locator, opts)` → `healableToBeVisible(page, locator, opts)`
2. `runActionWithHealing(locator, …)` → `runActionWithHealing(page, locator, …)`
3. `Candidate` requires `structuredLocator` field

## Artifacts produced

- `artifacts/healing/raw.html` – cleaned DOM snapshot
- `artifacts/healing/candidates.json` – extracted candidates
- `artifacts/healing/report.json` – full scoring + result report
- `artifacts/healing/healing-cache.json` – shared learned mappings (after merge)
- `artifacts/healing/healing-cache.<pid>.json` – per-worker shards (runtime)

## Environment

```
OPENAI_API_KEY=...
OPENAI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/   # optional
OPENAI_MODEL=gemini-2.5-flash                                             # optional
```
