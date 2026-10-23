import { LoafRecord, LoafScriptRecord, LoafInvokerType } from '../core/types';

export interface PerformanceScriptTimingLike {
  invoker?: string;
  invokerType?: string;
  sourceURL?: string;
  sourceFunctionName?: string;
  sourceCharPosition?: number;
  startTime?: number;
  duration?: number;
  pauseDuration?: number;
  forcedStyleAndLayoutDuration?: number;
}

export interface PerformanceLongAnimationFrameTimingLike extends PerformanceEntry {
  renderStart?: number;
  styleAndLayoutStart?: number;
  blockingDuration?: number;
  firstUIEventTimestamp?: number;
  scripts?: PerformanceScriptTimingLike[];
}

export type { LoafRecord, LoafScriptRecord, LoafInvokerType };
