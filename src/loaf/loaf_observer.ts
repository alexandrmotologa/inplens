import { InteractionBuffer } from '../core/buffer';
import { LoafRecord } from '../core/types';
import { parseLoafScripts } from './script_parser';
import { PerformanceLongAnimationFrameTimingLike } from './types';

export class LoafObserver {
  private buffer: InteractionBuffer;
  private observer: PerformanceObserver | null = null;
  private running = false;
  private idCounter = 0;

  constructor(buffer: InteractionBuffer) {
    this.buffer = buffer;
  }

  /**
   * Checks whether the current browser engine supports Long Animation Frames.
   */
  public isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      typeof PerformanceObserver !== 'undefined' &&
      Array.isArray(PerformanceObserver.supportedEntryTypes) &&
      PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')
    );
  }

  /**
   * Starts observing long-animation-frame entries.
   */
  public start(): boolean {
    if (this.running || !this.isSupported()) {
      return false;
    }

    try {
      this.observer = new PerformanceObserver((entryList) => {
        const entries = entryList.getEntries() as PerformanceLongAnimationFrameTimingLike[];
        for (const entry of entries) {
          this.handleLoafEntry(entry);
        }
      });

      this.observer.observe({
        type: 'long-animation-frame',
        buffered: true,
      });

      this.running = true;
      return true;
    } catch (err) {
      console.warn('[INPLens] Failed to initialize PerformanceObserver for long-animation-frame:', err);
      return false;
    }
  }

  /**
   * Stops observing long-animation-frame entries.
   */
  public stop(): void {
    if (!this.running) return;

    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    this.running = false;
  }

  public isObserving(): boolean {
    return this.running;
  }

  private handleLoafEntry(entry: PerformanceLongAnimationFrameTimingLike): void {
    this.idCounter++;
    const scripts = parseLoafScripts(entry.scripts);

    const loafRecord: LoafRecord = {
      id: `loaf-${this.idCounter}-${Math.round(entry.startTime)}`,
      startTime: Math.round(entry.startTime * 100) / 100,
      duration: Math.round(entry.duration * 100) / 100,
      blockingDuration: Math.round((entry.blockingDuration || Math.max(0, entry.duration - 50)) * 100) / 100,
      renderStart: Math.round((entry.renderStart || 0) * 100) / 100,
      styleAndLayoutStart: Math.round((entry.styleAndLayoutStart || 0) * 100) / 100,
      scripts,
    };

    this.buffer.addLoafRecord(loafRecord);
  }
}
