import fs from 'fs';
import path from 'path';
import { HealingCacheEntry } from './types.js';

/**
 * Multi-worker safe healing cache.
 *
 * Strategy:
 * 1. Each worker writes ONLY to its own file: healing-cache.<pid>.json
 * 2. Reads merge: shared healing-cache.json + all healing-cache.*.json shards
 * 3. Optional global merge via mergeHealingCaches() (call from Playwright globalTeardown)
 * 4. Soft file lock around shared-file writes during merge
 */

const CACHE_DIR = path.join(process.cwd(), 'artifacts', 'healing');
const SHARED_CACHE_FILE = path.join(CACHE_DIR, 'healing-cache.json');
const LOCK_FILE = path.join(CACHE_DIR, 'healing-cache.lock');
const PID = process.pid;
const SHARD_FILE = path.join(CACHE_DIR, `healing-cache.${PID}.json`);

const TTL_MS = 7 * 24 * 60 * 60 * 1000;
const LOCK_TIMEOUT_MS = 3000;
const LOCK_RETRY_MS = 50;

/** In-process memory view (per worker) */
let memoryCache: Map<string, HealingCacheEntry> | null = null;

function makeKey(
  originalLocator: string,
  testName?: string,
  pageUrl?: string
): string {
  return [originalLocator, testName ?? '', pageUrl ?? ''].join('||');
}

function ensureDir(): void {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
}

