import { load, CheerioAPI } from 'cheerio';
import { Element } from 'domhandler';
import {
  Candidate,
  CandidateFormContext,
  UiZone
} from './types.js';

export function enrichCandidates(
  candidates: Candidate[],
  domSnapshot: string
): Candidate[] {
  const $ = load(domSnapshot);

  return candidates.map(candidate => {
    const element = findElementForCandidate($, candidate);

    if (!element) {
      return candidate;
    }

    const uiZone = detectUiZone($, element);
    const section = detectNearestSection($, element);
    const heading = detectNearestHeading($, element);
    const form = extractFormContext($, element);
    const rowText = extractRowContext($, element);
    const dialogTitle = extractDialogTitle($, element);
    const menuContext = extractMenuContext($, element);
    const nearbyLabels = extractNearbyLabels($, element);
    const containerText = extractContainerText($, element);
    const accessibleName = extractAccessibleName(element);

    const hierarchyContext = buildHierarchyContext(
      $,
      element,
      section,
      heading
    );

    const context = {
      ...candidate.context,
      uiZone,
      hierarchyContext,
      ...(section ? { section } : {}),
      ...(heading ? { heading } : {}),
      ...(form ? { form } : {}),
      ...(rowText ? { rowText } : {}),
      ...(dialogTitle ? { dialogTitle } : {}),
      ...(menuContext ? { menuContext } : {}),
      ...(nearbyLabels.length ? { nearbyLabels } : {}),
      ...(containerText ? { containerText } : {}),
      ...(accessibleName ? { accessibleName } : {})
    };

    return {
      ...candidate,
      context
    };
  });
}

/**
 * More robust element lookup:
 * 1. Exact attribute probes (testid, id, name, aria-label, placeholder)
 * 2. CSS path-ish combination of tag + key attrs
 * 3. Text similarity with length guard
 * 4. Fallback to first matching tag if only one exists
 */
function findElementForCandidate(
  $: CheerioAPI,
  candidate: Candidate
): Element | null {
  const attrs = candidate.attributes ?? {};
  const probes: string[] = [];

  if (attrs['data-testid']) {
    probes.push(`[data-testid="${escapeAttr(attrs['data-testid'])}"]`);
  }
  if (attrs['data-test']) {
    probes.push(`[data-test="${escapeAttr(attrs['data-test'])}"]`);
  }
  if (attrs.id) {
    probes.push(`#${escapeId(attrs.id)}`);
  }
  if (attrs.name) {
    probes.push(`${candidate.tag}[name="${escapeAttr(attrs.name)}"]`);
  }
  if (attrs['aria-label']) {
    probes.push(
      `${candidate.tag}[aria-label="${escapeAttr(attrs['aria-label'])}"]`
    );
  }
  if (attrs.placeholder) {
    probes.push(
      `${candidate.tag}[placeholder="${escapeAttr(attrs.placeholder)}"]`
    );
  }
  // Combined probe for higher specificity
  if (attrs.role && attrs['aria-label']) {
    probes.push(
      `[role="${escapeAttr(attrs.role)}"][aria-label="${escapeAttr(attrs['aria-label'])}"]`
    );
  }

  for (const selector of probes) {
    try {
      const hit = $(selector).first();
      if (hit.length) {
        return hit.get(0) as Element;
      }
    } catch {
      // invalid selector – skip
    }
  }

  // Text-based matching with length guard to avoid huge containers
  const byTag = $(candidate.tag);
  const normalizedCandidateText = normalize(candidate.text);

  if (normalizedCandidateText && normalizedCandidateText.length < 120) {
    const hit = byTag
      .filter((_, node) => {
        const text = normalize($(node).text());
        if (!text || text.length > 300) return false;
        return (
          text === normalizedCandidateText ||
          text.includes(normalizedCandidateText)
        );
      })
      .first();

    if (hit.length) {
      return hit.get(0) as Element;
    }
  }

  // Do NOT fall back to "only one tag on page" – wrong context is worse than missing context
  return null;
}

function detectUiZone($: CheerioAPI, node: Element): UiZone {
  const current = $(node);

  if (current.closest('form').length) return 'form';
  if (
    current.closest(
      'table,[role="table"],[role="grid"],.grid,[data-grid]'
    ).length
  ) {
    return 'table';
  }
  if (current.closest('[role="menu"]').length) return 'menu';
  if (current.closest('nav,[role="navigation"]').length) return 'navigation';
  if (
    current.closest('[role="toolbar"],toolbar,.toolbar').length
  ) {
    return 'toolbar';
  }
  if (
    current.closest(
      'dialog,[role="dialog"],[aria-modal="true"]'
    ).length
  ) {
    return 'dialog';
  }
  if (
    current.closest('section,[role="region"],article,fieldset').length
  ) {
    return 'section';
  }
  return 'unknown';
}

function detectNearestSection(
  $: CheerioAPI,
  node: Element
): string | undefined {
  const sectionContainer = $(node)
    .closest('section,[role="region"],article,fieldset')
    .first();

  if (!sectionContainer.length) return undefined;
  return extractContainerName($, sectionContainer.get(0) as Element);
}

function detectNearestHeading(
  $: CheerioAPI,
  node: Element
): string | undefined {
  const sectionContainer = $(node)
    .closest(
      'section,[role="region"],article,fieldset,form,main,dialog,[role="dialog"]'
    )
    .first();

  if (sectionContainer.length) {
    const localHeading = sectionContainer
      .find('h1,h2,h3,h4,h5,h6,[role="heading"],legend')
      .first();
    const localHeadingText = normalize(localHeading.text());
    if (localHeadingText) return localHeadingText;
  }

  const globalHeading = $(node)
    .parents()
    .find('h1,h2,h3,h4,h5,h6,[role="heading"]')
    .first();

  const globalHeadingText = normalize(globalHeading.text());
  return globalHeadingText || undefined;
}

