# INPLens Technical Architecture

INPLens is an in-browser diagnostic studio and drop-in profiler for Google's Interaction to Next Paint (INP) Core Web Vital metric. It measures user interactions, breaks down latency into three distinct phases, correlates main thread freezes to source code via Long Animation Frames (LoAF), and detects forced synchronous layout thrashing.

---

## 1. Core Data Flow and Pipelines

```
[ User Interaction ] (pointerdown, click, keydown)
         │
         ├──> [ Event Timing API Observer ]
         │       │
         │       └──> Extract timestamps (startTime, processingStart, processingEnd, duration)
         │       └──> Group events by interactionId
         │       └──> Calculate Input Delay, Processing Time, and Presentation Delay
         │
         ├──> [ Long Animation Frames (LoAF) Observer ]
         │       │
         │       └──> Capture frames > 50ms (Chromium 123+)
         │       └──> Parse scripts (URL, function name, char position, invoker type)
         │       └──> Correlate with concurrent interactionId
         │
         └──> [ Layout Thrashing Detector ]
                 │
                 └──> Monkey-patch DOM writes (style, classList, setAttribute)
                 └──> Monkey-patch geometry reads (offsetWidth, getBoundingClientRect)
                 └──> Capture call stack and estimate frame penalty
                 │
                 ▼
       [ InteractionBuffer ] (Ring Buffer, Capacity = 200)
                 │
                 ├──> [ INP Percentile Engine ] (p50, p75, p90, p95, p99, official INP)
                 ├──> [ Diagnostic Rule Engine ] (Remediation playbooks)
                 │
                 ├──> [ In-Page Floating HUD ] (Shadow DOM Overlay)
                 └──> [ React 19 Studio Dashboard ]
```

---

## 2. Ingestion Subsystems

### 2.1 Event Timing API Subsystem (`src/core/observer.ts`)
The Event Timing API tracks user interactions (`pointerdown`, `pointerup`, `click`, `keydown`, `keyup`).
INPLens subscribes via `PerformanceObserver`:
```typescript
const observer = new PerformanceObserver((entryList) => {
  for (const entry of entryList.getEntries()) {
    // Process PerformanceEventTiming entry
  }
});

observer.observe({
  type: 'event',
  buffered: true,
  durationThreshold: 16,
});
```

When multiple events share the same `interactionId` (for example, a `pointerdown`, `pointerup`, and `click` sequence), INPLens groups them and assigns the maximum duration as the canonical interaction latency, matching the official Chromium Web Vitals specification.

### 2.2 Three-Phase Latency Breakdown (`src/core/breakdown.ts`)
Each interaction duration is decomposed into three discrete non-overlapping phases:

1. **Input Delay**: The queue delay before event handlers begin executing.
   $$\text{Input Delay} = \text{processingStart} - \text{startTime}$$
   High input delay indicates that the browser main thread was saturated by background tasks or hydration when the user clicked.

2. **Processing Time**: The synchronous execution time of event listener callbacks.
   $$\text{Processing Time} = \text{processingEnd} - \text{processingStart}$$
   High processing time indicates expensive JavaScript execution in the event handler.

3. **Presentation Delay**: The delay between handler completion and the browser painting the frame on screen.
   $$\text{Presentation Delay} = (\text{startTime} + \text{duration}) - \text{processingEnd}$$
   High presentation delay indicates heavy DOM mutations, expensive style recalculations, or complex compositing.

### 2.3 Long Animation Frames (LoAF) Attribution (`src/loaf/`)
Available in Chromium 123+, the `long-animation-frame` API captures frames that exceed 50ms.
Each entry includes a `scripts` list providing:
- `sourceURL`: Full URL of the script.
- `sourceFunctionName`: Name of the executing JavaScript function.
- `sourceCharPosition`: Character position in the script bundle.
- `invokerType`: Type of caller (`user-callback`, `event-listener`, `promise-resolve`, `timer`).
- `duration`: Execution time of the script.
- `forcedStyleAndLayoutDuration`: Time spent recalculating styles inside this script.

The `frame_correlator.ts` module correlates each LoAF entry with the user interaction occurring within the same frame window, attributing main thread stalls directly to the responsible source file and function.

### 2.4 Layout Thrashing Detector (`src/dom/reflow_detector.ts`)
Forced synchronous layout occurs when JavaScript modifies the DOM (marking styles dirty) and immediately reads layout geometry properties before the browser can perform its scheduled render pass.

INPLens instruments:
- Write methods: `Element.prototype.setAttribute`, `DOMTokenList.prototype.add/remove/toggle/replace`.
- Read properties: `offsetWidth`, `offsetHeight`, `offsetTop`, `offsetLeft`, `clientWidth`, `clientHeight`, `scrollWidth`, `scrollHeight`, `getBoundingClientRect`, `getClientRects`.

When a layout getter is called while a write is pending in the current frame, INPLens generates a `ReflowIncident`, captures `new Error().stack` to extract the caller file, line, and column, and logs the estimated delay. A `requestAnimationFrame` callback resets the write flag once the frame passes.

---

## 3. Storage and Diagnostic Engine

### 3.1 Interaction Ring Buffer (`src/core/buffer.ts`)
All records are stored in a ring buffer with a default capacity of 200 items. When the capacity is reached, the oldest entries are evicted. The buffer acts as an event emitter, notifying subscribers (the HUD, React dashboard, and export utilities) whenever new interactions, LoAF entries, or reflow incidents are recorded.

### 3.2 Canonical INP and Percentile Calculation (`src/core/interaction.ts`)
The canonical INP score is computed according to Google's specification:
- For pages with 50 or fewer interactions: INP is the maximum interaction duration.
- For pages with more than 50 interactions: 1 outlier is discarded for every 50 interactions (representing the 98th percentile).

Distribution percentiles (p50, p75, p90, p95, p99) are computed using linear rank interpolation.

### 3.3 Diagnostic Rule Engine (`src/core/rules.ts`)
The rule engine analyzes interaction records and aggregate metrics to generate concrete remediation advice:
- If Input Delay dominates: Recommends breaking up long tasks, deferring non-critical work via `requestIdleCallback`, and reducing startup bundle size.
- If Processing Time dominates: Recommends offloading computation to Web Workers and yielding the main thread using `scheduler.yield()` or `setTimeout(0)`.
- If Presentation Delay dominates: Recommends reducing DOM depth, applying `content-visibility: auto`, and restricting animations to composite properties (`transform`, `opacity`).
- If Reflows are detected: Recommends batching DOM reads before DOM writes.
