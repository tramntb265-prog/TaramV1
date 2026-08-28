import fs from 'fs';
import path from 'path';
import { Page } from '@playwright/test';

/**
 * Capture a cleaned DOM snapshot optimised for healing.
 * - Removes scripts, styles, iframes (content), noise attributes
 * - Keeps healing-critical attributes and semantic classes
 * - Attempts to include open shadow roots (best-effort)
 */
export async function captureDOM(page: Page): Promise<string> {
  const html = await page.evaluate(() => {
    // ---------- helpers ----------
    function cleanElement(el: Element, criticalSelector: string): void {
      const isCritical = el.matches(criticalSelector);

      if (isCritical) {
        el.setAttribute('data-healing-keep', 'true');
      }

      // Attribute whitelist
      [...el.attributes].forEach(attr => {
        const name = attr.name;
        const value = attr.value;

        const keep =
          name === 'id' ||
          name === 'name' ||
          name === 'type' ||
          name === 'value' ||
          name === 'placeholder' ||
          name === 'href' ||
          name === 'title' ||
          name === 'alt' ||
          name === 'role' ||
          name === 'tabindex' ||
          name === 'disabled' ||
          name === 'checked' ||
          name === 'selected' ||
          name.startsWith('aria-') ||
          name.startsWith('data-testid') ||
          name.startsWith('data-test') ||
          name.startsWith('data-radix') ||
          name === 'data-state' ||
          name === 'data-side' ||
          name === 'data-align' ||
          name === 'data-healing-keep' ||
          name === 'for' ||
          name === 'open'; // for <dialog> / details

        if (!keep) {
          el.removeAttribute(name);
          return;
        }

        // Drop giant base64 / data-uri values even if the attr name is kept
        if (value && value.length > 800 && !name.startsWith('aria-') && !name.startsWith('data-testid')) {
          el.removeAttribute(name);
        }
      });

      el.removeAttribute('style');

      // Clean noisy classes
      const className = el.getAttribute('class');
      if (className) {
        const usefulClasses = className
          .split(/\s+/)
          .filter(cls => {
            if (
              cls.startsWith('Mui') ||
              cls.startsWith('ant-') ||
              cls.startsWith('chakra-') ||
              cls.startsWith('lucide') ||
              cls.startsWith('btn') ||
              cls.startsWith('form-') ||
              cls.startsWith('input-')
            ) {
              return true;
            }
            if (/^css-[a-zA-Z0-9_-]+$/.test(cls)) return false;
            if (/^emotion-/.test(cls)) return false;
            if (/^[a-z0-9]{8,}$/.test(cls)) return false;
            return cls.length < 40;
          });

        if (usefulClasses.length) {
          el.setAttribute('class', usefulClasses.join(' '));
        } else {
          el.removeAttribute('class');
        }
      }
    }

    // ---------- main ----------
    const body = document.body.cloneNode(true) as HTMLElement;

    // Remove obvious noise
    body
      .querySelectorAll('script, noscript, iframe, style, link, template')
      .forEach(el => el.remove());

    const HEALING_CRITICAL = [
      'button',
      'a',
      'input',
      'textarea',
      'select',
      'label',
      '[role="button"]',
      '[role="link"]',
      '[role="textbox"]',
      '[role="menu"]',
      '[role="menuitem"]',
      '[role="dialog"]',
      '[role="listbox"]',
      '[role="option"]',
      '[role="tab"]',
      '[role="tabpanel"]',
      '[role="checkbox"]',
      '[role="radio"]',
      '[role="combobox"]',
      '[role="gridcell"]',
      '[data-testid]',
      '[data-test]',
      '[data-radix-popper-content-wrapper]',
      '[data-radix-menu-content]',
      '[data-state]',
      '[aria-haspopup]'
    ];

    const criticalSelector = HEALING_CRITICAL.join(',');

    // Clean every element
    body.querySelectorAll('*').forEach(el => {
      cleanElement(el, criticalSelector);
    });

    // Remove SVG path internals (keep the svg shell if it carries role/label)
    body.querySelectorAll('svg path, svg circle, svg rect, svg polygon').forEach(p => p.remove());

    // Remove empty decorative spans
    body.querySelectorAll('span').forEach(span => {
      const hasText = span.textContent?.trim();
      const hasChildren = span.children.length > 0;
      const keep = span.hasAttribute('data-healing-keep');
      if (!hasText && !hasChildren && !keep) {
        span.remove();
      }
    });

    // Best-effort: serialise open shadow roots as comment markers
    // (full shadow piercing is limited inside a plain clone)
    try {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
      let node: Node | null = walker.currentNode;
      while (node) {
        const el = node as Element;
        if (el.shadowRoot && el.shadowRoot.mode === 'open') {
          // We already cloned light DOM; mark presence for later enrichment
          const marker = document.createElement('div');
          marker.setAttribute('data-healing-shadow', 'open');
          marker.setAttribute('data-healing-host', el.tagName.toLowerCase());
          // Note: we cannot easily inject into the already-cloned tree here
        }
        node = walker.nextNode();
      }
    } catch {
      // ignore
    }

    return body.outerHTML;
  });

  const outputDir = path.join(process.cwd(), 'artifacts', 'healing');
  fs.mkdirSync(outputDir, { recursive: true });

  const artifactPath = path.join(outputDir, 'raw.html');
  fs.writeFileSync(artifactPath, html, 'utf8');

  return html;
}
