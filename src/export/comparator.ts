import { DiagnosticSessionExport } from './session_exporter';
import { SessionComparisonResult, SessionMetricDiff } from '../core/types';

function computeMetricDiff(metric: string, baselineVal: number, currentVal: number): SessionMetricDiff {
  const delta = Math.round((currentVal - baselineVal) * 100) / 100;
  const deltaPercent = baselineVal > 0 ? Math.round(((currentVal - baselineVal) / baselineVal) * 1000) / 10 : 0;
  // For latency and reflows, lower is better
  const improved = delta < 0;

  return {
    metric,
    baseline: baselineVal,
    current: currentVal,
    delta,
    deltaPercent,
    improved,
  };
}

/**
 * Compares two diagnostic sessions (Baseline vs Current) to measure performance gains or regressions.
 */
export function compareSessions(
  baseline: DiagnosticSessionExport,
  current: DiagnosticSessionExport
): SessionComparisonResult {
  const metricDiffs: SessionMetricDiff[] = [
    computeMetricDiff('INP (Canonical)', baseline.stats.currentINP, current.stats.currentINP),
    computeMetricDiff('p75 Target', baseline.stats.p75, current.stats.p75),
    computeMetricDiff('p95 Spike', baseline.stats.p95, current.stats.p95),
    computeMetricDiff('p50 Median', baseline.stats.p50, current.stats.p50),
    computeMetricDiff('Max Latency', baseline.stats.max, current.stats.max),
    computeMetricDiff('Layout Reflows', baseline.reflows.length, current.reflows.length),
    computeMetricDiff('Long Animation Frames', baseline.loafs.length, current.loafs.length),
  ];

  const inpDiff = metricDiffs[0];
  const overallImprovement = inpDiff.delta <= 0;

  const summary = overallImprovement
    ? `INP improved by ${Math.abs(inpDiff.delta)}ms (${Math.abs(inpDiff.deltaPercent)}% reduction).`
    : `INP regressed by +${inpDiff.delta}ms (+${inpDiff.deltaPercent}% increase).`;

  return {
    baselineTimestamp: baseline.exportedAt,
    currentTimestamp: current.exportedAt,
    metricDiffs,
    overallImprovement,
    summary,
  };
}

/**
 * Generates a clean Markdown diff table comparing two sessions.
 */
export function generateComparisonMarkdown(comparison: SessionComparisonResult): string {
  let md = `# INPLens A/B Benchmark Comparison\n\n`;
  md += `**Result**: ${comparison.summary}\n`;
  md += `Baseline Session: ${comparison.baselineTimestamp}\n`;
  md += `Current Session: ${comparison.currentTimestamp}\n\n`;

  md += `| Metric | Baseline | Current | Delta | Status |\n`;
  md += `| :--- | :--- | :--- | :--- | :--- |\n`;

  for (const diff of comparison.metricDiffs) {
    const deltaStr = diff.delta > 0 ? `+${diff.delta}` : `${diff.delta}`;
    const sign = diff.deltaPercent > 0 ? `+${diff.deltaPercent}%` : `${diff.deltaPercent}%`;
    const status = diff.delta === 0 ? 'Unchanged' : diff.improved ? 'IMPROVED' : 'REGRESSED';
    md += `| **${diff.metric}** | ${diff.baseline} | ${diff.current} | ${deltaStr} (${sign}) | ${status} |\n`;
  }

  return md;
}
