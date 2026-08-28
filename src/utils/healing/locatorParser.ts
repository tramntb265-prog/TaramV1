import type {
  FailedElement,
  StructuredLocator,
  LocatorStrategy,
  HealingActionType
} from './types.js';

export interface ParseLocatorResult {
  structured?: StructuredLocator;
  role?: string;
  text?: string;
  tag?: string;
  attributes: Record<string, string>;
  /** Index modifiers stripped from the chain */
  modifiers?: {
    first?: boolean;
    last?: boolean;
    nth?: number;
  };
  /** True when the original string had a parent chain (locator('div').getByRole(...)) */
  hadParentChain?: boolean;
}

/**
 * Strip trailing index modifiers: .first(), .last(), .nth(n)
 * Returns cleaned source + modifiers found (rightmost wins for nth).
 */
function stripModifiers(src: string): {
  cleaned: string;
  modifiers: ParseLocatorResult['modifiers'];
} {
  const modifiers: NonNullable<ParseLocatorResult['modifiers']> = {};
  let cleaned = src.trim();

  // Repeat to catch multiple trailing modifiers (rare but possible)
  let changed = true;
  while (changed) {
    changed = false;

    let m = cleaned.match(/\.first\(\)\s*$/);
    if (m) {
      modifiers.first = true;
      cleaned = cleaned.slice(0, -m[0].length).trim();
      changed = true;
      continue;
    }

    m = cleaned.match(/\.last\(\)\s*$/);
    if (m) {
      modifiers.last = true;
      cleaned = cleaned.slice(0, -m[0].length).trim();
      changed = true;
      continue;
    }

    m = cleaned.match(/\.nth\(\s*(\d+)\s*\)\s*$/);
    if (m) {
      modifiers.nth = Number(m[1]);
      cleaned = cleaned.slice(0, -m[0].length).trim();
      changed = true;
      continue;
    }
  }

  return {
    cleaned,
    modifiers: Object.keys(modifiers).length ? modifiers : undefined
  };
}

/**
 * Extract the "leaf" segment of a chained locator.
 *
 * Examples:
 *   locator('div.modal').getByRole('button', { name: 'OK' })
 *     → getByRole('button', { name: 'OK' })
 *   page.getByTestId('row').filter({ hasText: 'John' }).getByRole('button')
 *     → getByRole('button')
 *   locator('#form').getByPlaceholder('Email')
 *     → getByPlaceholder('Email')
 *
 * Strategy: find the rightmost call to a known getBy* / locator( method.
 */
function extractLeafSegment(src: string): { leaf: string; hadParentChain: boolean } {
  // Known leaf starters (order matters for regex alternation length)
  const leafPattern =
    /(?:^|\.)((?:getByTestId|getByLabel|getByPlaceholder|getByText|getByRole|getByTitle|getByAltText|locator)\s*\([^)]*(?:\([^)]*\)[^)]*)*\))\s*$/;

  // More robust: scan for last occurrence of getBy* or .locator(
  const markers = [
    'getByTestId(',
    'getByLabel(',
    'getByPlaceholder(',
    'getByText(',
    'getByRole(',
    'getByTitle(',
    'getByAltText(',
    'locator('
  ];

  let lastIdx = -1;
  let lastMarker = '';

  for (const marker of markers) {
    // Find last index of marker (not preceded by word char to avoid false hits)
    let searchFrom = 0;
    while (true) {
      const idx = src.indexOf(marker, searchFrom);
      if (idx === -1) break;
      // Accept if start of string or preceded by '.' or whitespace or 'page.'
      const prev = idx > 0 ? src[idx - 1] : '';
      if (idx === 0 || prev === '.' || /\s/.test(prev)) {
        if (idx >= lastIdx) {
          lastIdx = idx;
          lastMarker = marker;
        }
      }
      searchFrom = idx + 1;
    }
  }

  if (lastIdx === -1) {
    return { leaf: src, hadParentChain: false };
  }

  // Walk forward from lastIdx to find matching closing paren for the call
  const fromCall = src.slice(lastIdx);
  let depth = 0;
  let end = -1;
  let started = false;

  for (let i = 0; i < fromCall.length; i++) {
    const ch = fromCall[i];
    if (ch === '(') {
      depth++;
      started = true;
    } else if (ch === ')') {
      depth--;
      if (started && depth === 0) {
        end = i;
        break;
      }
    }
  }

  if (end === -1) {
    // Unbalanced – return whole string
    return { leaf: src, hadParentChain: lastIdx > 0 };
  }

  const leaf = fromCall.slice(0, end + 1).trim();
  const hadParentChain = lastIdx > 0;

  return { leaf, hadParentChain };
}

