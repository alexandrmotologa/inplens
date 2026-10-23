import { computeINPStats } from './interaction';
import {
  INPStats,
  InteractionRecord,
  LoafRecord,
  ReflowIncident,
} from './types';

export type BufferEventType = 'interaction' | 'stats' | 'reflow' | 'loaf' | 'clear';

export interface BufferEventPayload {
  type: BufferEventType;
  interaction?: InteractionRecord;
  stats?: INPStats;
  reflow?: ReflowIncident;
  loaf?: LoafRecord;
}

export type BufferListener = (event: BufferEventPayload) => void;

/**
 * Ring buffer storing recent interaction records, LoAF frame records, and reflow incidents.
 * Automatically broadcasts updates to subscribers.
 */
export class InteractionBuffer {
  private capacity: number;
  private interactions: InteractionRecord[] = [];
  private reflows: ReflowIncident[] = [];
  private loafs: LoafRecord[] = [];
  private listeners: Set<BufferListener> = new Set();
  private cachedStats: INPStats | null = null;

  constructor(capacity = 200) {
    this.capacity = Math.max(10, capacity);
  }

  /**
   * Adds a new interaction or updates an existing interaction by interactionId.
   */
  public addOrUpdateInteraction(record: InteractionRecord): void {
    const existingIndex = this.interactions.findIndex(
      (item) => item.interactionId === record.interactionId && item.interactionId !== 0
    );

    if (existingIndex >= 0) {
      // Merge with existing record
      const existing = this.interactions[existingIndex];
      // Keep worst duration
      if (record.breakdown.duration >= existing.breakdown.duration) {
        this.interactions[existingIndex] = {
          ...record,
          loafEntries: [...existing.loafEntries, ...record.loafEntries],
          reflowIncidents: [...existing.reflowIncidents, ...record.reflowIncidents],
          layoutThrashingCount: existing.layoutThrashingCount + record.layoutThrashingCount,
        };
      }
    } else {
      if (this.interactions.length >= this.capacity) {
        this.interactions.shift();
      }
      this.interactions.push(record);
    }

    this.cachedStats = null;
    const currentStats = this.getStats();

    this.emit({
      type: 'interaction',
      interaction: record,
      stats: currentStats,
    });
  }

  /**
   * Adds a detected layout thrashing incident and correlates it to any active interaction.
   */
  public addReflowIncident(incident: ReflowIncident): void {
    if (this.reflows.length >= this.capacity) {
      this.reflows.shift();
    }
    this.reflows.push(incident);

    // Correlate with interactions that occurred within +/- 150ms of the reflow
    for (let i = this.interactions.length - 1; i >= 0; i--) {
      const interaction = this.interactions[i];
      const start = interaction.timestamp;
      const end = start + interaction.breakdown.duration + 50;

      if (incident.timestamp >= start - 20 && incident.timestamp <= end) {
        interaction.layoutThrashingCount += 1;
        interaction.reflowIncidents.push(incident);
        break;
      }
    }

    this.emit({
      type: 'reflow',
      reflow: incident,
      stats: this.getStats(),
    });
  }

  /**
   * Adds a LoAF entry and attaches it to any overlapping interaction.
   */
  public addLoafRecord(loaf: LoafRecord): void {
    if (this.loafs.length >= this.capacity) {
      this.loafs.shift();
    }
    this.loafs.push(loaf);

    const loafStart = loaf.startTime;
    const loafEnd = loafStart + loaf.duration;

    // Attach to interactions whose duration window intersects with this long animation frame
    for (let i = this.interactions.length - 1; i >= 0; i--) {
      const interaction = this.interactions[i];
      const interactionStart = interaction.timestamp;
      const interactionEnd = interactionStart + interaction.breakdown.duration;

      // Check if intervals overlap
      const overlaps = interactionStart <= loafEnd && interactionEnd >= loafStart;
      if (overlaps) {
        // Avoid duplicate LoAF entries
        if (!interaction.loafEntries.some((l) => l.id === loaf.id)) {
          interaction.loafEntries.push(loaf);
        }
      }
    }

    this.emit({
      type: 'loaf',
      loaf,
      stats: this.getStats(),
    });
  }

  /**
   * Returns all stored interactions in chronological order.
   */
  public getInteractions(): InteractionRecord[] {
    return [...this.interactions];
  }

  /**
   * Returns all stored reflow incidents.
   */
  public getReflows(): ReflowIncident[] {
    return [...this.reflows];
  }

  /**
   * Returns all recorded LoAF entries.
   */
  public getLoafRecords(): LoafRecord[] {
    return [...this.loafs];
  }

  /**
   * Returns current INP statistics (cached until next interaction update).
   */
  public getStats(): INPStats {
    if (!this.cachedStats) {
      this.cachedStats = computeINPStats(this.interactions);
    }
    return this.cachedStats;
  }

  /**
   * Clears all buffer history.
   */
  public clear(): void {
    this.interactions = [];
    this.reflows = [];
    this.loafs = [];
    this.cachedStats = null;
    this.emit({
      type: 'clear',
      stats: this.getStats(),
    });
  }

  /**
   * Subscribes a listener function to buffer events.
   * Returns an unsubscribe function.
   */
  public subscribe(listener: BufferListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(event: BufferEventPayload): void {
    for (const listener of this.listeners) {
      try {
        listener(event);
      } catch (err) {
        console.error('[INPLens] Buffer listener threw error:', err);
      }
    }
  }
}
