import { INPStats, InteractionRecord, RemediationAdvice } from './types';

/**
 * Analyzes an interaction record and produces actionable remediation advice
 * targeted at the dominant bottleneck phase.
 */
export function diagnoseInteraction(record: InteractionRecord): RemediationAdvice[] {
  const { breakdown, layoutThrashingCount, reflowIncidents, loafEntries } = record;
  const advices: RemediationAdvice[] = [];

  // 1. Layout Thrashing check
  if (layoutThrashingCount > 0) {
    const primaryReflow = reflowIncidents[0];
    const culpritLocation = primaryReflow?.sourceFile
      ? ` in ${primaryReflow.sourceFile}:${primaryReflow.sourceLine}`
      : '';
    advices.push({
      id: `rule-reflow-${record.id}`,
      phase: 'reflow',
      severity: 'critical',
      title: 'Forced Synchronous Layout (Layout Thrashing)',
      message: `Detected ${layoutThrashingCount} forced synchronous reflow(s)${culpritLocation}. Reading '${primaryReflow?.property || 'geometry'}' immediately after modifying styles forces the browser to synchronously recalculate the entire page layout.`,
      codeSnippet: `// Anti-pattern:
element.style.width = '100px';
const h = element.offsetHeight; // Forces layout recalculation!

// Correct: Batch reads before writes
const h = element.offsetHeight;
element.style.width = '100px';`,
    });
  }

  // 2. High Processing Time (JS execution)
  if (breakdown.processingPercent >= 45 || breakdown.processingDuration > 120) {
    const loafScript = loafEntries[0]?.scripts[0];
    const functionHint = loafScript ? ` Function: '${loafScript.sourceFunctionName}()'` : '';
    advices.push({
      id: `rule-proc-${record.id}`,
      phase: 'processing',
      severity: breakdown.processingDuration > 250 ? 'critical' : 'warning',
      title: 'Heavy JavaScript Event Callback Execution',
      message: `Event handlers took ${breakdown.processingDuration}ms (${breakdown.processingPercent}% of latency).${functionHint} Synchronous JavaScript execution froze the main thread and delayed the response.`,
      codeSnippet: `// Yield main thread execution to allow the browser to paint:
async function handleInteraction() {
  prepareState();
  if ('scheduler' in window && 'yield' in (window as any).scheduler) {
    await (window as any).scheduler.yield();
  } else {
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  executeHeavyWork();
}`,
    });
  }

  // 3. High Presentation Delay (Rendering / Paint)
  if (breakdown.presentationPercent >= 40 || breakdown.presentationDelay > 100) {
    advices.push({
      id: `rule-pres-${record.id}`,
      phase: 'presentation',
      severity: breakdown.presentationDelay > 200 ? 'critical' : 'warning',
      title: 'Excessive Presentation & Paint Delay',
      message: `Frame rendering took ${breakdown.presentationDelay}ms (${breakdown.presentationPercent}% of latency) after handlers finished. This usually indicates heavy DOM mutations, complex CSS selector matching, or expensive paint effects.`,
      codeSnippet: `// Optimize rendering performance:
// 1. Offload off-screen rendering:
.heavy-container {
  content-visibility: auto;
  contain-intrinsic-size: 0 500px;
}

// 2. Restrict animations strictly to composite properties:
// Prefer 'transform' and 'opacity' over 'top', 'left', 'width', 'height'`,
    });
  }

  // 4. High Input Delay (Queue Delay)
  if (breakdown.inputDelayPercent >= 35 || breakdown.inputDelay > 80) {
    advices.push({
      id: `rule-input-${record.id}`,
      phase: 'input',
      severity: breakdown.inputDelay > 150 ? 'critical' : 'warning',
      title: 'High Input Delay (Event Queue Contention)',
      message: `The user interacted, but the browser took ${breakdown.inputDelay}ms before running the handler. The main thread was busy servicing background timers, unbatched promises, or heavy framework re-renders.`,
      codeSnippet: `// Break down long background tasks so user input is prioritized:
function scheduleNonCriticalTask(taskFn) {
  if ('requestIdleCallback' in window) {
    requestIdleCallback(() => taskFn());
  } else {
    setTimeout(taskFn, 50);
  }
}`,
    });
  }

  return advices;
}

/**
 * Generates high-level diagnostic guidance based on aggregate INP statistics.
 */
export function diagnoseAggregateStats(stats: INPStats, worstRecord?: InteractionRecord): RemediationAdvice[] {
  if (stats.interactionCount === 0 || stats.currentINP <= 200) {
    return [
      {
        id: 'rule-optimal',
        phase: 'processing',
        severity: 'info',
        title: 'INP Within Optimal Range',
        message: `Current INP is ${stats.currentINP}ms, meeting Google's Core Web Vitals threshold (<= 200ms).`,
      },
    ];
  }

  if (worstRecord) {
    return diagnoseInteraction(worstRecord);
  }

  return [];
}
