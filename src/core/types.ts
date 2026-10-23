/**
 * INPLens Core Types
 * Definitions for Event Timing, 3-Phase Latency, LoAF Attribution, Layout Thrashing,
 * React Fiber Introspection, Audio Sonification, Performance Budgets, and Session Comparison.
 */

export type INPScoreCategory = 'good' | 'needs-improvement' | 'poor';

export interface PhaseBreakdown {
  /** Input Delay: Time between user physical interaction and event handler execution start (ms) */
  inputDelay: number;
  /** Processing Duration: Execution duration of synchronous event handlers (ms) */
  processingDuration: number;
  /** Presentation Delay: Time between handler completion and the browser rendering the next frame (ms) */
  presentationDelay: number;
  /** Total interaction latency (ms) */
  duration: number;
  /** Percentage contribution of Input Delay to total duration */
  inputDelayPercent: number;
  /** Percentage contribution of Processing Duration to total duration */
  processingPercent: number;
  /** Percentage contribution of Presentation Delay to total duration */
  presentationPercent: number;
}

export interface RawPerformanceEventEntry {
  name: string;
  entryType: string;
  startTime: number;
  duration: number;
  processingStart: number;
  processingEnd: number;
  interactionId: number;
  cancelable?: boolean;
  target?: string;
  targetTagName?: string;
  reactComponents?: string[];
  breadcrumbs?: string[];
}

export type LoafInvokerType =
  | 'user-callback'
  | 'event-listener'
  | 'promise-resolve'
  | 'timer'
  | 'classic-script'
  | 'module-script'
  | 'unknown';

export interface SourceLocation {
  sourceFile: string;
  line: number;
  column: number;
  originalFunctionName?: string;
}

export interface LoafScriptRecord {
  sourceURL: string;
  sourceFunctionName: string;
  sourceCharPosition: number;
  invokerType: LoafInvokerType;
  duration: number;
  pauseDuration: number;
  forcedStyleAndLayoutDuration: number;
  resolvedLocation?: SourceLocation;
}

export interface LoafRecord {
  id: string;
  startTime: number;
  duration: number;
  blockingDuration: number;
  renderStart: number;
  styleAndLayoutStart: number;
  firstUIEventTimestamp?: number;
  scripts: LoafScriptRecord[];
}

export interface ReflowIncident {
  id: string;
  timestamp: number;
  property: string;
  triggerWrite: string;
  callerStack: string;
  sourceFile?: string;
  sourceLine?: number;
  sourceCol?: number;
  durationEstimateMs: number;
}

export interface InteractionRecord {
  id: string;
  interactionId: number;
  type: string;
  target: string;
  targetTagName: string;
  timestamp: number;
  breakdown: PhaseBreakdown;
  category: INPScoreCategory;
  entries: RawPerformanceEventEntry[];
  loafEntries: LoafRecord[];
  layoutThrashingCount: number;
  reflowIncidents: ReflowIncident[];
  reactComponents?: string[];
  breadcrumbs?: string[];
  targetElement?: Element | null;
}

export interface INPStats {
  /** The canonical INP value computed according to Web Vitals spec (ms) */
  currentINP: number;
  currentCategory: INPScoreCategory;
  interactionCount: number;
  p50: number;
  p75: number;
  p90: number;
  p95: number;
  p99: number;
  max: number;
  worstInteraction?: InteractionRecord;
}

export interface RemediationAdvice {
  id: string;
  phase: 'input' | 'processing' | 'presentation' | 'reflow';
  severity: 'critical' | 'warning' | 'info';
  title: string;
  message: string;
  codeSnippet?: string;
}

export interface INPBudgetConfig {
  maxInpMs?: number;
  maxP95Ms?: number;
  maxP75Ms?: number;
  maxReflows?: number;
  maxLoafFrames?: number;
}

export interface BudgetViolation {
  metric: string;
  actual: number;
  threshold: number;
  severity: 'error' | 'warning';
  message: string;
}

export interface BudgetEvaluationResult {
  passed: boolean;
  violations: BudgetViolation[];
  summary: string;
  evaluatedAt: string;
}

export interface AudioSonificationOptions {
  enabled: boolean;
  volume?: number; // 0.0 to 1.0
  muteGood?: boolean;
}

export interface SessionMetricDiff {
  metric: string;
  baseline: number;
  current: number;
  delta: number;
  deltaPercent: number;
  improved: boolean;
}

export interface SessionComparisonResult {
  baselineTimestamp: string;
  currentTimestamp: string;
  metricDiffs: SessionMetricDiff[];
  overallImprovement: boolean;
  summary: string;
}

export interface INPLensOptions {
  /** Enable Long Animation Frames observer if supported. Default: true */
  enableLoaf?: boolean;
  /** Enable Layout Thrashing / Reflow interception. Default: true */
  enableReflowDetector?: boolean;
  /** Enable React Fiber component tree inspection. Default: true */
  enableReactInspection?: boolean;
  /** Enable audio sonification for interactions. Default: false */
  enableAudioFeedback?: boolean;
  /** Performance budget configuration */
  budgets?: INPBudgetConfig;
  /** Maximum number of interactions stored in the ring buffer. Default: 200 */
  bufferSize?: number;
  /** Automatically inject in-page floating HUD. Default: true */
  autoInjectHud?: boolean;
  /** Threshold for minimum duration to record an event (ms). Default: 16 */
  durationThreshold?: number;
  /** Callback fired whenever a new interaction is processed */
  onInteraction?: (interaction: InteractionRecord) => void;
  /** Callback fired whenever INP stats are updated */
  onStatsUpdate?: (stats: INPStats) => void;
  /** Callback fired when layout thrashing is detected */
  onReflowDetected?: (incident: ReflowIncident) => void;
}
