/**
 * Aggregates a set of raw PerformanceEventTiming entries sharing an interactionId
 * into a single unified InteractionRecord.
 */
export declare function aggregateInteractionEntries(interactionId: number, entries: RawPerformanceEventEntry[]): InteractionRecord;

export declare const audioFeedback: AudioFeedbackEngine;

export declare class AudioFeedbackEngine {
    private ctx;
    private options;
    constructor(options?: Partial<AudioSonificationOptions>);
    setOptions(options: Partial<AudioSonificationOptions>): void;
    getOptions(): AudioSonificationOptions;
    private initContext;
    /**
     * Plays procedural audio cue corresponding to interaction performance.
     */
    play(category: INPScoreCategory, hasReflow?: boolean): void;
    private playGoodChime;
    private playWarningTone;
    private playPoorAlarm;
    private playReflowBuzz;
}

export declare interface AudioSonificationOptions {
    enabled: boolean;
    volume?: number;
    muteGood?: boolean;
}

export declare interface BudgetEvaluationResult {
    passed: boolean;
    violations: BudgetViolation[];
    summary: string;
    evaluatedAt: string;
}

export declare interface BudgetViolation {
    metric: string;
    actual: number;
    threshold: number;
    severity: 'error' | 'warning';
    message: string;
}

export declare interface BufferEventPayload {
    type: BufferEventType;
    interaction?: InteractionRecord;
    stats?: INPStats;
    reflow?: ReflowIncident;
    loaf?: LoafRecord;
}

export declare type BufferEventType = 'interaction' | 'stats' | 'reflow' | 'loaf' | 'clear';

export declare type BufferListener = (event: BufferEventPayload) => void;

/**
 * Calculates a percentile value from a sorted array of numbers (ascending).
 */
export declare function calculatePercentile(sortedAsc: number[], p: number): number;

/**
 * Classifies an INP duration according to official Core Web Vitals thresholds:
 * - Good: <= 200ms
 * - Needs Improvement: 201ms - 500ms
 * - Poor: > 500ms
 */
export declare function classifyINP(duration: number): INPScoreCategory;

/**
 * Removes active element highlight overlay.
 */
export declare function clearHighlight(): void;

/**
 * Compares two diagnostic sessions (Baseline vs Current) to measure performance gains or regressions.
 */
export declare function compareSessions(baseline: DiagnosticSessionExport, current: DiagnosticSessionExport): SessionComparisonResult;

/**
 * Computes the 3-phase latency breakdown from Event Timing entry timestamps:
 * 1. Input Delay: from interaction startTime to processingStart (time in browser event queue)
 * 2. Processing Duration: from processingStart to processingEnd (JavaScript event handlers)
 * 3. Presentation Delay: from processingEnd to frame presentation (style, layout, paint, compose)
 */
export declare function computeBreakdown(entry: {
    startTime: number;
    duration: number;
    processingStart: number;
    processingEnd: number;
}): PhaseBreakdown;

/**
 * Computes canonical INP and distribution statistics according to Google Web Vitals specification:
 * - <= 50 interactions: INP is the worst interaction (maximum duration)
 * - > 50 interactions: 1 outlier is discarded per 50 interactions (98th percentile)
 */
export declare function computeINPStats(interactions: InteractionRecord[]): INPStats;

/**
 * Correlates an InteractionRecord with associated LoAF entries to identify the culprit script.
 */
export declare function correlateInteractionWithLoaf(interaction: InteractionRecord, availableLoafs?: LoafRecord[]): InteractionAttribution;

export declare const DEFAULT_BUDGET: Required<INPBudgetConfig>;

/**
 * Generates high-level diagnostic guidance based on aggregate INP statistics.
 */
export declare function diagnoseAggregateStats(stats: INPStats, worstRecord?: InteractionRecord): RemediationAdvice[];

/**
 * Analyzes an interaction record and produces actionable remediation advice
 * targeted at the dominant bottleneck phase.
 */
export declare function diagnoseInteraction(record: InteractionRecord): RemediationAdvice[];

