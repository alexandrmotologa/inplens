import { describe, it, expect } from 'vitest';
import { evaluateBudgets, formatBudgetMarkdown } from '../src/ci/budget';
import { INPStats } from '../src/core/types';

describe('Performance Budgets Engine', () => {
  const goodStats: INPStats = {
    currentINP: 120,
    currentCategory: 'good',
    interactionCount: 15,
    p50: 45,
    p75: 85,
    p90: 110,
    p95: 118,
    p99: 120,
    max: 120,
  };

  it('passes when all metrics comply with budget limits', () => {
    const result = evaluateBudgets(goodStats, [], []);
    expect(result.passed).toBe(true);
    expect(result.violations.length).toBe(0);
    expect(result.summary).toContain('All Core Web Vital INP performance budgets passed');
  });

  it('detects violations when INP or reflows exceed limits', () => {
    const failingStats: INPStats = {
      ...goodStats,
      currentINP: 340, // Exceeds default 200ms
      currentCategory: 'needs-improvement',
    };

    const mockReflows = [
      {
        id: 'r1',
        timestamp: 1000,
        property: 'offsetWidth',
        triggerWrite: 'style.width',
        callerStack: '',
        durationEstimateMs: 12,
      },
    ];

    const result = evaluateBudgets(failingStats, mockReflows, []);
    expect(result.passed).toBe(false);
    expect(result.violations.length).toBe(2); // INP violation + reflow violation
    expect(result.violations[0].metric).toBe('Canonical INP');
    expect(result.violations[1].metric).toBe('Forced Layout Reflows');
  });

  it('formats Markdown summary with table of violations', () => {
    const failingStats: INPStats = {
      ...goodStats,
      currentINP: 450,
      currentCategory: 'needs-improvement',
    };

    const result = evaluateBudgets(failingStats, [], []);
    const md = formatBudgetMarkdown(result);
    expect(md).toContain('## INPLens Performance Budget Evaluation');
    expect(md).toContain('FAILED');
    expect(md).toContain('Canonical INP');
  });
});
