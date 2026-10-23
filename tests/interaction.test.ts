import { describe, it, expect } from 'vitest';
import {
  aggregateInteractionEntries,
  calculatePercentile,
  computeINPStats,
} from '../src/core/interaction';
import { InteractionRecord, RawPerformanceEventEntry } from '../src/core/types';

describe('Interaction Aggregator & Stats', () => {
  it('aggregates multiple event entries sharing an interactionId by choosing the worst duration', () => {
    const entries: RawPerformanceEventEntry[] = [
      {
        name: 'pointerdown',
        entryType: 'event',
        startTime: 100,
        duration: 35,
        processingStart: 105,
        processingEnd: 125,
        interactionId: 42,
        target: 'button#submit',
        targetTagName: 'button',
      },
      {
        name: 'pointerup',
        entryType: 'event',
        startTime: 150,
        duration: 20,
        processingStart: 152,
        processingEnd: 165,
        interactionId: 42,
        target: 'button#submit',
        targetTagName: 'button',
      },
      {
        name: 'click',
        entryType: 'event',
        startTime: 152,
        duration: 180, // Worst duration
        processingStart: 160,
        processingEnd: 300,
        interactionId: 42,
        target: 'button#submit',
        targetTagName: 'button',
      },
    ];

    const record = aggregateInteractionEntries(42, entries);

    expect(record.interactionId).toBe(42);
    expect(record.type).toBe('click');
    expect(record.target).toBe('button#submit');
    expect(record.breakdown.duration).toBe(180);
    expect(record.category).toBe('good');
    expect(record.entries.length).toBe(3);
  });

  it('calculates percentiles correctly on numerical arrays', () => {
    const values = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    expect(calculatePercentile(values, 50)).toBe(55);
    expect(calculatePercentile(values, 90)).toBe(91);
    expect(calculatePercentile(values, 100)).toBe(100);
    expect(calculatePercentile(values, 0)).toBe(10);
  });

  it('determines canonical INP according to Web Vitals specification (<= 50 interactions = max)', () => {
    const interactions: InteractionRecord[] = [];
    for (let i = 1; i <= 20; i++) {
      interactions.push({
        id: `int-${i}`,
        interactionId: i,
        type: 'click',
        target: 'button',
        targetTagName: 'button',
        timestamp: i * 1000,
        breakdown: {
          inputDelay: 10,
          processingDuration: i * 10,
          presentationDelay: 10,
          duration: i * 10 + 20,
          inputDelayPercent: 10,
          processingPercent: 80,
          presentationPercent: 10,
        },
        category: 'good',
        entries: [],
        loafEntries: [],
        layoutThrashingCount: 0,
        reflowIncidents: [],
      });
    }

    const stats = computeINPStats(interactions);
    // 20 interactions <= 50, so INP is worst (20 * 10 + 20 = 220)
    expect(stats.currentINP).toBe(220);
    expect(stats.currentCategory).toBe('needs-improvement');
    expect(stats.interactionCount).toBe(20);
  });

  it('discards 1 outlier per 50 interactions when count > 50', () => {
    const interactions: InteractionRecord[] = [];
    // Generate 55 interactions
    for (let i = 1; i <= 55; i++) {
      const dur = i === 55 ? 900 : i * 5; // 900 is an outlier
      interactions.push({
        id: `int-${i}`,
        interactionId: i,
        type: 'click',
        target: 'button',
        targetTagName: 'button',
        timestamp: i * 1000,
        breakdown: {
          inputDelay: 5,
          processingDuration: dur - 15,
          presentationDelay: 10,
          duration: dur,
          inputDelayPercent: 10,
          processingPercent: 80,
          presentationPercent: 10,
        },
        category: dur > 500 ? 'poor' : 'good',
        entries: [],
        loafEntries: [],
        layoutThrashingCount: 0,
        reflowIncidents: [],
      });
    }

    const stats = computeINPStats(interactions);
    // 55 interactions: Math.floor(55 / 50) = 1 outlier discarded
    // Sorted desc: 1st is 900, 2nd is 54 * 5 = 270
    expect(stats.currentINP).toBe(270);
    expect(stats.max).toBe(900);
  });
});