export declare interface DiagnosticSessionExport {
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
 * Dispatches a synthetic pointer/click sequence to an element.
 */
export declare function dispatchSyntheticClick(element: HTMLElement): void;

/**
 * Evaluates recorded metrics against configured performance budgets.
 */
export declare function evaluateBudgets(stats: INPStats, reflows?: ReflowIncident[], loafs?: LoafRecord[], customBudget?: INPBudgetConfig): BudgetEvaluationResult;

/**
 * PerformanceObserver manager listening for PerformanceEventTiming entries.
 * Decomposes interactions and feeds them to the InteractionBuffer.
 */
declare class EventTimingObserver {
    private buffer;
    private observer;
    private running;
    private durationThreshold;
    private pendingEntriesByInteractionId;
    private debounceTimers;
    constructor(buffer: InteractionBuffer, options?: EventTimingObserverOptions);
    isSupported(): boolean;
    start(): boolean;
    stop(): void;
    isObserving(): boolean;
    private handlePerformanceEntry;
    private flushInteraction;
}

declare interface EventTimingObserverOptions {
    durationThreshold?: number;
    onInteractionProcessed?: (interactionId: number) => void;
}

/**
 * Executes a simulated user interaction while executing a heavy workload during the handler.
 */
export declare function executeFuzzedInteraction(target: HTMLElement, options: FuzzScenarioOptions): Promise<void>;

/**
 * Creates a complete JSON diagnostic session payload.
 */
export declare function exportSessionData(buffer: InteractionBuffer): DiagnosticSessionExport;

/**
 * Extracts a complete DOM breadcrumb hierarchy from root to the given element.
 */
export declare function extractDomBreadcrumbs(element: Element | null): string[];

/**
 * React Fiber component tree inspection utility.
 * Traverses React Fiber internals attached to DOM nodes to extract component hierarchies.
 */
/**
 * Extracts the React component hierarchy for a given DOM node.
 * Returns an array from outermost parent to immediate component, e.g. ['App', 'Dashboard', 'Button'].
 */
export declare function extractReactComponentHierarchy(element: Element | null): string[];

/**
 * Extracts the file basename from a full script URL.
 */
export declare function extractScriptBasename(url: string): string;

/**
 * Formats budget evaluation results into GitHub Actions summary or terminal Markdown.
 */
export declare function formatBudgetMarkdown(result: BudgetEvaluationResult): string;

/**
 * Formats a millisecond duration into a clean human-readable label.
 */
export declare function formatDuration(ms: number): string;

export declare interface FuzzScenarioOptions {
    workloadType: 'cpu' | 'thrash' | 'paint' | 'composite';
    durationMs?: number;
    clickBurstCount?: number;
}

/**
 * Generates a clean Markdown diff table comparing two sessions.
 */
export declare function generateComparisonMarkdown(comparison: SessionComparisonResult): string;

/**
 * Generates a humanized Markdown audit report from session diagnostic data.
 */
export declare function generateMarkdownReport(session: DiagnosticSessionExport): string;

export declare interface HighlightOptions {
    category?: INPScoreCategory;
    durationMs?: number;
    label?: string;
    autoScroll?: boolean;
}

/**
 * Highlights a target DOM element with a non-intrusive bounding box and floating label.
 */
export declare function highlightTargetElement(target: Element | string | null, options?: HighlightOptions): void;

export declare interface INPBudgetConfig {
    maxInpMs?: number;
    maxP95Ms?: number;
    maxP75Ms?: number;
    maxReflows?: number;
    maxLoafFrames?: number;
}

export declare class InpFloatingHud {
    private buffer;
    private hostEl;
    private shadowRoot;
    private isDrawerOpen;
    private unsubscribe;
    constructor(buffer: InteractionBuffer);
    mount(): void;
    unmount(): void;
    toggleDrawer(force?: boolean): void;
    private render;
}

/**
 * Main INPLens Diagnostic Controller.
 * Coordinates Event Timing observation, LoAF attribution, layout thrashing detection,
 * and the floating HUD overlay.
 */
declare class INPLens {
    readonly buffer: InteractionBuffer;
    readonly eventObserver: EventTimingObserver;
    readonly loafObserver: LoafObserver;
    readonly reflowDetector: ReflowDetector;
    readonly hud: InpFloatingHud;
    private options;
    private isRunning;
    constructor(options?: INPLensOptions);
    /**
     * Starts all diagnostic observers and mounts the HUD overlay.
     */
    start(): boolean;
    /**
     * Stops all observers and removes the HUD overlay.
     */
    stop(): void;
    getStats(): INPStats;
    getInteractions(): InteractionRecord[];
    getReflows(): ReflowIncident[];
    clear(): void;
    private setupListeners;
}
export { INPLens }
export default INPLens;

export declare interface INPLensOptions {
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

/**
 * INPLens Core Types
 * Definitions for Event Timing, 3-Phase Latency, LoAF Attribution, Layout Thrashing,
 * React Fiber Introspection, Audio Sonification, Performance Budgets, and Session Comparison.
 */
export declare type INPScoreCategory = 'good' | 'needs-improvement' | 'poor';

export declare interface INPStats {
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

export declare interface InteractionAttribution {
    interactionId: number;
    interactionDuration: number;
    culpritScript?: LoafScriptRecord;
    associatedLoaf?: LoafRecord;
    attributionConfidence: 'high' | 'medium' | 'low' | 'none';
    summary: string;
}

/**
 * Ring buffer storing recent interaction records, LoAF frame records, and reflow incidents.
 * Automatically broadcasts updates to subscribers.
 */
export declare class InteractionBuffer {
    private capacity;
    private interactions;
    private reflows;
    private loafs;
    private listeners;
    private cachedStats;
    constructor(capacity?: number);
    /**
     * Adds a new interaction or updates an existing interaction by interactionId.
     */
    addOrUpdateInteraction(record: InteractionRecord): void;
    /**
     * Adds a detected layout thrashing incident and correlates it to any active interaction.
     */
    addReflowIncident(incident: ReflowIncident): void;
    /**
     * Adds a LoAF entry and attaches it to any overlapping interaction.
     */
    addLoafRecord(loaf: LoafRecord): void;
    /**
     * Returns all stored interactions in chronological order.
     */
    getInteractions(): InteractionRecord[];
    /**
     * Returns all stored reflow incidents.
     */
    getReflows(): ReflowIncident[];
    /**
     * Returns all recorded LoAF entries.
     */
    getLoafRecords(): LoafRecord[];
    /**
     * Returns current INP statistics (cached until next interaction update).
     */
    getStats(): INPStats;
    /**
     * Clears all buffer history.
     */
    clear(): void;
    /**
     * Subscribes a listener function to buffer events.
     * Returns an unsubscribe function.
     */
    subscribe(listener: BufferListener): () => void;
    private emit;
}

export declare interface InteractionRecord {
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

export declare const LAYOUT_TRIGGER_METHODS: readonly string[];

/**
 * DOM geometry properties that trigger synchronous layout recalculation when read.
 */
export declare const LAYOUT_TRIGGER_PROPERTIES: readonly string[];

export declare type LoafInvokerType = 'user-callback' | 'event-listener' | 'promise-resolve' | 'timer' | 'classic-script' | 'module-script' | 'unknown';

declare class LoafObserver {
    private buffer;
    private observer;
    private running;
    private idCounter;
    constructor(buffer: InteractionBuffer);
    /**
     * Checks whether the current browser engine supports Long Animation Frames.
     */
    isSupported(): boolean;
    /**
     * Starts observing long-animation-frame entries.
     */
    start(): boolean;
    /**
     * Stops observing long-animation-frame entries.
     */
    stop(): void;
    isObserving(): boolean;
    private handleLoafEntry;
}

export declare interface LoafRecord {
    id: string;
    startTime: number;
    duration: number;
    blockingDuration: number;
    renderStart: number;
    styleAndLayoutStart: number;
    firstUIEventTimestamp?: number;
    scripts: LoafScriptRecord[];
}

export declare interface LoafScriptRecord {
    sourceURL: string;
    sourceFunctionName: string;
    sourceCharPosition: number;
    invokerType: LoafInvokerType;
    duration: number;
    pauseDuration: number;
    forcedStyleAndLayoutDuration: number;
    resolvedLocation?: SourceLocation;
}

/**
 * Normalizes an invokerType string to a typed union.
 */
export declare function normalizeInvokerType(rawType?: string): LoafInvokerType;

/**
 * Extracts the user-code call site from an Error stack trace,
 * filtering out internal INPLens frames.
 */
export declare function parseCallerStack(stack?: string): ParsedStackFrame;

export declare interface ParsedStackFrame {
    sourceFile: string;
    sourceLine: number;
    sourceCol: number;
    functionName: string;
}

/**
 * Parses raw PerformanceScriptTiming entries into clean LoafScriptRecord objects.
 */
export declare function parseLoafScripts(rawScripts?: PerformanceScriptTimingLike[]): LoafScriptRecord[];

export declare interface PerformanceLongAnimationFrameTimingLike extends PerformanceEntry {
    renderStart?: number;
    styleAndLayoutStart?: number;
    blockingDuration?: number;
    firstUIEventTimestamp?: number;
    scripts?: PerformanceScriptTimingLike[];
}

export declare interface PerformanceScriptTimingLike {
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

export declare interface PhaseBreakdown {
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

export declare interface RawPerformanceEventEntry {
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

export declare interface RawSourceMapV3 {
    version: number;
    sources: string[];
    names?: string[];
    mappings: string;
    file?: string;
    sourcesContent?: string[];
}

/**
 * Detects forced synchronous layout (layout thrashing) caused by interleaved DOM writes and reads.
 */
export declare class ReflowDetector {
    private buffer;
    private running;
    private hasPendingDomWrite;
    private lastWriteDescription;
    private incidentCounter;
    private rafId;
    private originalGetters;
    private originalMethods;
    private originalClassListMethods;
    private originalSetAttribute;
    constructor(buffer: InteractionBuffer);
    isSupported(): boolean;
    start(): boolean;
    stop(): void;
    isDetecting(): boolean;
    recordManualWrite(description?: string): void;
    private scheduleRafReset;
    private patchDomWrites;
    private patchDomReads;
    private handleReflowIncident;
    private restoreDomWrites;
    private restoreDomReads;
}

export declare interface ReflowIncident {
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

export declare interface RemediationAdvice {
    id: string;
    phase: 'input' | 'processing' | 'presentation' | 'reflow';
    severity: 'critical' | 'warning' | 'info';
    title: string;
    message: string;
    codeSnippet?: string;
}

/**
 * Runs a rapid burst of automated user interactions.
 */
export declare function runBurstClicks(target: HTMLElement, count?: number, intervalMs?: number): Promise<void>;

/**
 * Real synthetic workloads for testing and validating INPLens under heavy main thread contention.
 */
/**
 * Synchronously blocks the JavaScript main thread for the specified duration.
 * Directly simulates heavy computation, expensive regex, or massive JSON deserialization.
 */
export declare function runCpuBurn(durationMs: number): void;

/**
 * Triggers forced synchronous layout thrashing by interleaving DOM writes and reads.
 */
export declare function runLayoutThrash(iterations?: number): void;

/**
 * Floods the microtask queue with chained promises, delaying next paint presentation.
 */
export declare function runMicrotaskFlood(depth?: number): Promise<void>;

/**
 * Injects DOM elements with complex styles to induce presentation and paint delays.
 */
export declare function runPaintDelay(elementCount?: number): Promise<void>;

export declare interface SessionComparisonResult {
    baselineTimestamp: string;
    currentTimestamp: string;
    metricDiffs: SessionMetricDiff[];
    overallImprovement: boolean;
    summary: string;
}

export declare interface SessionMetricDiff {
    metric: string;
    baseline: number;
    current: number;
    delta: number;
    deltaPercent: number;
    improved: boolean;
}

export declare interface SourceLocation {
    sourceFile: string;
    line: number;
    column: number;
    originalFunctionName?: string;
}

export declare class SourceMapResolver {
    private registry;
    /**
     * Registers a source map payload for a given script URL.
     */
    registerMap(scriptUrl: string, mapPayload: string | RawSourceMapV3): void;
    /**
     * Resolves a bundled script URL and character position to an original source file, line, and column.
     */
    resolveLocation(scriptUrl: string, charPosition: number): SourceLocation | null;
    hasMapFor(scriptUrl: string): boolean;
    clear(): void;
}

export declare const sourceMapResolver: SourceMapResolver;

/**
 * Initiates browser download of a file using a Blob URL.
 */
export declare function triggerFileDownload(content: string, filename: string, mimeType: string): void;

export { }