function readJsonFile(filePath: string): HealingCacheEntry[] {
  try {
    if (!fs.existsSync(filePath)) return [];
    const raw = fs.readFileSync(filePath, 'utf8');
    if (!raw.trim()) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeJsonFileAtomic(filePath: string, entries: HealingCacheEntry[]): void {
  ensureDir();
  const tmp = `${filePath}.${PID}.${Date.now()}.tmp`;
  try {
    fs.writeFileSync(tmp, JSON.stringify(entries, null, 2), 'utf8');
    fs.renameSync(tmp, filePath);
  } catch (err) {
    try {
      if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
    } catch {
      // ignore
    }
    throw err;
  }
}

/** Simple exclusive lock via O_EXCL flag (no extra dependency) */
function acquireLock(): boolean {
  ensureDir();
  const start = Date.now();
  while (Date.now() - start < LOCK_TIMEOUT_MS) {
    try {
      const fd = fs.openSync(LOCK_FILE, 'wx'); // fail if exists
      fs.closeSync(fd);
      return true;
    } catch {
      // lock held by another process
      const sleepUntil = Date.now() + LOCK_RETRY_MS;
      while (Date.now() < sleepUntil) {
        /* spin briefly */
      }
    }
  }
  return false;
}

function releaseLock(): void {
  try {
    if (fs.existsSync(LOCK_FILE)) fs.unlinkSync(LOCK_FILE);
  } catch {
    // ignore
  }
}

function isFresh(entry: HealingCacheEntry): boolean {
  const age = Date.now() - new Date(entry.timestamp).getTime();
  return age <= TTL_MS;
}

/**
 * Load & merge shared cache + all worker shards into memory.
 * Called once per process (lazy).
 */
function loadCache(): Map<string, HealingCacheEntry> {
  if (memoryCache) return memoryCache;

  memoryCache = new Map();

  const files = new Set<string>([SHARED_CACHE_FILE, SHARD_FILE]);

  // Discover other shards
  try {
    if (fs.existsSync(CACHE_DIR)) {
      for (const name of fs.readdirSync(CACHE_DIR)) {
        if (
          name.startsWith('healing-cache.') &&
          name.endsWith('.json') &&
          name !== 'healing-cache.json'
        ) {
          files.add(path.join(CACHE_DIR, name));
        }
      }
    }
  } catch {
    // ignore
  }

  for (const file of files) {
    const entries = readJsonFile(file);
    for (const entry of entries) {
      if (!isFresh(entry)) continue;
      const key = makeKey(
        entry.originalLocator,
        entry.testName,
        entry.pageUrl
      );
      const existing = memoryCache.get(key);
      // Keep the newer / higher hitCount entry
      if (
        !existing ||
        new Date(entry.timestamp) > new Date(existing.timestamp) ||
        (entry.timestamp === existing.timestamp &&
          (entry.hitCount ?? 0) > (existing.hitCount ?? 0))
      ) {
        memoryCache.set(key, entry);
      }
    }
  }

  return memoryCache;
}

/** Persist ONLY this worker's shard (no cross-process conflict) */
function persistShard(): void {
  if (!memoryCache) return;
  try {
    // Only write entries that this process has touched this session
    // For simplicity we write the whole in-memory view to the shard;
    // merge step will reconcile.
    const entries = Array.from(memoryCache.values()).filter(isFresh);
    writeJsonFileAtomic(SHARD_FILE, entries);
  } catch (err) {
    console.warn('[HealingCache] Failed to persist shard', err);
  }
}

export function getCachedHealing(
  originalLocator: string,
  testName?: string,
  pageUrl?: string
): HealingCacheEntry | null {
  const cache = loadCache();
  const key = makeKey(originalLocator, testName, pageUrl);
  const entry = cache.get(key);
  if (!entry) return null;

  if (!isFresh(entry)) {
    cache.delete(key);
    persistShard();
    return null;
  }

  entry.hitCount = (entry.hitCount ?? 0) + 1;
  persistShard();
  return entry;
}

export function putCachedHealing(entry: HealingCacheEntry): void {
  const cache = loadCache();
  const key = makeKey(entry.originalLocator, entry.testName, entry.pageUrl);
  cache.set(key, {
    ...entry,
    hitCount: entry.hitCount ?? 1,
    timestamp: entry.timestamp || new Date().toISOString()
  });
  persistShard();
}

export function clearHealingCache(): void {
  memoryCache = new Map();
  try {
    ensureDir();
    if (fs.existsSync(SHARED_CACHE_FILE)) fs.unlinkSync(SHARED_CACHE_FILE);
    if (fs.existsSync(SHARD_FILE)) fs.unlinkSync(SHARD_FILE);
    // Clear all shards
    for (const name of fs.readdirSync(CACHE_DIR)) {
      if (name.startsWith('healing-cache.') && name.endsWith('.json')) {
        try {
          fs.unlinkSync(path.join(CACHE_DIR, name));
        } catch {
          // ignore
        }
      }
    }
  } catch {
    // ignore
  }
}

/**
 * Merge all worker shards into the shared healing-cache.json.
 * Call this from Playwright globalTeardown so the next run benefits
 * from all workers' learnings.
 *
 * Example (playwright.config.ts):
 *   globalTeardown: './global-teardown.ts'
 *
 * global-teardown.ts:
 *   import { mergeHealingCaches } from './src/healingCache.js';
 *   export default async () => { mergeHealingCaches(); };
 */
export function mergeHealingCaches(): void {
  const locked = acquireLock();
  if (!locked) {
    console.warn(
      '[HealingCache] Could not acquire lock for merge – skipping'
    );
    return;
  }

  try {
    ensureDir();
    const merged = new Map<string, HealingCacheEntry>();

    // Shared file first
    for (const entry of readJsonFile(SHARED_CACHE_FILE)) {
      if (!isFresh(entry)) continue;
      merged.set(
        makeKey(entry.originalLocator, entry.testName, entry.pageUrl),
        entry
      );
    }

    // All shards
    for (const name of fs.readdirSync(CACHE_DIR)) {
      if (
        !name.startsWith('healing-cache.') ||
        !name.endsWith('.json') ||
        name === 'healing-cache.json'
      ) {
        continue;
      }
      const filePath = path.join(CACHE_DIR, name);
      for (const entry of readJsonFile(filePath)) {
        if (!isFresh(entry)) continue;
        const key = makeKey(
          entry.originalLocator,
          entry.testName,
          entry.pageUrl
        );
        const existing = merged.get(key);
        if (
          !existing ||
          new Date(entry.timestamp) > new Date(existing.timestamp)
        ) {
          merged.set(key, entry);
        }
      }
    }

    writeJsonFileAtomic(
      SHARED_CACHE_FILE,
      Array.from(merged.values())
    );

    // Optionally clean up shards after successful merge
    for (const name of fs.readdirSync(CACHE_DIR)) {
      if (
        name.startsWith('healing-cache.') &&
        name.endsWith('.json') &&
        name !== 'healing-cache.json'
      ) {
        try {
          fs.unlinkSync(path.join(CACHE_DIR, name));
        } catch {
          // ignore
        }
      }
    }

    console.log(
      `[HealingCache] Merged ${merged.size} entries into shared cache`
    );
  } catch (err) {
    console.warn('[HealingCache] Merge failed', err);
  } finally {
    releaseLock();
  }
}
