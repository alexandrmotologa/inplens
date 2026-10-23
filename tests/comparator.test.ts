import { describe, it, expect } from 'vitest';
import { compareSessions, generateComparisonMarkdown } from '../src/export/comparator';
import { DiagnosticSessionExport } from '../src/export/session_exporter';

describe('A/B Session Comparator', () => {
  const baselineSession: DiagnosticSessionExport = {
    version: '1.0.0',
    exportedAt: '2026-10-20T10:00:00Z',
    url: 'http://localhost:3000',
    userAgent: 'test-agent',
    stats: {
      currentINP: 450,
      currentCategory: 'needs-improvement',
      interactionCount: 20,
      p50: 120,
      p75: 280,
      p90: 410,
      p95: 440,
      p99: 450,
      max: 450,
    },
    interactions: [],
    reflows: [{ id: 'r1', timestamp: 1, property: 'offsetWidth', triggerWrite: 'style', callerStack: '', durationEstimateMs: 8 }],
    loafs: [{ id: 'l1', startTime: 1, duration: 120, blockingDuration: 70, renderStart: 100, styleAndLayoutStart: 90, scripts: [] }],
  };

  const currentSession: DiagnosticSessionExport = {
    version: '1.0.0',
    exportedAt: '2026-10-23T10:00:00Z',
    url: 'http://localhost:3000',
    userAgent: 'test-agent',
    stats: {
      currentINP: 140, // 450 -> 140 = -310ms (-68.9%)
      currentCategory: 'good',
      interactionCount: 25,
      p50: 40,
      p75: 90,
      p90: 125,
      p95: 135,
      p99: 140,
      max: 140,
    },
    interactions: [],
    reflows: [], // 1 -> 0
    loafs: [],   // 1 -> 0
  };

  it('computes accurate deltas and confirms performance improvement', () => {
    const comparison = compareSessions(baselineSession, currentSession);

    expect(comparison.overallImprovement).toBe(true);
    expect(comparison.summary).toContain('INP improved by 310ms (68.9% reduction)');

    const inpDiff = comparison.metricDiffs.find((m) => m.metric === 'INP (Canonical)');
    expect(inpDiff?.delta).toBe(-310);
    expect(inpDiff?.improved).toBe(true);

    const reflowDiff = comparison.metricDiffs.find((m) => m.metric === 'Layout Reflows');
    expect(reflowDiff?.delta).toBe(-1);
    expect(reflowDiff?.improved).toBe(true);
  });

  it('formats clean Markdown comparison table', () => {
    const comparison = compareSessions(baselineSession, currentSession);
    const md = generateComparisonMarkdown(comparison);

    expect(md).toContain('# INPLens A/B Benchmark Comparison');
    expect(md).toContain('INP (Canonical)');
    expect(md).toContain('IMPROVED');
    expect(md).toContain('-310 (-68.9%)');
  });
});
