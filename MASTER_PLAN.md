# INPLens: Master Implementation Plan

> **Real-Time Core Web Vitals INP (Interaction to Next Paint) and Long Animation Frame (LoAF) Diagnostic Studio**
>
> Frontend responsiveness profiler and Core Web Vitals diagnostic studio. Measures sub-millisecond interaction delays, decomposes latency into Input Delay, Processing Time, and Presentation Delay, attributes main thread blocking directly to script source lines via the Long Animation Frames (LoAF) API, and flags forced synchronous layout thrashing.

---

## 1. Project Overview and Architecture

In March 2024, Google replaced First Input Delay (FID) with **Interaction to Next Paint (INP)** as a Core Web Vital metric. Reaching a "Good" rating (<= 200ms) on modern web applications is often difficult due to heavy client-side hydration, prolonged JavaScript execution, and unbatched DOM access:
1. **Opaque Multi-Phase Latency**: When a click takes 420ms, developers cannot tell at a glance whether the stall happened in the browser event queue (Input Delay), slow JavaScript callbacks (Processing Time), or next-frame rendering and composition (Presentation Delay).
2. **Missing Script Attribution**: Older profilers flagged generic 50ms Long Tasks without revealing the exact script file, component function, or invoker callback responsible for the frame freeze.
3. **Hidden Layout Thrashing**: Interleaved DOM reads (`offsetWidth`, `getBoundingClientRect`) and DOM writes (`style.width = ...`) force immediate, expensive style recalculations during active interaction handlers.
4. **Lab vs Field Discrepancies**: INP regressions often show up only on mid-tier mobile hardware or under CPU pressure, escaping notice on high-spec developer workstations.

**INPLens** delivers an in-browser diagnostic engine, drop-in HUD overlay, and full visual diagnostics studio:
- **Interaction Breakdown Engine**: Captures user interactions via the Event Timing API, grouping by `interactionId` and decomposing duration into Input Delay, Processing Time, and Presentation Delay.
- **LoAF Script Attribution**: Subscribes to the `long-animation-frame` API (Chromium 123+) to identify the script URL, function name, character index, and invoker type for every frame that exceeds 50ms.
- **Layout Thrashing Detector**: Monkey-patches DOM geometry getters and style setters to pinpoint forced synchronous reflows with caller stack traces.
- **Diagnostic Rule Engine**: Automatically diagnoses the dominant bottleneck phase and generates targeted remediation guidance (`scheduler.yield()`, DOM batching, worker offloading).
- **Synthetic Stress Workbench**: Includes live workload triggers (heavy synchronous tasks, layout thrashing loops, paint delays, click bursts) for repeatable testing.
- **Dual-Mode Visual Studio**: Provides a lightweight floating HUD overlay for immediate in-page feedback and a React 19 analytics dashboard.

```
+-----------------------------------------------------------------------------------------+
|                                         INPLENS                                         |
+--------------------------------------------+--------------------------------------------+
                                             |
         +-----------------------------------+-----------------------------------+
         |                                                                       |
+--------v---------------------------+                  +------------------------v--------+
|    Event Timing Ingestion Engine   |                  |     LoAF Script Attribution     |
|  * PerformanceObserver ('event')   |                  |  * 'long-animation-frame' API   |
|  * interactionId Deduplication     |                  |  * Function & Script Locator    |
|  * Sub-Millisecond Timestamps      |                  |  * Invoker: Callback / Promise  |
+--------+---------------------------+                  +------------------------+--------+
         |                                                                       |
         +-----------------------------------+-----------------------------------+
                                             |
                         +-------------------v-------------------+
                         |     Three-Phase Latency Breakdown     |
                         |  1. Input Delay (Queue Delay)         |
                         |  2. Processing (Handler Duration)     |
                         |  3. Presentation (Frame Render Delay) |
                         +-------------------+-------------------+
                                             |
                         +-------------------v-------------------+
                         |     Layout Thrashing & Reflow Audit   |
                         |  * Interleaved Read/Write Tracker     |
                         |  * Geometry Property Interceptors     |
                         |  * Stack Trace Pinpointing            |
                         +-------------------+-------------------+
                                             |
                         +-------------------v-------------------+
                         |     Diagnostics & Remediation Engine  |
                         |  * Phase Bottleneck Analysis          |
                         |  * Actionable Code Suggestions        |
                         |  * JSON Trace & Audit Report Export   |
                         +-------------------+-------------------+
                                             |
                         +-------------------v-------------------+
                         |     HUD Overlay & Analytics Studio    |
                         |  * Floating In-Page Widget            |
                         |  * INP Scorecard (Good/Poor)          |
                         |  * LoAF Script Flamegraph & Waterfall |
                         |  * Interactive Stress Fuzzer          |
                         +---------------------------------------+
```

