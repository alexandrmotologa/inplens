import { describe, it, expect, afterEach } from 'vitest';
import {
  extractDomBreadcrumbs,
  highlightTargetElement,
  clearHighlight,
} from '../src/dom/element_highlighter';

describe('Element Highlighter and DOM Breadcrumbs', () => {
  afterEach(() => {
    clearHighlight();
    document.body.innerHTML = '';
  });

  it('generates accurate DOM breadcrumbs path', () => {
    const main = document.createElement('main');
    main.className = 'dashboard-container';

    const section = document.createElement('section');
    section.id = 'billing';

    const btn = document.createElement('button');
    btn.className = 'btn-primary';

    section.appendChild(btn);
    main.appendChild(section);
    document.body.appendChild(main);

    const crumbs = extractDomBreadcrumbs(btn);
    expect(crumbs).toEqual(['body', 'main.dashboard-container', 'section#billing', 'button.btn-primary']);
  });

  it('mounts and unmounts highlight overlay element', () => {
    const btn = document.createElement('button');
    btn.id = 'target-btn';
    document.body.appendChild(btn);

    highlightTargetElement(btn, { category: 'poor', label: 'INP: 520ms', durationMs: 0 });

    const overlay = document.getElementById('inplens-target-highlight');
    expect(overlay).not.toBeNull();
    expect(overlay?.textContent).toContain('INP: 520ms');

    clearHighlight();
    expect(document.getElementById('inplens-target-highlight')).toBeNull();
  });
});
