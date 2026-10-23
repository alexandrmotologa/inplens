import { computeBreakdown, classifyINP } from './breakdown';
import {
  INPStats,
  InteractionRecord,
  RawPerformanceEventEntry,
} from './types';

/**
 * Calculates a percentile value from a sorted array of numbers (ascending).
 */
export function calculatePercentile(sortedAsc: number[], p: number): number {
  if (sortedAsc.length === 0) return 0;
  if (sortedAsc.length === 1) return sortedAsc[0];
  const rank = (p / 100) * (sortedAsc.length - 1);
  const lower = Math.floor(rank);
  const upper = Math.ceil(rank);
  const weight = rank - lower;
  return Math.round((sortedAsc[lower] * (1 - weight) + sortedAsc[upper] * weight) * 100) / 100;
}

/**
 * Aggregates a set of raw PerformanceEventTiming entries sharing an interactionId
 * into a single unified InteractionRecord.
 */
export function aggregateInteractionEntries(
  interactionId: number,
  entries: RawPerformanceEventEntry[]
): InteractionRecord {
  if (entries.length === 0) {
    throw new Error('Cannot aggregate empty event entries array');
  }

  // The interaction's total latency is defined as the maximum duration among its constituent events
  let worstEntry = entries[0];
  for (let i = 1; i < entries.length; i++) {
    if (entries[i].duration > worstEntry.duration) {
      worstEntry = entries[i];
    }
  }

  const breakdown = computeBreakdown(worstEntry);
  const primaryType = worstEntry.name || entries[0].name || 'interaction';
  const target = worstEntry.target || entries[0].target || 'unknown';
  const targetTagName = worstEntry.targetTagName || entries[0].targetTagName || '';
  const timestamp = Math.min(...entries.map((e) => e.startTime));
  const reactComponents = worstEntry.reactComponents || entries[0].reactComponents || [];
  const breadcrumbs = worstEntry.breadcrumbs || entries[0].breadcrumbs || [];

  return {
    id: `interaction-${interactionId}-${Math.round(timestamp)}`,
    interactionId,
    type: primaryType,
    target,
    targetTagName,
    timestamp,
    breakdown,
    category: classifyINP(breakdown.duration),
    entries: [...entries],
    loafEntries: [],
    layoutThrashingCount: 0,
    reflowIncidents: [],
    reactComponents,
    breadcrumbs,
  };
}

/**
 * Computes canonical INP and distribution statistics according to Google Web Vitals specification:
 * - <= 50 interactions: INP is the worst interaction (maximum duration)
 * - > 50 interactions: 1 outlier is discarded per 50 interactions (98th percentile)
 */
export function computeINPStats(interactions: InteractionRecord[]): INPStats {
  if (interactions.length === 0) {
    return {
      currentINP: 0,
      currentCategory: 'good',
      interactionCount: 0,
      p50: 0,
      p75: 0,
      p90: 0,
      p95: 0,
      p99: 0,
      max: 0,
    };
  }

  // Sort interactions descending by duration to find worst and outliers
  const sortedDesc = [...interactions].sort(
    (a, b) => b.breakdown.duration - a.breakdown.duration
  );
  const sortedAscDurations = [...interactions]
    .map((i) => i.breakdown.duration)
    .sort((a, b) => a - b);

  // Web Vitals spec INP calculation
  // Discard 1 worst interaction per 50 interactions
  const outlierOffset = Math.min(
    sortedDesc.length - 1,
    Math.floor(sortedDesc.length / 50)
  );
  const inpInteraction = sortedDesc[outlierOffset];
  const currentINP = inpInteraction.breakdown.duration;

  return {
    currentINP,
    currentCategory: classifyINP(currentINP),
    interactionCount: interactions.length,
    p50: calculatePercentile(sortedAscDurations, 50),
    p75: calculatePercentile(sortedAscDurations, 75),
    p90: calculatePercentile(sortedAscDurations, 90),
    p95: calculatePercentile(sortedAscDurations, 95),
    p99: calculatePercentile(sortedAscDurations, 99),
    max: sortedDesc[0].breakdown.duration,
    worstInteraction: sortedDesc[0],
  };
}