/**
 * Parse a single (leaf) Playwright locator call into StructuredLocator fields.
 */
function parseSingleCall(src: string): ParseLocatorResult {
  const attributes: Record<string, string> = {};
  const s = src.trim();

  // ---- getByTestId('...') ----
  let m = s.match(
    /^(?:page\.)?getByTestId\(\s*(['"`])(.*?)\1\s*\)$/
  );
  if (m) {
    attributes['data-testid'] = m[2];
    return {
      structured: { strategy: 'testId', value: m[2] },
      attributes
    };
  }

  // ---- getByLabel('...') ----
  m = s.match(/^(?:page\.)?getByLabel\(\s*(['"`])(.*?)\1\s*\)$/);
  if (m) {
    attributes['aria-label'] = m[2];
    return {
      structured: { strategy: 'label', value: m[2] },
      attributes,
      text: m[2]
    };
  }

  // ---- getByPlaceholder('...') ----
  m = s.match(
    /^(?:page\.)?getByPlaceholder\(\s*(['"`])(.*?)\1\s*\)$/
  );
  if (m) {
    attributes.placeholder = m[2];
    return {
      structured: { strategy: 'placeholder', value: m[2] },
      attributes,
      text: m[2],
      tag: 'input'
    };
  }

  // ---- getByText('...') ----
  m = s.match(/^(?:page\.)?getByText\(\s*(['"`])(.*?)\1\s*\)$/);
  if (m) {
    return {
      structured: { strategy: 'text', value: m[2] },
      attributes,
      text: m[2]
    };
  }

  // ---- getByRole('role', { name: '...' }) ----
  m = s.match(
    /^(?:page\.)?getByRole\(\s*(['"`])(.*?)\1\s*,\s*\{\s*name:\s*(['"`])(.*?)\3\s*(?:,\s*exact:\s*(true|false))?\s*\}\s*\)$/
  );
  if (m) {
    const role = m[2];
    const name = m[4];
    const exact =
      m[5] === 'true' ? true : m[5] === 'false' ? false : undefined;
    return {
      structured: {
        strategy: 'role',
        value: role,
        options: {
          name,
          ...(exact !== undefined ? { exact } : {})
        }
      },
      role,
      text: name,
      tag: inferTagFromRole(role),
      attributes: { role }
    };
  }

  // ---- getByRole('role') ----
  m = s.match(/^(?:page\.)?getByRole\(\s*(['"`])(.*?)\1\s*\)$/);
  if (m) {
    const role = m[2];
    return {
      structured: { strategy: 'role', value: role },
      role,
      tag: inferTagFromRole(role),
      attributes: { role }
    };
  }

  // ---- locator('...') ----
  m = s.match(/^(?:page\.)?locator\(\s*(['"`])(.*?)\1\s*\)$/);
  if (m) {
    const sel = m[2];

    const idMatch = sel.match(/^#([\w-]+)$/);
    if (idMatch) {
      attributes.id = idMatch[1];
      return {
        structured: { strategy: 'id', value: idMatch[1] },
        attributes
      };
    }

    const nameMatch = sel.match(/^\[name=['"]([^'"]+)['"]\]$/);
    if (nameMatch) {
      attributes.name = nameMatch[1];
      return {
        structured: { strategy: 'name', value: nameMatch[1] },
        attributes
      };
    }

    const testIdMatch = sel.match(
      /^\[data-testid=['"]([^'"]+)['"]\]$/
    );
    if (testIdMatch) {
      attributes['data-testid'] = testIdMatch[1];
      return {
        structured: { strategy: 'testId', value: testIdMatch[1] },
        attributes
      };
    }

    return {
      structured: { strategy: 'css', value: sel },
      attributes
    };
  }

  // Fallback
  return {
    structured: { strategy: 'css', value: s },
    attributes
  };
}

/**
 * Parse a Playwright locator string (possibly chained) into structured fields.
 *
 * Handles:
 * - Simple: getByRole('button', { name: 'OK' })
 * - Modifiers: .first(), .last(), .nth(n)
 * - Chains: locator('div').getByRole('button', { name: 'OK' })
 * - Chains + modifiers: page.getByTestId('x').getByRole('button').first()
 */
export function parseLocatorString(locatorText: string): ParseLocatorResult {
  const raw = locatorText.trim();

  // 1. Strip trailing .first() / .last() / .nth(n)
  const { cleaned, modifiers } = stripModifiers(raw);

  // 2. Extract leaf segment from chain
  const { leaf, hadParentChain } = extractLeafSegment(cleaned);

  // 3. Parse the leaf call
  const parsed = parseSingleCall(leaf);

  return {
    ...parsed,
    ...(modifiers ? { modifiers } : {}),
    ...(hadParentChain ? { hadParentChain: true } : {})
  };
}

/**
 * Build a rich FailedElement from a locator string + optional action.
 * Also accepts optional explicit overrides (preferred when caller knows the intent).
 */
export function buildFailedElementFromLocator(
  locatorText: string,
  action?: HealingActionType,
  explicit?: Partial<
    Pick<FailedElement, 'tag' | 'text' | 'role' | 'attributes' | 'structuredLocator'>
  >
): FailedElement {
  const parsed = parseLocatorString(locatorText);

  // Explicit metadata wins over parsed
  const role = explicit?.role ?? parsed.role;
  const text = explicit?.text ?? parsed.text;
  const tag = explicit?.tag ?? parsed.tag;
  const structured =
    explicit?.structuredLocator ?? parsed.structured;
  const attributes = {
    ...parsed.attributes,
    ...(explicit?.attributes ?? {})
  };

  return {
    ...(action ? { action } : {}),
    ...(role ? { role } : {}),
    ...(tag ? { tag } : {}),
    ...(text ? { text } : {}),
    originalLocator: locatorText,
    ...(structured ? { structuredLocator: structured } : {}),
    attributes: Object.keys(attributes).length ? attributes : undefined
  };
}

export function inferTagFromRole(role?: string): string | undefined {
  switch (role) {
    case 'button':
      return 'button';
    case 'textbox':
      return 'input';
    case 'checkbox':
    case 'radio':
      return 'input';
    case 'link':
      return 'a';
    case 'combobox':
      return 'select';
    default:
      return undefined;
  }
}

/** Convert StructuredLocator → human-readable Playwright expression (for logs) */
export function structuredToPlaywrightString(s: StructuredLocator): string {
  switch (s.strategy) {
    case 'testId':
      return `page.getByTestId(${JSON.stringify(s.value)})`;
    case 'label':
      return `page.getByLabel(${JSON.stringify(s.value)})`;
    case 'placeholder':
      return `page.getByPlaceholder(${JSON.stringify(s.value)})`;
    case 'text':
      return `page.getByText(${JSON.stringify(s.value)})`;
    case 'role':
      if (s.options?.name) {
        const opts: Record<string, unknown> = { name: s.options.name };
        if (s.options.exact !== undefined) opts.exact = s.options.exact;
        return `page.getByRole(${JSON.stringify(s.value)}, ${JSON.stringify(opts)})`;
      }
      return `page.getByRole(${JSON.stringify(s.value)})`;
    case 'name':
      return `page.locator(${JSON.stringify(`[name="${s.value}"]`)})`;
    case 'id':
      return `page.locator(${JSON.stringify(`#${s.value}`)})`;
    case 'css':
    default:
      return `page.locator(${JSON.stringify(s.value)})`;
  }
}