---

## 2. Directory Structure

```
inplens/
├── src/
│   ├── core/
│   │   ├── types.ts              # Core TypeScript interfaces and data models
│   │   ├── observer.ts           # Event Timing API PerformanceObserver manager
│   │   ├── interaction.ts        # Interaction aggregator (groups clicks, keypresses)
│   │   ├── breakdown.ts          # Computes Input vs Processing vs Presentation phases
│   │   ├── buffer.ts             # Ring buffer storing recent interaction history
│   │   └── rules.ts              # Automated diagnostic and remediation rule engine
│   ├── loaf/
│   │   ├── types.ts              # Long Animation Frame data structures
│   │   ├── loaf_observer.ts      # Chrome 123+ Long Animation Frames watcher
│   │   ├── script_parser.ts      # Extracts script URL, character position, invoker
│   │   └── frame_correlator.ts   # Matches LoAF entries to specific interactions
│   ├── dom/
│   │   ├── reflow_detector.ts    # Intercepts DOM getters to catch forced reflow
│   │   └── layout_rules.ts       # Triggering properties (offsetWidth, clientHeight, etc.)
│   ├── fuzzer/
│   │   ├── interaction_fuzzer.ts # Synthetic interaction stress generator
│   │   └── workloads.ts          # Workload definitions (CPU burn, thrash, paint lag)
│   ├── overlay/
│   │   ├── hud.ts                # Floating in-page badge widget
│   │   └── badge.css             # Standalone styling for overlay HUD
│   ├── export/
│   │   └── session_exporter.ts   # JSON session and Markdown audit report exporter
│   └── index.ts                  # Main client library entrypoint (window.__INPLENS__)
├── web/
│   ├── src/
│   │   ├── components/
│   │   │   ├── InpScorecard.tsx      # Real-time p75 / p95 INP gauge and thresholds
│   │   │   ├── ThreePhaseBar.tsx     # Color-coded breakdown bar chart
│   │   │   ├── LoafFlameGraph.tsx    # Visual timeline of long script executions
│   │   │   ├── InteractionTable.tsx  # Detailed list of recorded interactions
│   │   │   ├── ReflowAlertList.tsx   # Highlighted layout thrashing occurrences
│   │   │   ├── RemediationCard.tsx   # Actionable code optimization suggestions
│   │   │   └── StressPlayground.tsx  # Interactive stress testing control deck
│   │   ├── hooks/
│   │   │   └── useInpData.ts         # Hook bridging INPLens core engine to React
│   │   ├── App.tsx                   # Main studio application view
│   │   ├── index.css                 # Tailwind CSS styles
│   │   └── main.tsx                  # React 19 entrypoint
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── tests/
│   ├── breakdown.test.ts         # Unit tests for 3-phase latency calculation
│   ├── interaction.test.ts       # Aggregator and INP percentile tests
│   ├── reflow.test.ts            # Layout thrashing detector tests
│   └── correlator.test.ts        # LoAF frame correlation tests
├── docs/
│   ├── ARCHITECTURE.md           # Deep dive technical architecture
│   ├── LOAF_ATTRIBUTION.md       # Long Animation Frame specification and usage
│   └── REFLOW_DETECTION.md       # Layout thrashing mechanics and remediation
├── package.json                  # Root npm configuration and workspace scripts
├── tsconfig.json                 # Core TypeScript configuration
├── vite.config.ts                # Library and standalone bundle bundler configuration
└── README.md                     # Humanized factual documentation
```

---

## 3. Implementation Tasks and Subtasks

### Task 1: Environment Setup and Root Workspace Configuration
- [x] 1.1 Configure root `package.json` with scripts for build, dev, test, and bundle generation.
- [x] 1.2 Set up `tsconfig.json` targeting ES2022 and DOM with strict mode enabled.
- [x] 1.3 Install and configure Vitest and happy-dom for unit testing.
- [x] 1.4 Scaffold the `web/` application directory with Vite, React 19, Tailwind CSS, and Lucide icons.

