import { InteractionBuffer } from '../core/buffer';
import { diagnoseAggregateStats } from '../core/rules';
import { INPStats, InteractionRecord, LoafRecord, ReflowIncident } from '../core/types';

export interface DiagnosticSessionExport {
  version: string;
  exportedAt: string;
  url: string;
  userAgent: string;
  stats: INPStats;
  interactions: InteractionRecord[];
  reflows: ReflowIncident[];
  loafs: LoafRecord[];
}

/**
 * Creates a complete JSON diagnostic session payload.
 */
export function exportSessionData(buffer: InteractionBuffer): DiagnosticSessionExport {
  return {
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    url: typeof window !== 'undefined' ? window.location.href : '',
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
    stats: buffer.getStats(),
    interactions: buffer.getInteractions(),
    reflows: buffer.getReflows(),
    loafs: buffer.getLoafRecords(),
  };
}

/**
 * Generates a humanized Markdown audit report from session diagnostic data.
 */
export function generateMarkdownReport(session: DiagnosticSessionExport): string {
  const { stats, reflows, loafs, exportedAt, url } = session;
  const advices = diagnoseAggregateStats(stats, stats.worstInteraction);

  let md = `# INPLens Diagnostic Audit Report\n\n`;
  md += `Exported: ${exportedAt}\n`;
  md += `Target URL: ${url || 'N/A'}\n\n`;

  md += `## 1. Core Web Vitals INP Summary\n\n`;
  md += `| Metric | Value | Rating |\n`;
  md += `| :--- | :--- | :--- |\n`;
  md += `| **Current INP** | **${stats.currentINP}ms** | **${stats.currentCategory.toUpperCase()}** |\n`;
  md += `| p50 (Median) | ${stats.p50}ms | ${stats.p50 <= 200 ? 'Good' : 'Needs Work'} |\n`;
  md += `| p75 | ${stats.p75}ms | ${stats.p75 <= 200 ? 'Good' : 'Needs Work'} |\n`;
  md += `| p90 | ${stats.p90}ms | ${stats.p90 <= 200 ? 'Good' : 'Needs Work'} |\n`;
  md += `| p95 | ${stats.p95}ms | ${stats.p95 <= 200 ? 'Good' : 'Needs Work'} |\n`;
  md += `| Max Latency | ${stats.max}ms | - |\n`;
  md += `| Recorded Interactions | ${stats.interactionCount} | - |\n\n`;

  if (stats.worstInteraction) {
    const w = stats.worstInteraction;
    md += `## 2. Worst Interaction Breakdown\n\n`;
    md += `- **Target Element**: \`${w.target}\`\n`;
    md += `- **Event Type**: \`${w.type}\`\n`;
    md += `- **Total Latency**: ${w.breakdown.duration}ms\n`;
    md += `- **Phase Decomposition**:\n`;
    md += `  - Input Delay: ${w.breakdown.inputDelay}ms (${w.breakdown.inputDelayPercent}%)\n`;
    md += `  - Processing Time: ${w.breakdown.processingDuration}ms (${w.breakdown.processingPercent}%)\n`;
    md += `  - Presentation Delay: ${w.breakdown.presentationDelay}ms (${w.breakdown.presentationPercent}%)\n\n`;
  }

  md += `## 3. Layout Thrashing Audit\n\n`;
  md += `Total forced synchronous reflow incidents: **${reflows.length}**\n\n`;
  if (reflows.length > 0) {
    md += `| Property | Trigger Write | Call Site |\n`;
    md += `| :--- | :--- | :--- |\n`;
    for (const r of reflows.slice(0, 10)) {
      const loc = r.sourceFile ? `${r.sourceFile}:${r.sourceLine}` : 'unknown';
      md += `| \`${r.property}\` | \`${r.triggerWrite}\` | \`${loc}\` |\n`;
    }
    md += `\n`;
  }

  md += `## 4. Long Animation Frames (LoAF)\n\n`;
  md += `Total frames exceeding 50ms: **${loafs.length}**\n\n`;
  if (loafs.length > 0) {
    md += `| Frame Duration | Blocking | Culprit Function | Script File |\n`;
    md += `| :--- | :--- | :--- | :--- |\n`;
    for (const l of loafs.slice(0, 10)) {
      const script = l.scripts[0];
      const fn = script?.sourceFunctionName || 'anonymous';
      const file = script?.sourceURL ? script.sourceURL.split('/').pop() : 'inline';
      md += `| ${l.duration}ms | ${l.blockingDuration}ms | \`${fn}()\` | \`${file}\` |\n`;
    }
    md += `\n`;
  }

  md += `## 5. Remediation Recommendations\n\n`;
  for (const advice of advices) {
    md += `### [${advice.severity.toUpperCase()}] ${advice.title}\n\n`;
    md += `${advice.message}\n\n`;
    if (advice.codeSnippet) {
      md += `\`\`\`typescript\n${advice.codeSnippet}\n\`\`\`\n\n`;
    }
  }

  return md;
}

/**
 * Initiates browser download of a file using a Blob URL.
 */
export function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
