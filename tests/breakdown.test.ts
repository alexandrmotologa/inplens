import { describe, it, expect } from 'vitest';
import { computeBreakdown, classifyINP, formatDuration } from '../src/core/breakdown';

describe('Breakdown Engine', () => {
  it('accurately decomposes 3-phase latency from performance timestamps', () => {
    // Simulated click event
    // startTime: 1000
    // processingStart: 1050 (50ms queue delay)
    // processingEnd: 1170 (120ms handler execution)
    // duration: 210 (presentation delay = (1000 + 210) - 1170 = 40ms)
    const breakdown = computeBreakdown({
      startTime: 1000,
      duration: 210,
      processingStart: 1050,
      processingEnd: 1170,
    });

    expect(breakdown.inputDelay).toBe(50);
    expect(breakdown.processingDuration).toBe(120);
    expect(breakdown.presentationDelay).toBe(40);
    expect(breakdown.duration).toBe(210);

    // Check percentages
    expect(breakdown.inputDelayPercent).toBeCloseTo(23.8, 1);
    expect(breakdown.processingPercent).toBeCloseTo(57.1, 1);
    expect(breakdown.presentationPercent).toBeCloseTo(19.0, 1);
  });

  it('handles zero or negative phase durations safely', () => {
    const breakdown = computeBreakdown({
      startTime: 500,
      duration: 10,
      processingStart: 500,
      processingEnd: 505,
    });

    expect(breakdown.inputDelay).toBe(0);
    expect(breakdown.processingDuration).toBe(5);
    expect(breakdown.presentationDelay).toBe(5);
    expect(breakdown.duration).toBe(10);
  });

  it('correctly classifies INP ratings against Core Web Vitals thresholds', () => {
    expect(classifyINP(50)).toBe('good');
    expect(classifyINP(200)).toBe('good');
    expect(classifyINP(201)).toBe('needs-improvement');
    expect(classifyINP(499)).toBe('needs-improvement');
    expect(classifyINP(500)).toBe('needs-improvement');
    expect(classifyINP(501)).toBe('poor');
    expect(classifyINP(1200)).toBe('poor');
  });

  it('formats duration labels appropriately', () => {
    expect(formatDuration(45.2)).toBe('45ms');
    expect(formatDuration(1250)).toBe('1.25s');
  });
});