function extractFormContext(
  $: CheerioAPI,
  node: Element
): CandidateFormContext | undefined {
  const form = $(node).closest('form').first();
  if (!form.length) return undefined;

  const formAttrs = (form.get(0) as Element).attribs ?? {};
  const formContext: CandidateFormContext = {};

  if (formAttrs.id) formContext.id = formAttrs.id;
  if (formAttrs.name) formContext.name = formAttrs.name;
  if (formAttrs.method) formContext.method = formAttrs.method;
  if (formAttrs.action) formContext.action = formAttrs.action;

  return Object.keys(formContext).length ? formContext : undefined;
}

function extractRowContext(
  $: CheerioAPI,
  node: Element
): string | undefined {
  const row = $(node).closest('tr,[role="row"]').first();
  if (!row.length) return undefined;
  const text = normalize(row.text());
  return text || undefined;
}

function extractDialogTitle(
  $: CheerioAPI,
  node: Element
): string | undefined {
  const dialog = $(node)
    .closest('dialog,[role="dialog"],[aria-modal="true"]')
    .first();
  if (!dialog.length) return undefined;

  const title = dialog
    .find('h1,h2,h3,h4,h5,h6,[role="heading"]')
    .first();
  const text = normalize(title.text());
  return text || undefined;
}

function extractMenuContext(
  $: CheerioAPI,
  node: Element
): string | undefined {
  const menu = $(node).closest('[role="menu"]').first();
  if (!menu.length) return undefined;
  const text = normalize(menu.text());
  return text || undefined;
}

function extractNearbyLabels($: CheerioAPI, node: Element): string[] {
  const labels = new Set<string>();
  const parent = $(node).parent();

  parent.find('label').each((_, label) => {
    const text = normalize($(label).text());
    if (text) labels.add(text);
  });

  // Also look for preceding sibling labels
  const prev = $(node).prevAll('label').first();
  if (prev.length) {
    const text = normalize(prev.text());
    if (text) labels.add(text);
  }

  return Array.from(labels);
}

function extractContainerText(
  $: CheerioAPI,
  node: Element
): string | undefined {
  const container = $(node)
    .closest('section,fieldset,article,form,dialog,[role="dialog"]')
    .first();
  if (!container.length) return undefined;

  const text = normalize(container.text());
  return text.slice(0, 300) || undefined;
}

function extractAccessibleName(node: Element): string | undefined {
  const attrs = node.attribs ?? {};
  return (
    attrs['aria-label'] ||
    attrs.title ||
    attrs.name ||
    undefined
  );
}

function buildHierarchyContext(
  $: CheerioAPI,
  node: Element,
  section?: string,
  heading?: string
): {
  parentPath: string[];
  landmarks: string[];
  nearestContainer?: string;
} {
  const parents = $(node).parents().toArray() as Element[];
  const parentPathInnerToOuter: string[] = [];

  for (const parent of parents) {
    const mapped = mapParentTag(parent);
    if (mapped) parentPathInnerToOuter.push(mapped);
  }

  const parentPath = Array.from(
    new Set(parentPathInnerToOuter.reverse())
  );

  const landmarks = Array.from(
    new Set(
      [section, heading]
        .filter(Boolean)
        .map(text => normalize(text as string))
        .filter(Boolean)
    )
  );

  const nearestContainer = parentPath[parentPath.length - 1];

  return {
    parentPath,
    landmarks,
    ...(nearestContainer ? { nearestContainer } : {})
  };
}

function extractContainerName(
  $: CheerioAPI,
  container: Element
): string | undefined {
  const attrs = container.attribs ?? {};

  if (attrs['aria-label']) {
    return normalize(attrs['aria-label']) || undefined;
  }

  if (attrs['aria-labelledby']) {
    const labelledBy = attrs['aria-labelledby']
      .split(/\s+/)
      .map(id => id.trim())
      .filter(Boolean);

    for (const id of labelledBy) {
      const text = normalize($(`#${escapeId(id)}`).first().text());
      if (text) return text;
    }
  }

  const heading = $(container)
    .find('h1,h2,h3,h4,h5,h6,[role="heading"],legend')
    .first();
  const headingText = normalize(heading.text());
  if (headingText) return headingText;

  return undefined;
}

function mapParentTag(node: Element): string | null {
  const tag = node.tagName?.toLowerCase();
  const role = node.attribs?.role?.toLowerCase();

  if (tag === 'form') return 'form';
  if (tag === 'section' || tag === 'article' || tag === 'fieldset')
    return 'section';
  if (tag === 'table' || role === 'table' || role === 'grid') return 'table';
  if (role === 'menu') return 'menu';
  if (tag === 'nav' || role === 'navigation') return 'navigation';
  if (tag === 'dialog' || role === 'dialog') return 'dialog';
  if (
    role === 'toolbar' ||
    (node.attribs?.class ?? '').includes('toolbar')
  ) {
    return 'toolbar';
  }
  return null;
}

function normalize(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function escapeAttr(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function escapeId(value: string): string {
  return value.replace(
    /([ #;?%&,.+*~':"!^$\[\]()=>|\/\\@])/g,
    '\\$1'
  );
}
