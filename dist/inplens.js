var I = Object.defineProperty;
var D = (n, e, t) => e in n ? I(n, e, { enumerable: !0, configurable: !0, writable: !0, value: t }) : n[e] = t;
var d = (n, e, t) => D(n, typeof e != "symbol" ? e + "" : e, t);
function E(n) {
  const e = n.startTime, t = Math.max(e, n.processingStart), r = Math.max(t, n.processingEnd), i = e + n.duration, s = Math.max(0, t - e), c = Math.max(0, r - t), o = Math.max(0, i - r), a = Math.max(s + c + o, n.duration), l = Math.round(a * 100) / 100, p = Math.round(s * 100) / 100, h = Math.round(c * 100) / 100, f = Math.round(o * 100) / 100, b = l > 0 ? Math.round(p / l * 1e3) / 10 : 0, u = l > 0 ? Math.round(h / l * 1e3) / 10 : 0, y = l > 0 ? Math.round(f / l * 1e3) / 10 : 0;
  return {
    inputDelay: p,
    processingDuration: h,
    presentationDelay: f,
    duration: l,
    inputDelayPercent: b,
    processingPercent: u,
    presentationPercent: y
  };
}
function v(n) {
  return n <= 200 ? "good" : n <= 500 ? "needs-improvement" : "poor";
}
function Y(n) {
  return n >= 1e3 ? `${(n / 1e3).toFixed(2)}s` : `${Math.round(n)}ms`;
}
function m(n, e) {
  if (n.length === 0) return 0;
  if (n.length === 1) return n[0];
  const t = e / 100 * (n.length - 1), r = Math.floor(t), i = Math.ceil(t), s = t - r;
  return Math.round((n[r] * (1 - s) + n[i] * s) * 100) / 100;
}
function $(n, e) {
  if (e.length === 0)
    throw new Error("Cannot aggregate empty event entries array");
  let t = e[0];
  for (let a = 1; a < e.length; a++)
    e[a].duration > t.duration && (t = e[a]);
  const r = E(t), i = t.name || e[0].name || "interaction", s = t.target || e[0].target || "unknown", c = t.targetTagName || e[0].targetTagName || "", o = Math.min(...e.map((a) => a.startTime));
  return {
    id: `interaction-${n}-${Math.round(o)}`,
    interactionId: n,
    type: i,
    target: s,
    targetTagName: c,
    timestamp: o,
    breakdown: r,
    category: v(r.duration),
    entries: [...e],
    loafEntries: [],
    layoutThrashingCount: 0,
    reflowIncidents: []
  };
}
function T(n) {
  if (n.length === 0)
    return {
      currentINP: 0,
      currentCategory: "good",
      interactionCount: 0,
      p50: 0,
      p75: 0,
      p90: 0,
      p95: 0,
      p99: 0,
      max: 0
    };
  const e = [...n].sort(
    (c, o) => o.breakdown.duration - c.breakdown.duration
  ), t = [...n].map((c) => c.breakdown.duration).sort((c, o) => c - o), r = Math.min(
    e.length - 1,
    Math.floor(e.length / 50)
  ), s = e[r].breakdown.duration;
  return {
    currentINP: s,
    currentCategory: v(s),
    interactionCount: n.length,
    p50: m(t, 50),
    p75: m(t, 75),
    p90: m(t, 90),
    p95: m(t, 95),
    p99: m(t, 99),
    max: e[0].breakdown.duration,
    worstInteraction: e[0]
  };
}
class S {
  constructor(e = 200) {
    d(this, "capacity");
    d(this, "interactions", []);
    d(this, "reflows", []);
    d(this, "loafs", []);
    d(this, "listeners", /* @__PURE__ */ new Set());
    d(this, "cachedStats", null);
    this.capacity = Math.max(10, e);
  }
  /**
   * Adds a new interaction or updates an existing interaction by interactionId.
   */
  addOrUpdateInteraction(e) {
    const t = this.interactions.findIndex(
      (i) => i.interactionId === e.interactionId && i.interactionId !== 0
    );
    if (t >= 0) {
      const i = this.interactions[t];
      e.breakdown.duration >= i.breakdown.duration && (this.interactions[t] = {
        ...e,
        loafEntries: [...i.loafEntries, ...e.loafEntries],
        reflowIncidents: [...i.reflowIncidents, ...e.reflowIncidents],
        layoutThrashingCount: i.layoutThrashingCount + e.layoutThrashingCount
      });
    } else
      this.interactions.length >= this.capacity && this.interactions.shift(), this.interactions.push(e);
    this.cachedStats = null;
    const r = this.getStats();
    this.emit({
      type: "interaction",
      interaction: e,
      stats: r
    });
  }
  /**
   * Adds a detected layout thrashing incident and correlates it to any active interaction.
   */
  addReflowIncident(e) {
    this.reflows.length >= this.capacity && this.reflows.shift(), this.reflows.push(e);
    for (let t = this.interactions.length - 1; t >= 0; t--) {
      const r = this.interactions[t], i = r.timestamp, s = i + r.breakdown.duration + 50;
      if (e.timestamp >= i - 20 && e.timestamp <= s) {
        r.layoutThrashingCount += 1, r.reflowIncidents.push(e);
        break;
      }
    }
    this.emit({
      type: "reflow",
      reflow: e,
      stats: this.getStats()
    });
  }
  /**
   * Adds a LoAF entry and attaches it to any overlapping interaction.
   */
  addLoafRecord(e) {
    this.loafs.length >= this.capacity && this.loafs.shift(), this.loafs.push(e);
    const t = e.startTime, r = t + e.duration;
    for (let i = this.interactions.length - 1; i >= 0; i--) {
      const s = this.interactions[i], c = s.timestamp, o = c + s.breakdown.duration;
      c <= r && o >= t && (s.loafEntries.some((l) => l.id === e.id) || s.loafEntries.push(e));
    }
    this.emit({
      type: "loaf",
      loaf: e,
      stats: this.getStats()
    });
  }
  /**
   * Returns all stored interactions in chronological order.
   */
  getInteractions() {
    return [...this.interactions];
  }
  /**
   * Returns all stored reflow incidents.
   */
  getReflows() {
    return [...this.reflows];
  }
  /**
   * Returns all recorded LoAF entries.
   */
  getLoafRecords() {
    return [...this.loafs];
  }
  /**
   * Returns current INP statistics (cached until next interaction update).
   */
  getStats() {
    return this.cachedStats || (this.cachedStats = T(this.interactions)), this.cachedStats;
  }
  /**
   * Clears all buffer history.
   */
  clear() {
    this.interactions = [], this.reflows = [], this.loafs = [], this.cachedStats = null, this.emit({
      type: "clear",
      stats: this.getStats()
    });
  }
  /**
   * Subscribes a listener function to buffer events.
   * Returns an unsubscribe function.
   */
  subscribe(e) {
    return this.listeners.add(e), () => {
      this.listeners.delete(e);
    };
  }
  emit(e) {
    for (const t of this.listeners)
      try {
        t(e);
      } catch (r) {
        console.error("[INPLens] Buffer listener threw error:", r);
      }
  }
}
function P(n) {
  if (!n) return "unknown";
  if (!(n instanceof Element)) return "window";
  const e = [n.tagName.toLowerCase()];
  if (n.id)
    e.push(`#${n.id}`);
  else if (n.className && typeof n.className == "string") {
    const i = n.className.trim().split(/\s+/).filter((s) => s && !s.startsWith("inplens-")).slice(0, 2);
    i.length > 0 && e.push(`.${i.join(".")}`);
  }
  const t = n.getAttribute("type");
  t && e.push(`[type="${t}"]`);
  const r = n.getAttribute("role");
  return r && !n.id && e.push(`[role="${r}"]`), e.join("");
}
class C {
  constructor(e, t = {}) {
    d(this, "buffer");
    d(this, "observer", null);
    d(this, "running", !1);
    d(this, "durationThreshold");
    d(this, "pendingEntriesByInteractionId", /* @__PURE__ */ new Map());
    d(this, "debounceTimers", /* @__PURE__ */ new Map());
    this.buffer = e, this.durationThreshold = t.durationThreshold ?? 16;
  }
  isSupported() {
    return typeof window < "u" && typeof PerformanceObserver < "u" && Array.isArray(PerformanceObserver.supportedEntryTypes) && PerformanceObserver.supportedEntryTypes.includes("event");
  }
  start() {
    if (this.running || !this.isSupported()) return !1;
    try {
      this.observer = new PerformanceObserver((e) => {
        const t = e.getEntries();
        for (const r of t)
          this.handlePerformanceEntry(r);
      });
      try {
        this.observer.observe({
          type: "event",
          buffered: !0,
          durationThreshold: this.durationThreshold
        });
      } catch {
        this.observer.observe({
          type: "event",
          buffered: !0
        });
      }
      return this.running = !0, !0;
    } catch (e) {
      return console.warn("[INPLens] Failed to initialize PerformanceObserver for event timing:", e), !1;
    }
  }
  stop() {
    if (this.running) {
      this.observer && (this.observer.disconnect(), this.observer = null);
      for (const [e, t] of this.debounceTimers.entries())
        clearTimeout(t), this.flushInteraction(e);
      this.debounceTimers.clear(), this.pendingEntriesByInteractionId.clear(), this.running = !1;
    }
  }
  isObserving() {
    return this.running;
  }
  handlePerformanceEntry(e) {
    if (!(/* @__PURE__ */ new Set([
      "pointerdown",
      "pointerup",
      "click",
      "keydown",
      "keyup",
      "touchstart",
      "touchend"
    ])).has(e.name))
      return;
    const r = e.target, i = P(r), s = r ? r.tagName.toLowerCase() : "", c = {
      name: e.name,
      entryType: e.entryType,
      startTime: e.startTime,
      duration: e.duration,
      processingStart: e.processingStart,
      processingEnd: e.processingEnd,
      interactionId: e.interactionId || 0,
      cancelable: e.cancelable,
      target: i,
      targetTagName: s
    }, o = c.interactionId > 0 ? c.interactionId : Math.floor(c.startTime / 50) + 1e6, a = this.pendingEntriesByInteractionId.get(o) || [];
    a.push(c), this.pendingEntriesByInteractionId.set(o, a), this.debounceTimers.has(o) && clearTimeout(this.debounceTimers.get(o));
    const l = setTimeout(() => {
      this.flushInteraction(o), this.debounceTimers.delete(o);
    }, 60);
    this.debounceTimers.set(o, l);
  }
  flushInteraction(e) {
    const t = this.pendingEntriesByInteractionId.get(e);
    if (!t || t.length === 0) return;
    this.pendingEntriesByInteractionId.delete(e);
    const r = $(e, t);
    this.buffer.addOrUpdateInteraction(r);
  }
}
function J(n) {
  if (!n) return "inline-script";
  try {
    const r = new URL(n, "http://localhost").pathname.split("/").filter(Boolean);
    return r.length > 0 ? r[r.length - 1] : n;
  } catch {
    const e = n.match(/([^/?#]+)(?:[?#].*)?$/);
    return e ? e[1] : n;
  }
}
function L(n) {
  if (!n) return "unknown";
  const e = n.toLowerCase();
  return e.includes("user-callback") || e.includes("callback") ? "user-callback" : e.includes("event-listener") || e.includes("listener") ? "event-listener" : e.includes("promise") ? "promise-resolve" : e.includes("timer") || e.includes("settimeout") || e.includes("setinterval") ? "timer" : e.includes("module") ? "module-script" : e.includes("classic") ? "classic-script" : "unknown";
}
function R(n) {
  return !n || !Array.isArray(n) || n.length === 0 ? [] : n.map((t) => {
    const r = t.sourceURL || "", i = t.sourceFunctionName && t.sourceFunctionName.trim() !== "" ? t.sourceFunctionName.trim() : t.invoker || "anonymous", s = typeof t.sourceCharPosition == "number" ? t.sourceCharPosition : -1, c = Math.round((t.duration || 0) * 100) / 100, o = Math.round((t.pauseDuration || 0) * 100) / 100, a = Math.round((t.forcedStyleAndLayoutDuration || 0) * 100) / 100, l = L(t.invokerType || t.invoker);
    return {
      sourceURL: r,
      sourceFunctionName: i,
      sourceCharPosition: s,
      invokerType: l,
      duration: c,
      pauseDuration: o,
      forcedStyleAndLayoutDuration: a
    };
  }).sort((t, r) => r.duration - t.duration);
}
class M {
  constructor(e) {
    d(this, "buffer");
    d(this, "observer", null);
    d(this, "running", !1);
    d(this, "idCounter", 0);
    this.buffer = e;
  }
  /**
   * Checks whether the current browser engine supports Long Animation Frames.
   */
  isSupported() {
    return typeof window < "u" && typeof PerformanceObserver < "u" && Array.isArray(PerformanceObserver.supportedEntryTypes) && PerformanceObserver.supportedEntryTypes.includes("long-animation-frame");
  }
  /**
   * Starts observing long-animation-frame entries.
   */
  start() {
    if (this.running || !this.isSupported())
      return !1;
    try {
      return this.observer = new PerformanceObserver((e) => {
        const t = e.getEntries();
        for (const r of t)
          this.handleLoafEntry(r);
      }), this.observer.observe({
        type: "long-animation-frame",
        buffered: !0
      }), this.running = !0, !0;
    } catch (e) {
      return console.warn("[INPLens] Failed to initialize PerformanceObserver for long-animation-frame:", e), !1;
    }
  }
  /**
   * Stops observing long-animation-frame entries.
   */
  stop() {
    this.running && (this.observer && (this.observer.disconnect(), this.observer = null), this.running = !1);
  }
  isObserving() {
    return this.running;
  }
  handleLoafEntry(e) {
    this.idCounter++;
    const t = R(e.scripts), r = {
      id: `loaf-${this.idCounter}-${Math.round(e.startTime)}`,
      startTime: Math.round(e.startTime * 100) / 100,
      duration: Math.round(e.duration * 100) / 100,
      blockingDuration: Math.round((e.blockingDuration || Math.max(0, e.duration - 50)) * 100) / 100,
      renderStart: Math.round((e.renderStart || 0) * 100) / 100,
      styleAndLayoutStart: Math.round((e.styleAndLayoutStart || 0) * 100) / 100,
      scripts: t
    };
    this.buffer.addLoafRecord(r);
  }
}
const N = [
  "offsetWidth",
  "offsetHeight",
  "offsetTop",
  "offsetLeft",
  "clientWidth",
  "clientHeight",
  "clientTop",
  "clientLeft",
  "scrollWidth",
  "scrollHeight",
  "scrollTop",
  "scrollLeft",
  "innerText"
], O = [
  "getBoundingClientRect",
  "getClientRects"
];
function F(n) {
  if (!n)
    return { sourceFile: "unknown", sourceLine: 0, sourceCol: 0, functionName: "anonymous" };
  const e = n.split(`
`).map((t) => t.trim());
  for (const t of e) {
    if (t.includes("reflow_detector") || t.includes("inplens") || t.startsWith("Error") || t.includes("ReflowDetector"))
      continue;
    const r = t.match(/at\s+([^\s]+)\s+\((.+):(\d+):(\d+)\)/);
    if (r)
      return {
        functionName: r[1],
        sourceFile: r[2].split("/").pop() || r[2],
        sourceLine: parseInt(r[3], 10),
        sourceCol: parseInt(r[4], 10)
      };
    const i = t.match(/at\s+(.+):(\d+):(\d+)/);
    if (i)
      return {
        functionName: "anonymous",
        sourceFile: i[1].split("/").pop() || i[1],
        sourceLine: parseInt(i[2], 10),
        sourceCol: parseInt(i[3], 10)
      };
  }
  return { sourceFile: "application.js", sourceLine: 1, sourceCol: 1, functionName: "eventHandler" };
}
class A {
  constructor(e) {
    d(this, "buffer");
    d(this, "running", !1);
    d(this, "hasPendingDomWrite", !1);
    d(this, "lastWriteDescription", "");
    d(this, "incidentCounter", 0);
    d(this, "rafId", null);
    d(this, "originalGetters", /* @__PURE__ */ new Map());
    d(this, "originalMethods", /* @__PURE__ */ new Map());
    d(this, "originalClassListMethods", /* @__PURE__ */ new Map());
    d(this, "originalSetAttribute", null);
    this.buffer = e;
  }
  isSupported() {
    return typeof window < "u" && typeof HTMLElement < "u";
  }
  start() {
    return this.running || !this.isSupported() ? !1 : (this.patchDomWrites(), this.patchDomReads(), this.scheduleRafReset(), this.running = !0, !0);
  }
  stop() {
    this.running && (this.restoreDomReads(), this.restoreDomWrites(), this.rafId !== null && typeof cancelAnimationFrame < "u" && (cancelAnimationFrame(this.rafId), this.rafId = null), this.running = !1);
  }
  isDetecting() {
    return this.running;
  }
  recordManualWrite(e = "manual-mutation") {
    this.hasPendingDomWrite = !0, this.lastWriteDescription = e;
  }
  scheduleRafReset() {
    if (typeof requestAnimationFrame > "u") return;
    const e = () => {
      this.hasPendingDomWrite = !1, this.lastWriteDescription = "", this.running && (this.rafId = requestAnimationFrame(e));
    };
    this.rafId = requestAnimationFrame(e);
  }
  patchDomWrites() {
    if (typeof Element > "u") return;
    const e = Element.prototype.setAttribute;
    this.originalSetAttribute = e;
    const t = this;
    if (Element.prototype.setAttribute = function(r, i) {
      return (r === "style" || r === "class") && (t.hasPendingDomWrite = !0, t.lastWriteDescription = `setAttribute('${r}')`), e.call(this, r, i);
    }, typeof DOMTokenList < "u") {
      const r = ["add", "remove", "toggle", "replace"];
      for (const i of r) {
        const s = DOMTokenList.prototype[i];
        typeof s == "function" && (this.originalClassListMethods.set(i, s), DOMTokenList.prototype[i] = function(...c) {
          return t.hasPendingDomWrite = !0, t.lastWriteDescription = `classList.${i}()`, s.apply(this, c);
        });
      }
    }
  }
  patchDomReads() {
    if (typeof HTMLElement > "u") return;
    const e = this;
    for (const t of N) {
      const r = Object.getOwnPropertyDescriptor(HTMLElement.prototype, t);
      r && r.get && (this.originalGetters.set(t, r), Object.defineProperty(HTMLElement.prototype, t, {
        get() {
          return e.hasPendingDomWrite && e.handleReflowIncident(t), r.get.call(this);
        },
        configurable: !0,
        enumerable: r.enumerable
      }));
    }
    for (const t of O) {
      const r = Element.prototype[t];
      typeof r == "function" && (this.originalMethods.set(t, r), Element.prototype[t] = function(...i) {
        return e.hasPendingDomWrite && e.handleReflowIncident(`${t}()`), r.apply(this, i);
      });
    }
  }
  handleReflowIncident(e) {
    this.incidentCounter++;
    const t = typeof performance < "u" ? performance.now() : Date.now(), r = new Error().stack, i = F(r), s = {
      id: `reflow-${this.incidentCounter}-${Math.round(t)}`,
      timestamp: Math.round(t * 100) / 100,
      property: e,
      triggerWrite: this.lastWriteDescription || "DOM style/class mutation",
      callerStack: r || "",
      sourceFile: i.sourceFile,
      sourceLine: i.sourceLine,
      sourceCol: i.sourceCol,
      durationEstimateMs: 8.5
      // Standard empirical penalty per forced synchronous layout
    };
    this.hasPendingDomWrite = !1, this.buffer.addReflowIncident(s);
  }
  restoreDomWrites() {
    if (this.originalSetAttribute && typeof Element < "u" && (Element.prototype.setAttribute = this.originalSetAttribute, this.originalSetAttribute = null), typeof DOMTokenList < "u") {
      for (const [e, t] of this.originalClassListMethods.entries())
        DOMTokenList.prototype[e] = t;
      this.originalClassListMethods.clear();
    }
  }
  restoreDomReads() {
    if (typeof HTMLElement < "u") {
      for (const [e, t] of this.originalGetters.entries())
        Object.defineProperty(HTMLElement.prototype, e, t);
      this.originalGetters.clear();
    }
    if (typeof Element < "u") {
      for (const [e, t] of this.originalMethods.entries())
        Element.prototype[e] = t;
      this.originalMethods.clear();
    }
  }
}
function W(n) {
  var c;
  const { breakdown: e, layoutThrashingCount: t, reflowIncidents: r, loafEntries: i } = n, s = [];
  if (t > 0) {
    const o = r[0], a = o != null && o.sourceFile ? ` in ${o.sourceFile}:${o.sourceLine}` : "";
    s.push({
      id: `rule-reflow-${n.id}`,
      phase: "reflow",
      severity: "critical",
      title: "Forced Synchronous Layout (Layout Thrashing)",
      message: `Detected ${t} forced synchronous reflow(s)${a}. Reading '${(o == null ? void 0 : o.property) || "geometry"}' immediately after modifying styles forces the browser to synchronously recalculate the entire page layout.`,
      codeSnippet: `// Anti-pattern:
element.style.width = '100px';
const h = element.offsetHeight; // Forces layout recalculation!

// Correct: Batch reads before writes
const h = element.offsetHeight;
element.style.width = '100px';`
    });
  }
  if (e.processingPercent >= 45 || e.processingDuration > 120) {
    const o = (c = i[0]) == null ? void 0 : c.scripts[0], a = o ? ` Function: '${o.sourceFunctionName}()'` : "";
    s.push({
      id: `rule-proc-${n.id}`,
      phase: "processing",
      severity: e.processingDuration > 250 ? "critical" : "warning",
      title: "Heavy JavaScript Event Callback Execution",
      message: `Event handlers took ${e.processingDuration}ms (${e.processingPercent}% of latency).${a} Synchronous JavaScript execution froze the main thread and delayed the response.`,
      codeSnippet: `// Yield main thread execution to allow the browser to paint:
async function handleInteraction() {
  prepareState();
  if ('scheduler' in window && 'yield' in (window as any).scheduler) {
    await (window as any).scheduler.yield();
  } else {
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  executeHeavyWork();
}`
    });
  }
  return (e.presentationPercent >= 40 || e.presentationDelay > 100) && s.push({
    id: `rule-pres-${n.id}`,
    phase: "presentation",
    severity: e.presentationDelay > 200 ? "critical" : "warning",
    title: "Excessive Presentation & Paint Delay",
    message: `Frame rendering took ${e.presentationDelay}ms (${e.presentationPercent}% of latency) after handlers finished. This usually indicates heavy DOM mutations, complex CSS selector matching, or expensive paint effects.`,
    codeSnippet: `// Optimize rendering performance:
// 1. Offload off-screen rendering:
.heavy-container {
  content-visibility: auto;
  contain-intrinsic-size: 0 500px;
}

// 2. Restrict animations strictly to composite properties:
// Prefer 'transform' and 'opacity' over 'top', 'left', 'width', 'height'`
  }), (e.inputDelayPercent >= 35 || e.inputDelay > 80) && s.push({
    id: `rule-input-${n.id}`,
    phase: "input",
    severity: e.inputDelay > 150 ? "critical" : "warning",
    title: "High Input Delay (Event Queue Contention)",
    message: `The user interacted, but the browser took ${e.inputDelay}ms before running the handler. The main thread was busy servicing background timers, unbatched promises, or heavy framework re-renders.`,
    codeSnippet: `// Break down long background tasks so user input is prioritized:
function scheduleNonCriticalTask(taskFn) {
  if ('requestIdleCallback' in window) {
    requestIdleCallback(() => taskFn());
  } else {
    setTimeout(taskFn, 50);
  }
}`
  }), s;
}
function B(n, e) {
  return n.interactionCount === 0 || n.currentINP <= 200 ? [
    {
      id: "rule-optimal",
      phase: "processing",
      severity: "info",
      title: "INP Within Optimal Range",
      message: `Current INP is ${n.currentINP}ms, meeting Google's Core Web Vitals threshold (<= 200ms).`
    }
  ] : e ? W(e) : [];
}
function _(n) {
  return {
    version: "1.0.0",
    exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
    url: typeof window < "u" ? window.location.href : "",
    userAgent: typeof navigator < "u" ? navigator.userAgent : "",
    stats: n.getStats(),
    interactions: n.getInteractions(),
    reflows: n.getReflows(),
    loafs: n.getLoafRecords()
  };
}
function V(n) {
  const { stats: e, reflows: t, loafs: r, exportedAt: i, url: s } = n, c = B(e, e.worstInteraction);
  let o = `# INPLens Diagnostic Audit Report

`;
  if (o += `Exported: ${i}
`, o += `Target URL: ${s || "N/A"}

`, o += `## 1. Core Web Vitals INP Summary

`, o += `| Metric | Value | Rating |
`, o += `| :--- | :--- | :--- |
`, o += `| **Current INP** | **${e.currentINP}ms** | **${e.currentCategory.toUpperCase()}** |
`, o += `| p50 (Median) | ${e.p50}ms | ${e.p50 <= 200 ? "Good" : "Needs Work"} |
`, o += `| p75 | ${e.p75}ms | ${e.p75 <= 200 ? "Good" : "Needs Work"} |
`, o += `| p90 | ${e.p90}ms | ${e.p90 <= 200 ? "Good" : "Needs Work"} |
`, o += `| p95 | ${e.p95}ms | ${e.p95 <= 200 ? "Good" : "Needs Work"} |
`, o += `| Max Latency | ${e.max}ms | - |
`, o += `| Recorded Interactions | ${e.interactionCount} | - |

`, e.worstInteraction) {
    const a = e.worstInteraction;
    o += `## 2. Worst Interaction Breakdown

`, o += `- **Target Element**: \`${a.target}\`
`, o += `- **Event Type**: \`${a.type}\`
`, o += `- **Total Latency**: ${a.breakdown.duration}ms
`, o += `- **Phase Decomposition**:
`, o += `  - Input Delay: ${a.breakdown.inputDelay}ms (${a.breakdown.inputDelayPercent}%)
`, o += `  - Processing Time: ${a.breakdown.processingDuration}ms (${a.breakdown.processingPercent}%)
`, o += `  - Presentation Delay: ${a.breakdown.presentationDelay}ms (${a.breakdown.presentationPercent}%)

`;
  }
  if (o += `## 3. Layout Thrashing Audit

`, o += `Total forced synchronous reflow incidents: **${t.length}**

`, t.length > 0) {
    o += `| Property | Trigger Write | Call Site |
`, o += `| :--- | :--- | :--- |
`;
    for (const a of t.slice(0, 10)) {
      const l = a.sourceFile ? `${a.sourceFile}:${a.sourceLine}` : "unknown";
      o += `| \`${a.property}\` | \`${a.triggerWrite}\` | \`${l}\` |
`;
    }
    o += `
`;
  }
  if (o += `## 4. Long Animation Frames (LoAF)

`, o += `Total frames exceeding 50ms: **${r.length}**

`, r.length > 0) {
    o += `| Frame Duration | Blocking | Culprit Function | Script File |
`, o += `| :--- | :--- | :--- | :--- |
`;
    for (const a of r.slice(0, 10)) {
      const l = a.scripts[0], p = (l == null ? void 0 : l.sourceFunctionName) || "anonymous", h = l != null && l.sourceURL ? l.sourceURL.split("/").pop() : "inline";
      o += `| ${a.duration}ms | ${a.blockingDuration}ms | \`${p}()\` | \`${h}\` |
`;
    }
    o += `
`;
  }
  o += `## 5. Remediation Recommendations

`;
  for (const a of c)
    o += `### [${a.severity.toUpperCase()}] ${a.title}

`, o += `${a.message}

`, a.codeSnippet && (o += `\`\`\`typescript
${a.codeSnippet}
\`\`\`

`);
  return o;
}
function U(n, e, t) {
  if (typeof window > "u" || typeof document > "u") return;
  const r = new Blob([n], { type: t }), i = URL.createObjectURL(r), s = document.createElement("a");
  s.href = i, s.download = e, document.body.appendChild(s), s.click(), document.body.removeChild(s), URL.revokeObjectURL(i);
}
function w(n) {
  const e = performance.now();
  let t = 0;
  for (; performance.now() - e < n; )
    t += Math.sqrt(Math.random() * 1e4);
  typeof window < "u" && (window.__inplens_dummy__ = t);
}
function x(n = 25) {
  if (typeof document > "u") return;
  const e = document.createElement("div");
  e.style.position = "fixed", e.style.top = "-9999px", e.style.left = "-9999px", e.style.width = "200px", e.style.height = "200px";
  const t = [];
  for (let r = 0; r < 8; r++) {
    const i = document.createElement("div");
    i.textContent = `Thrash Child ${r}`, e.appendChild(i), t.push(i);
  }
  document.body.appendChild(e);
  try {
    for (let r = 0; r < n; r++)
      for (const i of t) {
        i.style.width = `${100 + r % 20}px`, i.style.marginTop = `${r % 5}px`;
        const s = i.offsetWidth, c = i.clientHeight, o = i.getBoundingClientRect();
        (s < 0 || c < 0 || o.width < 0) && console.log("unused");
      }
  } finally {
    document.body.removeChild(e);
  }
}
function z(n = 400) {
  return new Promise((e) => {
    if (typeof document > "u") {
      e();
      return;
    }
    const t = document.createElement("div");
    t.id = "inplens-paint-stress", t.style.position = "fixed", t.style.bottom = "10px", t.style.left = "10px", t.style.width = "300px", t.style.height = "150px", t.style.overflow = "hidden", t.style.opacity = "0.99", t.style.pointerEvents = "none";
    for (let r = 0; r < n; r++) {
      const i = document.createElement("div");
      i.style.width = "10px", i.style.height = "10px", i.style.display = "inline-block", i.style.boxShadow = "0 4px 12px rgba(0,0,0,0.5), inset 0 2px 4px rgba(255,255,255,0.2)", i.style.borderRadius = "50%", i.style.backgroundColor = `hsl(${r * 15 % 360}, 80%, 50%)`, t.appendChild(i);
    }
    document.body.appendChild(t), requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        t.parentNode && t.parentNode.removeChild(t), e();
      });
    });
  });
}
async function Q(n = 15e3) {
  let e = 0;
  function t() {
    return e++, e >= n ? Promise.resolve() : Promise.resolve().then(t);
  }
  await t();
}
const H = `
:host {
  all: initial;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  font-size: 13px;
  line-height: 1.4;
  color: #f1f5f9;
  box-sizing: border-box;
  z-index: 2147483647;
  position: fixed;
  bottom: 20px;
  right: 20px;
  user-select: none;
}
*, *::before, *::after { box-sizing: border-box; }
.hud-container { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; }
.hud-pill {
  display: flex; align-items: center; gap: 8px; background: #090d16;
  border: 1px solid rgba(255, 255, 255, 0.15); border-radius: 9999px;
  padding: 6px 14px 6px 10px; cursor: pointer;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5), 0 2px 6px rgba(0, 0, 0, 0.3);
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1); color: #f8fafc;
}
.hud-pill:hover { background: #111827; border-color: rgba(255, 255, 255, 0.3); transform: translateY(-2px); }
.hud-indicator { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
.hud-indicator.good { background-color: #10b981; box-shadow: 0 0 8px #10b981; }
.hud-indicator.needs-improvement { background-color: #f59e0b; box-shadow: 0 0 8px #f59e0b; }
.hud-indicator.poor { background-color: #ef4444; box-shadow: 0 0 8px #ef4444; }
.hud-title { font-weight: 600; font-size: 11px; color: #94a3b8; }
.hud-value { font-family: ui-monospace, SFMono-Regular, monospace; font-weight: 700; font-size: 13px; color: #ffffff; }
.hud-reflow-badge { background: rgba(239, 68, 68, 0.2); color: #fca5a5; border: 1px solid rgba(239, 68, 68, 0.4); border-radius: 4px; padding: 1px 5px; font-size: 10px; font-weight: 700; }
.hud-drawer {
  width: 340px; max-height: 480px; background: #090d16;
  border: 1px solid rgba(255, 255, 255, 0.15); border-radius: 12px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.7); display: flex; flex-direction: column;
  overflow: hidden; backdrop-filter: blur(12px); animation: hudSlideUp 0.2s ease-out;
}
@keyframes hudSlideUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
.drawer-header { padding: 10px 14px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); display: flex; align-items: center; justify-content: space-between; background: rgba(255, 255, 255, 0.02); }
.drawer-header-left { display: flex; align-items: center; gap: 8px; }
.drawer-title { font-weight: 700; font-size: 12px; color: #f8fafc; }
.drawer-badge { font-size: 10px; text-transform: uppercase; font-weight: 700; padding: 2px 6px; border-radius: 4px; }
.drawer-badge.good { background: rgba(16, 185, 129, 0.15); color: #34d399; }
.drawer-badge.needs-improvement { background: rgba(245, 158, 11, 0.15); color: #fbbf24; }
.drawer-badge.poor { background: rgba(239, 68, 68, 0.15); color: #f87171; }
.drawer-close { background: transparent; border: none; color: #64748b; cursor: pointer; padding: 2px 6px; font-size: 14px; border-radius: 4px; }
.drawer-close:hover { color: #ffffff; background: rgba(255, 255, 255, 0.1); }
.drawer-body { padding: 10px 14px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; }
.phase-breakdown { display: flex; flex-direction: column; gap: 6px; background: rgba(255, 255, 255, 0.03); padding: 8px 10px; border-radius: 6px; border: 1px solid rgba(255, 255, 255, 0.06); }
.phase-header { display: flex; justify-content: space-between; font-size: 11px; color: #94a3b8; }
.phase-bar-track { display: flex; height: 6px; border-radius: 9999px; overflow: hidden; background: rgba(255, 255, 255, 0.08); }
.phase-bar-input { background: #0284c7; }
.phase-bar-proc { background: #8b5cf6; }
.phase-bar-pres { background: #f97316; }
.phase-legend { display: flex; justify-content: space-between; font-size: 10px; margin-top: 2px; color: #94a3b8; }
.interaction-list { display: flex; flex-direction: column; gap: 4px; }
.list-heading { font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; font-weight: 600; }
.interaction-item { display: flex; align-items: center; justify-content: space-between; padding: 5px 8px; background: rgba(255, 255, 255, 0.02); border-radius: 4px; border: 1px solid rgba(255, 255, 255, 0.04); font-family: ui-monospace, SFMono-Regular, monospace; font-size: 11px; }
.item-target { color: #cbd5e1; max-width: 190px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.item-latency { font-weight: 700; }
.item-latency.good { color: #34d399; }
.item-latency.needs-improvement { color: #fbbf24; }
.item-latency.poor { color: #f87171; }
.drawer-footer { padding: 8px 14px; border-top: 1px solid rgba(255, 255, 255, 0.08); display: flex; gap: 6px; background: rgba(255, 255, 255, 0.02); }
.hud-btn { flex: 1; background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.1); color: #cbd5e1; padding: 5px; border-radius: 4px; font-size: 11px; font-weight: 500; cursor: pointer; text-align: center; }
.hud-btn:hover { background: rgba(255, 255, 255, 0.12); color: #ffffff; }
`;
class j {
  constructor(e) {
    d(this, "buffer");
    d(this, "hostEl", null);
    d(this, "shadowRoot", null);
    d(this, "isDrawerOpen", !1);
    d(this, "unsubscribe", null);
    this.buffer = e;
  }
  mount() {
    if (typeof document > "u" || this.hostEl) return;
    this.hostEl = document.createElement("div"), this.hostEl.id = "inplens-hud-host", this.shadowRoot = this.hostEl.attachShadow({ mode: "open" });
    const e = document.createElement("style");
    e.textContent = H, this.shadowRoot.appendChild(e);
    const t = document.createElement("div");
    t.className = "hud-container", t.id = "hud-container", this.shadowRoot.appendChild(t), document.body.appendChild(this.hostEl), this.render(), this.unsubscribe = this.buffer.subscribe(() => {
      this.render();
    });
  }
  unmount() {
    this.unsubscribe && (this.unsubscribe(), this.unsubscribe = null), this.hostEl && this.hostEl.parentNode && (this.hostEl.parentNode.removeChild(this.hostEl), this.hostEl = null, this.shadowRoot = null);
  }
  toggleDrawer(e) {
    this.isDrawerOpen = typeof e == "boolean" ? e : !this.isDrawerOpen, this.render();
  }
  render() {
    if (!this.shadowRoot) return;
    const e = this.shadowRoot.getElementById("hud-container");
    if (!e) return;
    const t = this.buffer.getStats(), r = this.buffer.getInteractions(), i = this.buffer.getReflows(), s = t.worstInteraction;
    let c = "";
    if (this.isDrawerOpen) {
      const u = s ? s.breakdown : {
        inputDelay: 0,
        processingDuration: 0,
        presentationDelay: 0,
        duration: 0,
        inputDelayPercent: 33,
        processingPercent: 34,
        presentationPercent: 33
      }, y = [...r].slice(-5).reverse().map(
        (g) => `
          <div class="interaction-item">
            <span class="item-target" title="${g.target}">${g.type} on ${g.target}</span>
            <span class="item-latency ${g.category}">${Math.round(g.breakdown.duration)}ms</span>
          </div>`
      ).join("");
      c = `
        <div class="hud-drawer">
          <div class="drawer-header">
            <div class="drawer-header-left">
              <span class="drawer-title">INPLens Diagnostics</span>
              <span class="drawer-badge ${t.currentCategory}">${t.currentCategory}</span>
            </div>
            <button class="drawer-close" id="hud-close-btn" title="Close">✕</button>
          </div>

          <div class="drawer-body">
            <div class="phase-breakdown">
              <div class="phase-header">
                <span>Phase Breakdown (${s ? "Worst Event" : "Idle"})</span>
                <span>${u.duration}ms</span>
              </div>
              <div class="phase-bar-track">
                <div class="phase-bar-input" style="width: ${u.inputDelayPercent}%" title="Input Delay: ${u.inputDelay}ms"></div>
                <div class="phase-bar-proc" style="width: ${u.processingPercent}%" title="Processing Time: ${u.processingDuration}ms"></div>
                <div class="phase-bar-pres" style="width: ${u.presentationPercent}%" title="Presentation Delay: ${u.presentationDelay}ms"></div>
              </div>
              <div class="phase-legend">
                <span>Input: ${u.inputDelay}ms</span>
                <span>Proc: ${u.processingDuration}ms</span>
                <span>Pres: ${u.presentationDelay}ms</span>
              </div>
            </div>

            <div class="interaction-list">
              <div class="list-heading">Recent Interactions (${r.length})</div>
              ${y || '<div style="color: #64748b; font-size: 11px; padding: 4px;">No interactions recorded yet. Click or type anywhere.</div>'}
            </div>
          </div>

          <div class="drawer-footer">
            <button class="hud-btn" id="hud-stress-cpu" title="Burn CPU for 180ms">Stress CPU</button>
            <button class="hud-btn" id="hud-stress-thrash" title="Run layout thrashing loop">Thrash</button>
            <button class="hud-btn" id="hud-export-json" title="Download Session JSON">Export</button>
            <button class="hud-btn" id="hud-clear-btn" title="Clear recorded history">Clear</button>
          </div>
        </div>
      `;
    }
    const o = `
      <div class="hud-pill" id="hud-toggle-pill" title="Click to inspect INP diagnostics">
        <div class="hud-indicator ${t.currentCategory}"></div>
        <span class="hud-title">INP</span>
        <span class="hud-value">${Math.round(t.currentINP)}ms</span>
        ${i.length > 0 ? `<span class="hud-reflow-badge">${i.length} Reflows</span>` : ""}
      </div>
    `;
    e.innerHTML = c + o;
    const a = this.shadowRoot.getElementById("hud-toggle-pill");
    a && (a.onclick = () => this.toggleDrawer());
    const l = this.shadowRoot.getElementById("hud-close-btn");
    l && (l.onclick = () => this.toggleDrawer(!1));
    const p = this.shadowRoot.getElementById("hud-stress-cpu");
    p && (p.onclick = () => w(180));
    const h = this.shadowRoot.getElementById("hud-stress-thrash");
    h && (h.onclick = () => x(20));
    const f = this.shadowRoot.getElementById("hud-export-json");
    f && (f.onclick = () => {
      const u = _(this.buffer);
      U(JSON.stringify(u, null, 2), `inplens-session-${Date.now()}.json`, "application/json");
    });
    const b = this.shadowRoot.getElementById("hud-clear-btn");
    b && (b.onclick = () => this.buffer.clear());
  }
}
function X(n, e = []) {
  const t = n.loafEntries.length > 0 ? n.loafEntries : e, r = n.timestamp, i = r + n.breakdown.duration, s = t.filter((p) => {
    const h = p.startTime, f = h + p.duration;
    return r <= f + 20 && i >= h - 20;
  });
  if (s.length === 0)
    return {
      interactionId: n.interactionId,
      interactionDuration: n.breakdown.duration,
      attributionConfidence: "none",
      summary: "No overlapping Long Animation Frame recorded for this interaction."
    };
  s.sort((p, h) => h.duration - p.duration);
  const c = s[0];
  if (c.scripts.length === 0)
    return {
      interactionId: n.interactionId,
      interactionDuration: n.breakdown.duration,
      associatedLoaf: c,
      attributionConfidence: "low",
      summary: `Overlapping frame lasted ${c.duration}ms, but no script details were captured by the browser.`
    };
  const o = c.scripts[0], a = o.sourceFunctionName || "anonymous", l = o.sourceURL ? o.sourceURL.split("/").pop() : "inline";
  return {
    interactionId: n.interactionId,
    interactionDuration: n.breakdown.duration,
    culpritScript: o,
    associatedLoaf: c,
    attributionConfidence: o.duration > 30 ? "high" : "medium",
    summary: `Main thread blocked for ${o.duration}ms by ${a}() in ${l} (${o.invokerType}).`
  };
}
function k(n) {
  const e = n.getBoundingClientRect(), t = e.left + e.width / 2, r = e.top + e.height / 2, i = new PointerEvent("pointerdown", {
    bubbles: !0,
    cancelable: !0,
    clientX: t,
    clientY: r,
    pointerId: 1,
    pointerType: "mouse"
  }), s = new PointerEvent("pointerup", {
    bubbles: !0,
    cancelable: !0,
    clientX: t,
    clientY: r,
    pointerId: 1,
    pointerType: "mouse"
  }), c = new MouseEvent("click", {
    bubbles: !0,
    cancelable: !0,
    clientX: t,
    clientY: r
  });
  n.dispatchEvent(i), n.dispatchEvent(s), n.dispatchEvent(c);
}
function K(n, e = 8, t = 30) {
  return new Promise((r) => {
    let i = 0;
    const s = setInterval(() => {
      k(n), i++, i >= e && (clearInterval(s), r());
    }, t);
  });
}
async function Z(n, e) {
  const t = () => {
    switch (e.workloadType) {
      case "cpu":
        w(e.durationMs ?? 180);
        break;
      case "thrash":
        x(25);
        break;
      case "paint":
        z(500);
        break;
      case "composite":
        x(15), w(e.durationMs ?? 120);
        break;
    }
  };
  n.addEventListener("click", t, { once: !0 }), k(n);
}
class G {
  constructor(e = {}) {
    d(this, "buffer");
    d(this, "eventObserver");
    d(this, "loafObserver");
    d(this, "reflowDetector");
    d(this, "hud");
    d(this, "options");
    d(this, "isRunning", !1);
    this.options = {
      enableLoaf: e.enableLoaf ?? !0,
      enableReflowDetector: e.enableReflowDetector ?? !0,
      bufferSize: e.bufferSize ?? 200,
      autoInjectHud: e.autoInjectHud ?? !0,
      durationThreshold: e.durationThreshold ?? 16,
      onInteraction: e.onInteraction ?? (() => {
      }),
      onStatsUpdate: e.onStatsUpdate ?? (() => {
      }),
      onReflowDetected: e.onReflowDetected ?? (() => {
      })
    }, this.buffer = new S(this.options.bufferSize), this.eventObserver = new C(this.buffer, {
      durationThreshold: this.options.durationThreshold
    }), this.loafObserver = new M(this.buffer), this.reflowDetector = new A(this.buffer), this.hud = new j(this.buffer), this.setupListeners();
  }
  /**
   * Starts all diagnostic observers and mounts the HUD overlay.
   */
  start() {
    return this.isRunning || (this.eventObserver.start(), this.options.enableLoaf && this.loafObserver.start(), this.options.enableReflowDetector && this.reflowDetector.start(), this.options.autoInjectHud && this.hud.mount(), this.isRunning = !0), !0;
  }
  /**
   * Stops all observers and removes the HUD overlay.
   */
  stop() {
    this.isRunning && (this.eventObserver.stop(), this.loafObserver.stop(), this.reflowDetector.stop(), this.hud.unmount(), this.isRunning = !1);
  }
  getStats() {
    return this.buffer.getStats();
  }
  getInteractions() {
    return this.buffer.getInteractions();
  }
  getReflows() {
    return this.buffer.getReflows();
  }
  clear() {
    this.buffer.clear();
  }
  setupListeners() {
    this.buffer.subscribe((e) => {
      e.type === "interaction" && e.interaction && this.options.onInteraction(e.interaction), e.stats && this.options.onStatsUpdate(e.stats), e.type === "reflow" && e.reflow && this.options.onReflowDetected(e.reflow);
    });
  }
}
if (typeof window < "u" && !window.__INPLENS__) {
  const n = new G({
    autoInjectHud: window.__INPLENS_AUTO_INIT__ === !0
  });
  window.__INPLENS__ = n, window.__INPLENS_AUTO_INIT__ === !0 && n.start();
}
export {
  G as INPLens,
  j as InpFloatingHud,
  S as InteractionBuffer,
  O as LAYOUT_TRIGGER_METHODS,
  N as LAYOUT_TRIGGER_PROPERTIES,
  A as ReflowDetector,
  $ as aggregateInteractionEntries,
  m as calculatePercentile,
  v as classifyINP,
  E as computeBreakdown,
  T as computeINPStats,
  X as correlateInteractionWithLoaf,
  G as default,
  B as diagnoseAggregateStats,
  W as diagnoseInteraction,
  k as dispatchSyntheticClick,
  Z as executeFuzzedInteraction,
  _ as exportSessionData,
  J as extractScriptBasename,
  Y as formatDuration,
  V as generateMarkdownReport,
  L as normalizeInvokerType,
  F as parseCallerStack,
  R as parseLoafScripts,
  K as runBurstClicks,
  w as runCpuBurn,
  x as runLayoutThrash,
  Q as runMicrotaskFlood,
  z as runPaintDelay,
  U as triggerFileDownload
};
//# sourceMappingURL=inplens.js.map
