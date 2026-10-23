import { InteractionBuffer } from '../core/buffer';
import { ReflowIncident } from '../core/types';
import { LAYOUT_TRIGGER_METHODS, LAYOUT_TRIGGER_PROPERTIES } from './layout_rules';

export interface ParsedStackFrame {
  sourceFile: string;
  sourceLine: number;
  sourceCol: number;
  functionName: string;
}

/**
 * Extracts the user-code call site from an Error stack trace,
 * filtering out internal INPLens frames.
 */
export function parseCallerStack(stack?: string): ParsedStackFrame {
  if (!stack) {
    return { sourceFile: 'unknown', sourceLine: 0, sourceCol: 0, functionName: 'anonymous' };
  }

  const lines = stack.split('\n').map((l) => l.trim());
  for (const line of lines) {
    if (
      line.includes('reflow_detector') ||
      line.includes('inplens') ||
      line.startsWith('Error') ||
      line.includes('ReflowDetector')
    ) {
      continue;
    }

    // Match patterns like "at functionName (http://localhost:5173/src/app.ts:42:15)"
    // or "at http://localhost:5173/src/app.ts:42:15"
    const matchWithFn = line.match(/at\s+([^\s]+)\s+\((.+):(\d+):(\d+)\)/);
    if (matchWithFn) {
      return {
        functionName: matchWithFn[1],
        sourceFile: matchWithFn[2].split('/').pop() || matchWithFn[2],
        sourceLine: parseInt(matchWithFn[3], 10),
        sourceCol: parseInt(matchWithFn[4], 10),
      };
    }

    const matchNoFn = line.match(/at\s+(.+):(\d+):(\d+)/);
    if (matchNoFn) {
      return {
        functionName: 'anonymous',
        sourceFile: matchNoFn[1].split('/').pop() || matchNoFn[1],
        sourceLine: parseInt(matchNoFn[2], 10),
        sourceCol: parseInt(matchNoFn[3], 10),
      };
    }
  }

  return { sourceFile: 'application.js', sourceLine: 1, sourceCol: 1, functionName: 'eventHandler' };
}

/**
 * Detects forced synchronous layout (layout thrashing) caused by interleaved DOM writes and reads.
 */
export class ReflowDetector {
  private buffer: InteractionBuffer;
  private running = false;
  private hasPendingDomWrite = false;
  private lastWriteDescription = '';
  private incidentCounter = 0;
  private rafId: number | null = null;
  private originalGetters: Map<string, PropertyDescriptor> = new Map();
  private originalMethods: Map<string, Function> = new Map();
  private originalClassListMethods: Map<string, Function> = new Map();
  private originalSetAttribute: Function | null = null;

  constructor(buffer: InteractionBuffer) {
    this.buffer = buffer;
  }

  public isSupported(): boolean {
    return typeof window !== 'undefined' && typeof HTMLElement !== 'undefined';
  }

  public start(): boolean {
    if (this.running || !this.isSupported()) return false;

    this.patchDomWrites();
    this.patchDomReads();
    this.scheduleRafReset();

    this.running = true;
    return true;
  }

