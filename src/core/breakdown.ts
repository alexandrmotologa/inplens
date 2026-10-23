import { INPScoreCategory, PhaseBreakdown } from './types';

/**
 * Computes the 3-phase latency breakdown from Event Timing entry timestamps:
 * 1. Input Delay: from interaction startTime to processingStart (time in browser event queue)
 * 2. Processing Duration: from processingStart to processingEnd (JavaScript event handlers)
 * 3. Presentation Delay: from processingEnd to frame presentation (style, layout, paint, compose)
 */
export function computeBreakdown(entry: {
  startTime: number;
  duration: number;
  processingStart: number;
  processingEnd: number;
}): PhaseBreakdown {
  const startTime = entry.startTime;
  const processingStart = Math.max(startTime, entry.processingStart);
  const processingEnd = Math.max(processingStart, entry.processingEnd);
  const endTime = startTime + entry.duration;

  // Discrete latencies with non-negative guard
  const inputDelay = Math.max(0, processingStart - startTime);
  const processingDuration = Math.max(0, processingEnd - processingStart);
  const presentationDelay = Math.max(0, endTime - processingEnd);
  const total = Math.max(inputDelay + processingDuration + presentationDelay, entry.duration);

  const roundedDuration = Math.round(total * 100) / 100;
  const roundedInput = Math.round(inputDelay * 100) / 100;
  const roundedProc = Math.round(processingDuration * 100) / 100;
  const roundedPres = Math.round(presentationDelay * 100) / 100;

  const inputDelayPercent = roundedDuration > 0
    ? Math.round((roundedInput / roundedDuration) * 1000) / 10
    : 0;
  const processingPercent = roundedDuration > 0
    ? Math.round((roundedProc / roundedDuration) * 1000) / 10
    : 0;
  const presentationPercent = roundedDuration > 0
    ? Math.round((roundedPres / roundedDuration) * 1000) / 10
    : 0;

  return {
    inputDelay: roundedInput,
    processingDuration: roundedProc,
    presentationDelay: roundedPres,
    duration: roundedDuration,
    inputDelayPercent,
    processingPercent,
    presentationPercent,
  };
}

/**
 * Classifies an INP duration according to official Core Web Vitals thresholds:
 * - Good: <= 200ms
 * - Needs Improvement: 201ms - 500ms
 * - Poor: > 500ms
 */
export function classifyINP(duration: number): INPScoreCategory {
  if (duration <= 200) return 'good';
  if (duration <= 500) return 'needs-improvement';
  return 'poor';
}

/**
 * Formats a millisecond duration into a clean human-readable label.
 */
export function formatDuration(ms: number): string {
  if (ms >= 1000) {
    return `${(ms / 1000).toFixed(2)}s`;
  }
  return `${Math.round(ms)}ms`;
}
