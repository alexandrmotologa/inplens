# Long Animation Frames (LoAF) API Guide

Chromium 123 introduced the Long Animation Frames API (`long-animation-frame`), superseding the older Long Tasks API.

---

## 1. Why Long Tasks Was Insufficient for INP

The legacy Long Tasks API reported any task that executed on the main thread for longer than 50ms. However, it had several limitations:
1. **No Script Attribution**: It reported the container context (`window`, `iframe`), but could not identify the specific JavaScript function or source file.
2. **Missing Render Phase**: It only measured task execution time, ignoring subsequent style recalculation, layout, and paint delays.
3. **No Invoker Classification**: Developers could not distinguish whether the stall originated from a user click listener, a timer, or a promise resolution.

---

## 2. LoAF API Data Model

A `long-animation-frame` entry provides detailed timing breakdown for frames exceeding 50ms:

```typescript
interface PerformanceLongAnimationFrameTiming extends PerformanceEntry {
  renderStart: DOMHighResTimeStamp;
  styleAndLayoutStart: DOMHighResTimeStamp;
  blockingDuration: DOMHighResTimeStamp;
  firstUIEventTimestamp: DOMHighResTimeStamp;
  scripts: PerformanceScriptTiming[];
}
```

### Script Execution Entries
The `scripts` property contains individual scripts that executed during the frame:
- `sourceURL`: Full URL of the script.
- `sourceFunctionName`: Name of the function executing on the main thread.
- `sourceCharPosition`: Character offset in the bundle, aiding source map correlation.
- `invokerType`: The caller classification:
  - `user-callback`: Callback registered via `requestAnimationFrame` or `requestIdleCallback`.
  - `event-listener`: DOM event listener such as `click` or `keydown`.
  - `promise-resolve`: Microtask promise handler (`.then()` or async function resumption).
  - `timer`: Callback passed to `setTimeout` or `setInterval`.
  - `classic-script` / `module-script`: Top-level script evaluation during page load.
- `duration`: Execution time of the script.
- `forcedStyleAndLayoutDuration`: Time spent forcing synchronous layout inside the script.

---

## 3. How INPLens Correlates LoAF with User Interactions

User interactions recorded via the Event Timing API have a `startTime` and a `duration`. When an interaction experiences a high Processing Time, INPLens looks for LoAF records whose execution window overlaps:

```
Interaction Window:     [ startTime -------------- endTime ]
LoAF Frame:          [ startTime ----------------------------- endTime ]
  ├── Script 1:           [ handleClick() 120ms ]  <-- Attributed Culprit!
  └── Layout:                                   [ style/layout 25ms ]
```

When an overlapping frame is identified, INPLens extracts the primary culprit script, its duration, and the function name. This links a high INP score directly to the offending source line.
