import { InteractionBuffer } from './buffer';
import { aggregateInteractionEntries } from './interaction';
import { RawPerformanceEventEntry } from './types';
import { extractReactComponentHierarchy } from './react_fiber';
import { extractDomBreadcrumbs } from '../dom/element_highlighter';

export interface EventTimingObserverOptions {
  durationThreshold?: number;
  onInteractionProcessed?: (interactionId: number) => void;
}

/**
 * Creates an identifiable CSS selector string for an HTML element.
 */
export function getElementSelector(el: Element | null): string {
  if (!el) return 'unknown';
  if (!(el instanceof Element)) return 'window';

  const parts: string[] = [el.tagName.toLowerCase()];
  if (el.id) {
    parts.push(`#${el.id}`);
  } else if (el.className && typeof el.className === 'string') {
    const classes = el.className
      .trim()
      .split(/\s+/)
      .filter((c) => c && !c.startsWith('inplens-'))
      .slice(0, 2);
    if (classes.length > 0) {
      parts.push(`.${classes.join('.')}`);
    }
  }

  // Add notable attributes
  const typeAttr = el.getAttribute('type');
  if (typeAttr) {
    parts.push(`[type="${typeAttr}"]`);
  }
  const roleAttr = el.getAttribute('role');
  if (roleAttr && !el.id) {
    parts.push(`[role="${roleAttr}"]`);
  }

  return parts.join('');
}

/**
 * PerformanceObserver manager listening for PerformanceEventTiming entries.
 * Decomposes interactions and feeds them to the InteractionBuffer.
 */
export class EventTimingObserver {
  private buffer: InteractionBuffer;
  private observer: PerformanceObserver | null = null;
  private running = false;
  private durationThreshold: number;
  private pendingEntriesByInteractionId: Map<number, RawPerformanceEventEntry[]> = new Map();
  private debounceTimers: Map<number, ReturnType<typeof setTimeout>> = new Map();

  constructor(buffer: InteractionBuffer, options: EventTimingObserverOptions = {}) {
    this.buffer = buffer;
    this.durationThreshold = options.durationThreshold ?? 16;
  }

  public isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      typeof PerformanceObserver !== 'undefined' &&
      Array.isArray(PerformanceObserver.supportedEntryTypes) &&
      PerformanceObserver.supportedEntryTypes.includes('event')
    );
  }

  public start(): boolean {
    if (this.running || !this.isSupported()) return false;

    try {
      this.observer = new PerformanceObserver((entryList) => {
        const entries = entryList.getEntries() as PerformanceEventTiming[];
        for (const entry of entries) {
          this.handlePerformanceEntry(entry);
        }
      });

      // Try observing with durationThreshold (supported in Chrome 104+)
      try {
        this.observer.observe({
          type: 'event',
          buffered: true,
          durationThreshold: this.durationThreshold,
        } as PerformanceObserverInit);
      } catch {
        // Fallback for older browsers without durationThreshold option
        this.observer.observe({
          type: 'event',
          buffered: true,
        });
      }

      this.running = true;
      return true;
    } catch (err) {
      console.warn('[INPLens] Failed to initialize PerformanceObserver for event timing:', err);
      return false;
    }
  }

  public stop(): void {
    if (!this.running) return;

    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }

    // Flush any pending interactions
    for (const [id, timer] of this.debounceTimers.entries()) {
      clearTimeout(timer);
      this.flushInteraction(id);
    }
    this.debounceTimers.clear();
    this.pendingEntriesByInteractionId.clear();
    this.running = false;
  }

  public isObserving(): boolean {
    return this.running;
  }

  private handlePerformanceEntry(entry: PerformanceEventTiming): void {
    // Only capture user interaction events
    const interactiveEvents = new Set([
      'pointerdown',
      'pointerup',
      'click',
      'keydown',
      'keyup',
      'touchstart',
      'touchend',
    ]);

    if (!interactiveEvents.has(entry.name)) {
      return;
    }

    const targetEl = entry.target as Element | null;
    const targetSelector = getElementSelector(targetEl);
    const targetTagName = targetEl ? targetEl.tagName.toLowerCase() : '';
    const reactComponents = extractReactComponentHierarchy(targetEl);
    const breadcrumbs = extractDomBreadcrumbs(targetEl);

    const raw: RawPerformanceEventEntry = {
      name: entry.name,
      entryType: entry.entryType,
      startTime: entry.startTime,
      duration: entry.duration,
      processingStart: entry.processingStart,
      processingEnd: entry.processingEnd,
      interactionId: (entry as any).interactionId || 0,
      cancelable: entry.cancelable,
      target: targetSelector,
      targetTagName,
      reactComponents,
      breadcrumbs,
    };

    // If interactionId is 0 (unsupported or synthetic), generate a synthetic bucket based on timestamp
    const key = raw.interactionId > 0 ? raw.interactionId : Math.floor(raw.startTime / 50) + 1000000;

    const list = this.pendingEntriesByInteractionId.get(key) || [];
    list.push(raw);
    this.pendingEntriesByInteractionId.set(key, list);

    // Reset debounce timer to finalize the interaction once all related events arrive
    if (this.debounceTimers.has(key)) {
      clearTimeout(this.debounceTimers.get(key)!);
    }

    const timer = setTimeout(() => {
      this.flushInteraction(key);
      this.debounceTimers.delete(key);
    }, 60);

    this.debounceTimers.set(key, timer);
  }

  private flushInteraction(key: number): void {
    const list = this.pendingEntriesByInteractionId.get(key);
    if (!list || list.length === 0) return;

    this.pendingEntriesByInteractionId.delete(key);
    const record = aggregateInteractionEntries(key, list);
    this.buffer.addOrUpdateInteraction(record);
  }
}