### Task 2: Core Ingestion Engine (Event Timing API and 3-Phase Decomposition)
- [x] 2.1 Define strict TypeScript interfaces in `src/core/types.ts` for raw performance entries, processed interactions, phase breakdowns, and aggregated percentiles.
- [x] 2.2 Implement `src/core/breakdown.ts`:
  - Calculate Input Delay: `entry.processingStart - entry.startTime`
  - Calculate Processing Time: `entry.processingEnd - entry.processingStart`
  - Calculate Presentation Delay: `(entry.startTime + entry.duration) - entry.processingEnd`
  - Classify scores: Good (<= 200ms), Needs Improvement (201ms to 500ms), Poor (> 500ms).
- [x] 2.3 Implement `src/core/interaction.ts`:
  - Group multiple raw events sharing the same `interactionId` (or fallback synthetic ID).
  - Compute p50, p75, p90, p95, and official INP metric (worst interaction for <= 50 interactions; 98th percentile for > 50).
- [x] 2.4 Implement `src/core/buffer.ts`:
  - Thread-safe ring buffer with configurable capacity.
  - Event emitter for live subscription by UI consumers.
- [x] 2.5 Implement `src/core/observer.ts`:
  - Initialize `PerformanceObserver` listening for `event` entries.
  - Filter for relevant interactive events (`pointerdown`, `pointerup`, `click`, `keydown`, `keyup`).
  - Graceful fallback for environments lacking `durationThreshold`.

### Task 3: Chromium LoAF (Long Animation Frames) Script Attribution
- [x] 3.1 Define LoAF interfaces in `src/loaf/types.ts` mapping Chromium 123+ `long-animation-frame` structures.
- [x] 3.2 Implement `src/loaf/loaf_observer.ts`:
  - Safely register `PerformanceObserver` for `long-animation-frame` with feature detection.
  - Extract frame duration, render start, style/layout duration, and blocking duration.
- [x] 3.3 Implement `src/loaf/script_parser.ts`:
  - Parse `entry.scripts` array into clean structured records.
  - Normalize script URL, function name, character index, execution duration, and invoker type (`user-callback`, `event-listener`, `promise-resolve`, `timer`).
- [x] 3.4 Implement `src/loaf/frame_correlator.ts`:
  - Match LoAF entries with user interactions whose execution window overlaps the long frame.
  - Link culprit scripts directly to the triggering interaction.

### Task 4: Layout Thrashing and Forced Synchronous Reflow Detector
- [x] 4.1 Define trigger properties in `src/dom/layout_rules.ts` (`offsetWidth`, `clientHeight`, `getBoundingClientRect`, `getComputedStyle`, etc.).
- [x] 4.2 Implement `src/dom/reflow_detector.ts`:
  - Patch DOM geometry property getters on `Element.prototype` and `HTMLElement.prototype`.
  - Patch style mutation methods and property setters (`style.cssText`, `style.*`, `setAttribute`, `classList`).
  - Track read-after-write sequences occurring within the same animation frame.
  - Capture caller stack trace via `new Error().stack` to pinpoint file and line.
  - Expose start/stop hooks and thrashing frequency counters.

### Task 5: Diagnostic Rule Engine and Session Exporter
- [x] 5.1 Implement `src/core/rules.ts`:
  - Evaluate dominant delay phase (Input vs Processing vs Presentation).
  - Evaluate layout thrashing severity and LoAF script impact.
  - Generate concrete, actionable code remediation recommendations.
- [x] 5.2 Implement `src/export/session_exporter.ts`:
  - Export full interaction history, LoAF records, reflow alerts, and summary stats to JSON.
  - Generate formatted Markdown diagnostic audit report.

### Task 6: Synthetic Interaction Stress Fuzzer
- [x] 6.1 Implement `src/fuzzer/workloads.ts` with real workloads:
  - Heavy synchronous loop (blocks main thread for customizable milliseconds).
  - Forced layout thrashing loop (interleaved DOM reads and writes).
  - Paint and reflow delay (large DOM injection with synchronous recalculation).
  - Microtask promise chain flood.
- [x] 6.2 Implement `src/fuzzer/interaction_fuzzer.ts`:
  - Dispatches rapid automated synthetic interactions to test p95 aggregation.

