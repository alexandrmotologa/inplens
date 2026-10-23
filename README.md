<div align="center">

<img src="docs/images/inplens_logo.png" alt="INPLens Mascot Logo" width="160" />

# INPLens

**Real-Time Core Web Vitals INP (Interaction to Next Paint) and LoAF Diagnostic Studio**

Frontend responsiveness profiler and Core Web Vitals diagnostic studio. Measures sub-millisecond interaction delays, decomposes latency into Input Delay, Processing Time, and Presentation Delay, attributes main thread blocking directly to script source lines via the Long Animation Frames (LoAF) API, and flags forced synchronous layout thrashing.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19.0-61dafb.svg)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.0-38bdf8.svg)](https://tailwindcss.com/)
[![Tests](https://img.shields.io/badge/Tests-Passing-10b981.svg)](https://vitest.dev/)

<br />

<img src="docs/images/inplens_demo.gif" alt="INPLens Diagnostic Studio Demo" width="100%" />

</div>

---

## Overview

In March 2024, Google replaced First Input Delay (FID) with **Interaction to Next Paint (INP)** as an official Core Web Vital metric. Maintaining an INP score under 200ms is difficult on modern Single Page Applications due to heavy client-side hydration, prolonged JavaScript execution, and unbatched DOM access:

1. **Opaque Multi-Phase Latency**: When a click takes 420ms, developers cannot tell at a glance whether the stall happened in the browser event queue (Input Delay), slow JavaScript callbacks (Processing Time), or next-frame rendering and composition (Presentation Delay).
2. **Missing Script Attribution**: Legacy profilers flagged generic 50ms Long Tasks without revealing the exact script file, component function, or invoker callback responsible for the frame freeze.
3. **Hidden Layout Thrashing**: Interleaved DOM reads (`offsetWidth`, `getBoundingClientRect`) and DOM writes (`style.width = ...`) force immediate, expensive style recalculations during active interaction handlers.
4. **Lab vs Field Discrepancies**: INP regressions often show up only on mid-tier mobile hardware or under CPU pressure, escaping notice on high-spec developer workstations.

INPLens addresses these issues with an in-browser diagnostic engine, a drop-in floating HUD overlay, and a full React 19 analytics studio.

---

## Key Features

- **Three-Phase Latency Decomposition**: Uses the Event Timing API (`PerformanceObserver`) to break every interaction into Input Delay (queue time), Processing Duration (JavaScript handlers), and Presentation Delay (frame render and composition).
- **Chromium LoAF Script Attribution**: Integrates Chromium 123+ `long-animation-frame` entries to pinpoint the exact script URL, function name, and character position that blocked the main thread.
- **Forced Synchronous Layout Thrashing Detector**: Instruments DOM geometry getters (`offsetWidth`, `getBoundingClientRect`, etc.) and mutation methods (`setAttribute`, `classList`) to flag read-after-write anti-patterns with caller stack traces.
- **Live DOM Visualizer & Target Highlighter**: Highlights inspected interaction elements in-page with a pulsing bounding box, latency badge, and breadcrumb hierarchy (`body > main > button#checkout`).
- **React Fiber Component Attribution**: Introspects React Fiber internals to extract component breadcrumbs (`<CheckoutModal> / <PaymentForm> / <SubmitButton>`), linking DOM clicks to JSX source components.
- **A/B Session Comparator & Benchmarking Diff**: Uploads baseline JSON sessions, calculates performance deltas ($\Delta$ INP, $\Delta$ Reflows, $\Delta$ p95), and formats Markdown comparison tables for Pull Requests.
- **Web Audio Latency Sonification**: Provides optional procedural audio feedback for interactions without external audio assets (subtle chime for $<50\text{ms}$, warning tone for $>200\text{ms}$, buzz for layout thrashing).
- **LoAF Waterfall Timeline**: Displays interactive horizontal time-scale waterfall graphs breaking down script blocks, layout, and render phases.
- **Automated Performance Budgets & CI/CD Runner**: Includes `inplens-ci` executable CLI runner that checks session metrics against `inplens.config.json` budgets and returns exit code 0 or 1.
- **Source Map Resolver**: Maps minified bundle character positions to original TypeScript source lines and filenames.
- **Synthetic Stress Fuzzer**: Provides built-in workloads (heavy CPU loops, layout thrashing, paint delay, burst click storms) for repeatable local benchmarking.
- **Zero-Dependency Floating HUD**: Embeds a non-intrusive floating pill and drawer via Shadow DOM into any development website.

---

## User Interface

<div align="center">
  <img src="docs/images/inplens-1.png" alt="Desktop Studio View (1440x900) - Scorecard, LoAF Breakdown, and Latency Fuzzer" width="49%" />
  <img src="docs/images/inplens-2.png" alt="Tablet Responsive View (820x1080) - Diagnostic Drawer and Component Hierarchy" width="49%" />
</div>

<div align="center">
  <img src="docs/images/inplens-3.png" alt="Mobile Responsive View (390x844) - Stacked Core Web Vitals HUD" width="49%" />
  <img src="docs/images/inplens-4.png" alt="A/B Benchmark Session Comparator Modal with Delta Calculations" width="49%" />
</div>

---

## Installation

### Via npm

```bash
npm install inplens
```

### Via CDN Script Tag

```html
<script src="https://unpkg.com/inplens/dist/inplens.iife.js"></script>
<script>
  window.__INPLENS_AUTO_INIT__ = true;
</script>
```

---

## Quick Start

### Basic Usage

```typescript
import { INPLens } from 'inplens';

const lens = new INPLens({
  autoInjectHud: true,       // Injects the floating diagnostic pill in the bottom-right corner
  enableLoaf: true,          // Subscribes to Chromium 123+ Long Animation Frames API
  enableReflowDetector: true // Instruments DOM geometry getters to detect layout thrashing
});

lens.start();
```

### Automated CI/CD Budget Verification

```bash
# Evaluate session data against performance budgets in GitHub Actions
node ./bin/inplens-ci.mjs ./inplens-session.json --max-inp 200 --max-reflows 0
```

```json
// inplens.config.json
{
  "budgets": {
    "maxInpMs": 200,
    "maxP95Ms": 150,
    "maxP75Ms": 100,
    "maxReflows": 0,
    "maxLoafFrames": 0
  }
}
```

### Next.js App Router Integration

```typescript
// app/layout.tsx
'use client';
import { useEffect } from 'react';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      import('inplens').then(({ INPLens }) => {
        const lens = new INPLens({ autoInjectHud: true });
        lens.start();
      });
    }
  }, []);

  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
```

---

## Latency Phase Breakdown

INPLens decomposes each interaction duration according to the following formulas:

$$\text{Input Delay} = \text{processingStart} - \text{startTime}$$

$$\text{Processing Time} = \text{processingEnd} - \text{processingStart}$$

$$\text{Presentation Delay} = (\text{startTime} + \text{duration}) - \text{processingEnd}$$

### Rating Thresholds

| Status | INP Duration | Action Required |
| :--- | :--- | :--- |
| **Good** | $\le 200\text{ms}$ | Responsiveness meets Google Core Web Vitals target |
| **Needs Improvement** | $201\text{ms} - 500\text{ms}$ | Optimize event callbacks and reduce main thread contention |
| **Poor** | $> 500\text{ms}$ | Critical stalls; implement yielding and eliminate layout thrashing |

---

## Configuration Options

```typescript
export interface INPLensOptions {
  /** Enable Long Animation Frames observer if supported. Default: true */
  enableLoaf?: boolean;
  /** Enable Layout Thrashing / Reflow interception. Default: true */
  enableReflowDetector?: boolean;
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
```

---

## Running the Web Studio Locally

```bash
# Clone the repository
git clone https://github.com/alexandrmotologa/inplens.git
cd inplens

# Install dependencies
npm install

# Run the test suite
npm test

# Build core library and start development studio
npm run build:core
npm run dev:web
```

Navigate to `http://localhost:5180` to launch the interactive diagnostic studio.

---

## Technical Documentation

- [Architecture Overview](docs/ARCHITECTURE.md)
- [LoAF API Attribution Guide](docs/LOAF_ATTRIBUTION.md)
- [Layout Thrashing Detection](docs/REFLOW_DETECTION.md)

---

## License

MIT (c) 2026 Alexandr Motologa.
