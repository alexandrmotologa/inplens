import { INPScoreCategory } from '../core/types';

export interface HighlightOptions {
  category?: INPScoreCategory;
  durationMs?: number;
  label?: string;
  autoScroll?: boolean;
}

let activeOverlay: HTMLDivElement | null = null;
let dismissTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Extracts a complete DOM breadcrumb hierarchy from root to the given element.
 */
export function extractDomBreadcrumbs(element: Element | null): string[] {
  if (!element || !(element instanceof Element)) return [];

  const crumbs: string[] = [];
  let curr: Element | null = element;

  while (curr && curr !== document.documentElement && curr !== document.body) {
    let desc = curr.tagName.toLowerCase();
    if (curr.id) {
      desc += `#${curr.id}`;
    } else if (curr.className && typeof curr.className === 'string') {
      const cls = curr.className
        .trim()
        .split(/\s+/)
        .filter((c) => c && !c.startsWith('inplens-'))
        .slice(0, 1)[0];
      if (cls) desc += `.${cls}`;
    }
    crumbs.unshift(desc);
    curr = curr.parentElement;
  }

  crumbs.unshift('body');
  return crumbs;
}

/**
 * Highlights a target DOM element with a non-intrusive bounding box and floating label.
 */
export function highlightTargetElement(
  target: Element | string | null,
  options: HighlightOptions = {}
): void {
  if (typeof document === 'undefined') return;

  clearHighlight();

  let element: Element | null = null;
  if (typeof target === 'string') {
    try {
      element = document.querySelector(target);
    } catch {
      element = null;
    }
  } else {
    element = target;
  }

  if (!element || !(element instanceof HTMLElement)) return;

  const rect = element.getBoundingClientRect();
  const category = options.category || 'good';

  const borderColor =
    category === 'good'
      ? '#10b981'
      : category === 'needs-improvement'
      ? '#f59e0b'
      : '#ef4444';

  const bgColor =
    category === 'good'
      ? 'rgba(16, 185, 129, 0.15)'
      : category === 'needs-improvement'
      ? 'rgba(245, 158, 11, 0.15)'
      : 'rgba(239, 68, 68, 0.15)';

  const overlay = document.createElement('div');
  overlay.id = 'inplens-target-highlight';
  overlay.style.position = 'fixed';
  overlay.style.top = `${rect.top}px`;
  overlay.style.left = `${rect.left}px`;
  overlay.style.width = `${rect.width}px`;
  overlay.style.height = `${rect.height}px`;
  overlay.style.border = `2px solid ${borderColor}`;
  overlay.style.backgroundColor = bgColor;
  overlay.style.borderRadius = '6px';
  overlay.style.zIndex = '2147483646';
  overlay.style.pointerEvents = 'none';
  overlay.style.boxShadow = `0 0 16px ${borderColor}80`;
  overlay.style.transition = 'all 0.2s ease-out';
  overlay.style.boxSizing = 'border-box';

  if (options.label) {
    const badge = document.createElement('div');
    badge.textContent = options.label;
    badge.style.position = 'absolute';
    badge.style.bottom = 'calc(100% + 4px)';
    badge.style.left = '0';
    badge.style.background = '#090d16';
    badge.style.color = '#ffffff';
    badge.style.border = `1px solid ${borderColor}`;
    badge.style.borderRadius = '4px';
    badge.style.padding = '2px 6px';
    badge.style.fontSize = '11px';
    badge.style.fontFamily = 'monospace';
    badge.style.fontWeight = 'bold';
    badge.style.whiteSpace = 'nowrap';
    badge.style.boxShadow = '0 4px 12px rgba(0,0,0,0.5)';
    overlay.appendChild(badge);
  }

  document.body.appendChild(overlay);
  activeOverlay = overlay;

  if (options.autoScroll) {
    element.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // Auto dismiss after 3 seconds by default
  const timeoutMs = options.durationMs ?? 3000;
  if (timeoutMs > 0) {
    dismissTimer = setTimeout(() => {
      clearHighlight();
    }, timeoutMs);
  }
}

/**
 * Removes active element highlight overlay.
 */
export function clearHighlight(): void {
  if (dismissTimer) {
    clearTimeout(dismissTimer);
    dismissTimer = null;
  }
  if (activeOverlay && activeOverlay.parentNode) {
    activeOverlay.parentNode.removeChild(activeOverlay);
    activeOverlay = null;
  }
}