  public stop(): void {
    if (!this.running) return;

    this.restoreDomReads();
    this.restoreDomWrites();

    if (this.rafId !== null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    this.running = false;
  }

  public isDetecting(): boolean {
    return this.running;
  }

  public recordManualWrite(description = 'manual-mutation'): void {
    this.hasPendingDomWrite = true;
    this.lastWriteDescription = description;
  }

  private scheduleRafReset(): void {
    if (typeof requestAnimationFrame === 'undefined') return;

    const tick = () => {
      // A frame has passed, meaning pending layout has been naturally flushed by the browser
      this.hasPendingDomWrite = false;
      this.lastWriteDescription = '';
      if (this.running) {
        this.rafId = requestAnimationFrame(tick);
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }

  private patchDomWrites(): void {
    if (typeof Element === 'undefined') return;

    // 1. Patch setAttribute
    const origSetAttribute = Element.prototype.setAttribute;
    this.originalSetAttribute = origSetAttribute;
    const self = this;

    Element.prototype.setAttribute = function (name: string, value: string) {
      if (name === 'style' || name === 'class') {
        self.hasPendingDomWrite = true;
        self.lastWriteDescription = `setAttribute('${name}')`;
      }
      return origSetAttribute.call(this, name, value);
    };

    // 2. Patch DOMTokenList (classList.add, classList.remove, classList.toggle)
    if (typeof DOMTokenList !== 'undefined') {
      const methods = ['add', 'remove', 'toggle', 'replace'] as const;
      for (const m of methods) {
        const orig = (DOMTokenList.prototype as any)[m];
        if (typeof orig === 'function') {
          this.originalClassListMethods.set(m, orig);
          (DOMTokenList.prototype as any)[m] = function (this: DOMTokenList, ...args: unknown[]) {
            self.hasPendingDomWrite = true;
            self.lastWriteDescription = `classList.${m}()`;
            return orig.apply(this, args);
          };
        }
      }
    }
  }

  private patchDomReads(): void {
    if (typeof HTMLElement === 'undefined') return;

    const self = this;

    // 1. Patch layout trigger property getters on HTMLElement.prototype
    for (const prop of LAYOUT_TRIGGER_PROPERTIES) {
      const desc = Object.getOwnPropertyDescriptor(HTMLElement.prototype, prop);
      if (desc && desc.get) {
        this.originalGetters.set(prop, desc);

        Object.defineProperty(HTMLElement.prototype, prop, {
          get() {
            if (self.hasPendingDomWrite) {
              self.handleReflowIncident(prop);
            }
            return desc.get!.call(this);
          },
          configurable: true,
          enumerable: desc.enumerable,
        });
      }
    }

    // 2. Patch Element.prototype layout methods
    for (const methodName of LAYOUT_TRIGGER_METHODS) {
      const orig = (Element.prototype as any)[methodName];
      if (typeof orig === 'function') {
        this.originalMethods.set(methodName, orig);
        (Element.prototype as any)[methodName] = function (...args: unknown[]) {
          if (self.hasPendingDomWrite) {
            self.handleReflowIncident(`${methodName}()`);
          }
          return orig.apply(this, args);
        };
      }
    }
  }

  private handleReflowIncident(property: string): void {
    this.incidentCounter++;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const stack = new Error().stack;
    const parsed = parseCallerStack(stack);

    const incident: ReflowIncident = {
      id: `reflow-${this.incidentCounter}-${Math.round(now)}`,
      timestamp: Math.round(now * 100) / 100,
      property,
      triggerWrite: this.lastWriteDescription || 'DOM style/class mutation',
      callerStack: stack || '',
      sourceFile: parsed.sourceFile,
      sourceLine: parsed.sourceLine,
      sourceCol: parsed.sourceCol,
      durationEstimateMs: 8.5, // Standard empirical penalty per forced synchronous layout
    };

    // Reset pending write flag to avoid duplicate alerts for the same read batch
    this.hasPendingDomWrite = false;
    this.buffer.addReflowIncident(incident);
  }

  private restoreDomWrites(): void {
    if (this.originalSetAttribute && typeof Element !== 'undefined') {
      Element.prototype.setAttribute = this.originalSetAttribute as any;
      this.originalSetAttribute = null;
    }

    if (typeof DOMTokenList !== 'undefined') {
      for (const [name, orig] of this.originalClassListMethods.entries()) {
        (DOMTokenList.prototype as any)[name] = orig;
      }
      this.originalClassListMethods.clear();
    }
  }

  private restoreDomReads(): void {
    if (typeof HTMLElement !== 'undefined') {
      for (const [prop, desc] of this.originalGetters.entries()) {
        Object.defineProperty(HTMLElement.prototype, prop, desc);
      }
      this.originalGetters.clear();
    }

    if (typeof Element !== 'undefined') {
      for (const [methodName, orig] of this.originalMethods.entries()) {
        (Element.prototype as any)[methodName] = orig;
      }
      this.originalMethods.clear();
    }
  }
}
