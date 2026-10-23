import { BudgetEvaluationResult, BudgetViolation, INPBudgetConfig, INPStats, LoafRecord, ReflowIncident } from '../core/types';

export const DEFAULT_BUDGET: Required<INPBudgetConfig> = {
  maxInpMs: 200,
  maxP95Ms: 150,
  maxP75Ms: 100,
  maxReflows: 0,
  maxLoafFrames: 0,
};

/**
 * Evaluates recorded metrics against configured performance budgets.
 */
export function evaluateBudgets(
  stats: INPStats,
  reflows: ReflowIncident[] = [],
  loafs: LoafRecord[] = [],
  customBudget?: INPBudgetConfig
): BudgetEvaluationResult {
  const budget: Required<INPBudgetConfig> = {
    ...DEFAULT_BUDGET,
    ...customBudget,
  };

  const violations: BudgetViolation[] = [];

  // Check 1: Canonical INP
  if (stats.currentINP > budget.maxInpMs) {
    violations.push({
      metric: 'Canonical INP',
      actual: stats.currentINP,
      threshold: budget.maxInpMs,
      severity: 'error',
      message: `INP of ${stats.currentINP}ms exceeds budget limit of ${budget.maxInpMs}ms.`,
    });
  }

  // Check 2: p95 Spike
  if (stats.p95 > budget.maxP95Ms) {
    violations.push({
      metric: 'p95 Interaction Latency',
      actual: stats.p95,
      threshold: budget.maxP95Ms,
      severity: 'warning',
      message: `p95 latency of ${stats.p95}ms exceeds budget limit of ${budget.maxP95Ms}ms.`,
    });
  }

  // Check 3: p75 Latency
  if (stats.p75 > budget.maxP75Ms) {
    violations.push({
      metric: 'p75 Latency',
      actual: stats.p75,
      threshold: budget.maxP75Ms,
      severity: 'warning',
      message: `p75 latency of ${stats.p75}ms exceeds budget limit of ${budget.maxP75Ms}ms.`,
    });
  }

  // Check 4: Layout Reflows
  if (reflows.length > budget.maxReflows) {
    violations.push({
      metric: 'Forced Layout Reflows',
      actual: reflows.length,
      threshold: budget.maxReflows,
      severity: 'error',
      message: `Detected ${reflows.length} forced synchronous layout thrashing incident(s). Allowed: ${budget.maxReflows}.`,
    });
  }

  // Check 5: LoAF Frames
  if (loafs.length > budget.maxLoafFrames) {
    violations.push({
      metric: 'Long Animation Frames',
      actual: loafs.length,
      threshold: budget.maxLoafFrames,
      severity: 'warning',
      message: `Detected ${loafs.length} frame(s) exceeding 50ms. Allowed: ${budget.maxLoafFrames}.`,
    });
  }

  const passed = violations.filter((v) => v.severity === 'error').length === 0;
  const summary = passed
    ? `All Core Web Vital INP performance budgets passed (${stats.currentINP}ms <= ${budget.maxInpMs}ms).`
    : `Performance budget failed with ${violations.length} violation(s). Worst INP: ${stats.currentINP}ms.`;

  return {
    passed,
    violations,
    summary,
    evaluatedAt: new Date().toISOString(),
  };
}

/**
 * Formats budget evaluation results into GitHub Actions summary or terminal Markdown.
 */
export function formatBudgetMarkdown(result: BudgetEvaluationResult): string {
  let md = `## INPLens Performance Budget Evaluation\n\n`;
  md += `**Status**: ${result.passed ? 'PASSED' : 'FAILED'}\n`;
  md += `Evaluated: ${result.evaluatedAt}\n\n`;
  md += `${result.summary}\n\n`;

  if (result.violations.length > 0) {
    md += `| Metric | Actual | Threshold | Severity | Detail |\n`;
    md += `| :--- | :--- | :--- | :--- | :--- |\n`;
    for (const v of result.violations) {
      md += `| **${v.metric}** | ${v.actual} | ${v.threshold} | ${v.severity.toUpperCase()} | ${v.message} |\n`;
    }
  }

  return md;
}