### Task 7: Floating In-Page HUD Overlay
- [x] 7.1 Implement `src/overlay/hud.ts`:
  - Self-contained DOM injection with minimal performance footprint.
  - Floating pill showing current INP badge and value in milliseconds.
  - Expandable drawer with recent interactions, breakdown bars, and culprit scripts.
  - Quick action buttons to launch stress workloads or expand the studio.
- [x] 7.2 Implement `src/overlay/badge.css` with zero external dependencies.

### Task 8: Diagnostics Studio Web Application (React 19)
- [x] 8.1 Build `web/src/components/InpScorecard.tsx`:
  - Real-time gauge, status pill (Good/Needs Improvement/Poor), and percentile stats.
- [x] 8.2 Build `web/src/components/ThreePhaseBar.tsx`:
  - Interactive stacked bar comparing Input Delay, Processing Time, and Presentation Delay.
- [x] 8.3 Build `web/src/components/LoafFlameGraph.tsx`:
  - Visual timeline representing long frames and blocking script executions.
- [x] 8.4 Build `web/src/components/ReflowAlertList.tsx`:
  - List of detected layout thrashing incidents with caller stack traces.
- [x] 8.5 Build `web/src/components/InteractionTable.tsx`:
  - Filterable table of every interaction with detailed drawer inspection.
- [x] 8.6 Build `web/src/components/StressPlayground.tsx`:
  - Interactive fuzzer controls to test and trigger real INP spikes live.
- [x] 8.7 Build `web/src/components/RemediationCard.tsx`:
  - Actionable advice based on detected bottlenecks.

### Task 9: Bundling, Verification, and Testing
- [x] 9.1 Build automated unit tests in `tests/` covering breakdown, aggregation, reflow, and correlation.
- [x] 9.2 Configure Vite build targets for:
  - Library ESM/CJS build (`dist/index.js`, `dist/index.mjs`)
  - Standalone browser IIFE snippet (`dist/inplens.iife.js`)
  - Web studio build (`web/dist/`)
- [x] 9.3 Verify end-to-end functionality in a real browser session.

### Task 10: Documentation and Asset Generation
- [x] 10.1 Write humanized `README.md` and technical guides in `docs/`.
- [x] 10.2 Capture authentic UI screenshots and record animated demo GIF (`docs/images/inplens_demo.gif`).
- [x] 10.3 Publish live portfolio entry and demo assets.

### Task 11: Advanced Ergonomics & Diagnostics Suite
- [x] 11.1 Live DOM Visualizer & Target Highlighter (`src/dom/element_highlighter.ts`):
  - Pulsing highlight overlay and floating badge indicating interaction latency.
  - DOM Breadcrumbs extraction (`['body', 'main', 'section#checkout', 'button']`).
- [x] 11.2 React Fiber Component Hierarchy Introspection (`src/core/react_fiber.ts`):
  - Introspects `__reactFiber$` and `__reactInternalInstance$` to extract component breadcrumbs.
- [x] 11.3 A/B Session Comparator & Benchmarking Diff (`src/export/comparator.ts` & `SessionComparatorModal.tsx`):
  - Ingests baseline session JSON and computes deltas ($\Delta$ INP, $\Delta$ Reflows, $\Delta$ p95) and Markdown diff report.
- [x] 11.4 Web Audio API Latency Sonification (`src/audio/sonification.ts` & `AudioSettingsToggle.tsx`):
  - Procedural sound chimes for fast interactions (<50ms), warning tones (>200ms), and error buzzes for layout thrashing.
- [x] 11.5 LoAF Frame Execution Waterfall Chart (`web/src/components/LoafWaterfallChart.tsx`):
  - Horizontal time-scale timeline visualizing frame lifecycle, script blocks, layout, and render phases.
- [x] 11.6 Performance Budgets & Headless CI/CD Runner (`src/ci/budget.ts` & `bin/inplens-ci.mjs`):
  - Evaluates session data against configurable budgets, exit code 0/1, and outputs GitHub Actions Markdown summaries.
- [x] 11.7 Source Map Resolver for LoAF (`src/loaf/source_mapper.ts` & `SourceMapUploaderModal.tsx`):
  - Translates minified bundle character offsets into original TypeScript component line and column numbers.
