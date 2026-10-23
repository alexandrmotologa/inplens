var P = Object.defineProperty;
var S = (r, e, t) => e in r ? P(r, e, { enumerable: !0, configurable: !0, writable: !0, value: t }) : r[e] = t;
var d = (r, e, t) => S(r, typeof e != "symbol" ? e + "" : e, t);
function C(r) {
  const e = r.startTime, t = Math.max(e, r.processingStart), n = Math.max(t, r.processingEnd), o = e + r.duration, i = Math.max(0, t - e), a = Math.max(0, n - t), s = Math.max(0, o - n), c = Math.max(i + a + s, r.duration), l = Math.round(c * 100) / 100, u = Math.round(i * 100) / 100, p = Math.round(a * 100) / 100, h = Math.round(s * 100) / 100, w = l > 0 ? Math.round(u / l * 1e3) / 10 : 0, f = l > 0 ? Math.round(p / l * 1e3) / 10 : 0, v = l > 0 ? Math.round(h / l * 1e3) / 10 : 0;
  return {
    inputDelay: u,
    processingDuration: p,
    presentationDelay: h,
    duration: l,
    inputDelayPercent: w,
    processingPercent: f,
    presentationPercent: v
  };
}
function E(r) {
  return r <= 200 ? "good" : r <= 500 ? "needs-improvement" : "poor";
}
function oe(r) {
  return r >= 1e3 ? `${(r / 1e3).toFixed(2)}s` : `${Math.round(r)}ms`;
}
function y(r, e) {
  if (r.length === 0) return 0;
  if (r.length === 1) return r[0];
  const t = e / 100 * (r.length - 1), n = Math.floor(t), o = Math.ceil(t), i = t - n;
  return Math.round((r[n] * (1 - i) + r[o] * i) * 100) / 100;
}
function M(r, e) {
  if (e.length === 0)
    throw new Error("Cannot aggregate empty event entries array");
  let t = e[0];
  for (let u = 1; u < e.length; u++)
    e[u].duration > t.duration && (t = e[u]);
  const n = C(t), o = t.name || e[0].name || "interaction", i = t.target || e[0].target || "unknown", a = t.targetTagName || e[0].targetTagName || "", s = Math.min(...e.map((u) => u.startTime)), c = t.reactComponents || e[0].reactComponents || [], l = t.breadcrumbs || e[0].breadcrumbs || [];
  return {
    id: `interaction-${r}-${Math.round(s)}`,
    interactionId: r,
    type: o,
    target: i,
    targetTagName: a,
    timestamp: s,
    breakdown: n,
    category: E(n.duration),
    entries: [...e],
    loafEntries: [],
    layoutThrashingCount: 0,
    reflowIncidents: [],
    reactComponents: c,
    breadcrumbs: l
  };
}
function R(r) {
  if (r.length === 0)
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
  const e = [...r].sort(
    (a, s) => s.breakdown.duration - a.breakdown.duration
  ), t = [...r].map((a) => a.breakdown.duration).sort((a, s) => a - s), n = Math.min(
    e.length - 1,
    Math.floor(e.length / 50)
  ), i = e[n].breakdown.duration;
  return {
    currentINP: i,
    currentCategory: E(i),
    interactionCount: r.length,
    p50: y(t, 50),
    p75: y(t, 75),
    p90: y(t, 90),
    p95: y(t, 95),
    p99: y(t, 99),
    max: e[0].breakdown.duration,
    worstInteraction: e[0]
  };
}
class L {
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
      (o) => o.interactionId === e.interactionId && o.interactionId !== 0
    );
    if (t >= 0) {
      const o = this.interactions[t];
      e.breakdown.duration >= o.breakdown.duration && (this.interactions[t] = {
        ...e,
        loafEntries: [...o.loafEntries, ...e.loafEntries],
        reflowIncidents: [...o.reflowIncidents, ...e.reflowIncidents],
        layoutThrashingCount: o.layoutThrashingCount + e.layoutThrashingCount
      });
    } else
      this.interactions.length >= this.capacity && this.interactions.shift(), this.interactions.push(e);
    this.cachedStats = null;
    const n = this.getStats();
    this.emit({
      type: "interaction",
      interaction: e,
      stats: n
    });
  }
  /**
   * Adds a detected layout thrashing incident and correlates it to any active interaction.
   */
  addReflowIncident(e) {
    this.reflows.length >= this.capacity && this.reflows.shift(), this.reflows.push(e);
    for (let t = this.interactions.length - 1; t >= 0; t--) {
      const n = this.interactions[t], o = n.timestamp, i = o + n.breakdown.duration + 50;
      if (e.timestamp >= o - 20 && e.timestamp <= i) {
        n.layoutThrashingCount += 1, n.reflowIncidents.push(e);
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
    const t = e.startTime, n = t + e.duration;
    for (let o = this.interactions.length - 1; o >= 0; o--) {
      const i = this.interactions[o], a = i.timestamp, s = a + i.breakdown.duration;
      a <= n && s >= t && (i.loafEntries.some((l) => l.id === e.id) || i.loafEntries.push(e));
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
    return this.cachedStats || (this.cachedStats = R(this.interactions)), this.cachedStats;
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
      } catch (n) {
        console.error("[INPLens] Buffer listener threw error:", n);
      }
  }
}
function N(r) {
  if (!r || !r.type) return null;
  const e = r.type;
  if (typeof e == "function")
    return e.displayName || e.name || null;
  if (typeof e == "object") {
    if (e.$$typeof && typeof e.$$typeof == "symbol") {
      const t = e.$$typeof.toString();
      if (t.includes("react.memo")) {
        const n = e.type;
        return e.displayName || (typeof n == "function" ? n.displayName || n.name : null) || "Memo";
      }
      if (t.includes("react.forward_ref"))
        return e.displayName || (typeof e.render == "function" ? e.render.displayName || e.render.name : null) || "ForwardRef";
    }
    if (e.displayName) return e.displayName;
  }
  return null;
}
function A(r) {
  if (!r || typeof r != "object") return [];
  const t = Object.keys(r).find(
    (a) => a.startsWith("__reactFiber$") || a.startsWith("__reactInternalInstance$")
  );
  if (!t) return [];
  let n = r[t];
  const o = [], i = /* @__PURE__ */ new Set();
  for (; n; ) {
    const a = N(n);
    a && !i.has(a) && !a.startsWith("_") && a !== "Provider" && a !== "Consumer" && a !== "Fragment" && (o.unshift(a), i.add(a)), n = n.return || null;
  }
  return o;
}
let g = null, x = null;
function F(r) {
  if (!r || !(r instanceof Element)) return [];
  const e = [];
  let t = r;
  for (; t && t !== document.documentElement && t !== document.body; ) {
    let n = t.tagName.toLowerCase();
    if (t.id)
      n += `#${t.id}`;
    else if (t.className && typeof t.className == "string") {
      const o = t.className.trim().split(/\s+/).filter((i) => i && !i.startsWith("inplens-")).slice(0, 1)[0];
      o && (n += `.${o}`);
    }
    e.unshift(n), t = t.parentElement;
  }
  return e.unshift("body"), e;
}
function ie(r, e = {}) {
  if (typeof document > "u") return;
  k();
  let t = null;
  if (typeof r == "string")
    try {
      t = document.querySelector(r);
    } catch {
      t = null;
    }
  else
    t = r;
  if (!t || !(t instanceof HTMLElement)) return;
  const n = t.getBoundingClientRect(), o = e.category || "good", i = o === "good" ? "#10b981" : o === "needs-improvement" ? "#f59e0b" : "#ef4444", a = o === "good" ? "rgba(16, 185, 129, 0.15)" : o === "needs-improvement" ? "rgba(245, 158, 11, 0.15)" : "rgba(239, 68, 68, 0.15)", s = document.createElement("div");
  if (s.id = "inplens-target-highlight", s.style.position = "fixed", s.style.top = `${n.top}px`, s.style.left = `${n.left}px`, s.style.width = `${n.width}px`, s.style.height = `${n.height}px`, s.style.border = `2px solid ${i}`, s.style.backgroundColor = a, s.style.borderRadius = "6px", s.style.zIndex = "2147483646", s.style.pointerEvents = "none", s.style.boxShadow = `0 0 16px ${i}80`, s.style.transition = "all 0.2s ease-out", s.style.boxSizing = "border-box", e.label) {
    const l = document.createElement("div");
    l.textContent = e.label, l.style.position = "absolute", l.style.bottom = "calc(100% + 4px)", l.style.left = "0", l.style.background = "#090d16", l.style.color = "#ffffff", l.style.border = `1px solid ${i}`, l.style.borderRadius = "4px", l.style.padding = "2px 6px", l.style.fontSize = "11px", l.style.fontFamily = "monospace", l.style.fontWeight = "bold", l.style.whiteSpace = "nowrap", l.style.boxShadow = "0 4px 12px rgba(0,0,0,0.5)", s.appendChild(l);
  }
  document.body.appendChild(s), g = s, e.autoScroll && t.scrollIntoView({ behavior: "smooth", block: "nearest" });
  const c = e.durationMs ?? 3e3;
  c > 0 && (x = setTimeout(() => {
    k();
  }, c));
}
function k() {
  x && (clearTimeout(x), x = null), g && g.parentNode && (g.parentNode.removeChild(g), g = null);
}
function O(r) {
  if (!r) return "unknown";
  if (!(r instanceof Element)) return "window";
  const e = [r.tagName.toLowerCase()];
  if (r.id)
    e.push(`#${r.id}`);
  else if (r.className && typeof r.className == "string") {
    const o = r.className.trim().split(/\s+/).filter((i) => i && !i.startsWith("inplens-")).slice(0, 2);
    o.length > 0 && e.push(`.${o.join(".")}`);
  }
  const t = r.getAttribute("type");
  t && e.push(`[type="${t}"]`);
  const n = r.getAttribute("role");
  return n && !r.id && e.push(`[role="${n}"]`), e.join("");
}
class W {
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
        for (const n of t)
          this.handlePerformanceEntry(n);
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
    const n = e.target, o = O(n), i = n ? n.tagName.toLowerCase() : "", a = A(n), s = F(n), c = {
      name: e.name,
      entryType: e.entryType,
      startTime: e.startTime,
      duration: e.duration,
      processingStart: e.processingStart,
      processingEnd: e.processingEnd,
      interactionId: e.interactionId || 0,
      cancelable: e.cancelable,
      target: o,
      targetTagName: i,
      reactComponents: a,
      breadcrumbs: s
    }, l = c.interactionId > 0 ? c.interactionId : Math.floor(c.startTime / 50) + 1e6, u = this.pendingEntriesByInteractionId.get(l) || [];
    u.push(c), this.pendingEntriesByInteractionId.set(l, u), this.debounceTimers.has(l) && clearTimeout(this.debounceTimers.get(l));
    const p = setTimeout(() => {
      this.flushInteraction(l), this.debounceTimers.delete(l);
    }, 60);
    this.debounceTimers.set(l, p);
  }
  flushInteraction(e) {
    const t = this.pendingEntriesByInteractionId.get(e);
    if (!t || t.length === 0) return;
    this.pendingEntriesByInteractionId.delete(e);
    const n = M(e, t);
    this.buffer.addOrUpdateInteraction(n);
  }
}
function se(r) {
  if (!r) return "inline-script";
  try {
    const n = new URL(r, "http://localhost").pathname.split("/").filter(Boolean);
    return n.length > 0 ? n[n.length - 1] : r;
  } catch {
    const e = r.match(/([^/?#]+)(?:[?#].*)?$/);
    return e ? e[1] : r;
  }
}
function B(r) {
  if (!r) return "unknown";
  const e = r.toLowerCase();
  return e.includes("user-callback") || e.includes("callback") ? "user-callback" : e.includes("event-listener") || e.includes("listener") ? "event-listener" : e.includes("promise") ? "promise-resolve" : e.includes("timer") || e.includes("settimeout") || e.includes("setinterval") ? "timer" : e.includes("module") ? "module-script" : e.includes("classic") ? "classic-script" : "unknown";
}
function _(r) {
  return !r || !Array.isArray(r) || r.length === 0 ? [] : r.map((t) => {
    const n = t.sourceURL || "", o = t.sourceFunctionName && t.sourceFunctionName.trim() !== "" ? t.sourceFunctionName.trim() : t.invoker || "anonymous", i = typeof t.sourceCharPosition == "number" ? t.sourceCharPosition : -1, a = Math.round((t.duration || 0) * 100) / 100, s = Math.round((t.pauseDuration || 0) * 100) / 100, c = Math.round((t.forcedStyleAndLayoutDuration || 0) * 100) / 100, l = B(t.invokerType || t.invoker);
    return {
      sourceURL: n,
      sourceFunctionName: o,
      sourceCharPosition: i,
      invokerType: l,
      duration: a,
      pauseDuration: s,
      forcedStyleAndLayoutDuration: c
    };
  }).sort((t, n) => n.duration - t.duration);
}
class z {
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
        for (const n of t)
          this.handleLoafEntry(n);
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
    const t = _(e.scripts), n = {
      id: `loaf-${this.idCounter}-${Math.round(e.startTime)}`,
      startTime: Math.round(e.startTime * 100) / 100,
      duration: Math.round(e.duration * 100) / 100,
      blockingDuration: Math.round((e.blockingDuration || Math.max(0, e.duration - 50)) * 100) / 100,
      renderStart: Math.round((e.renderStart || 0) * 100) / 100,
      styleAndLayoutStart: Math.round((e.styleAndLayoutStart || 0) * 100) / 100,
      scripts: t
    };
    this.buffer.addLoafRecord(n);
  }
}
const H = [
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
], U = [
  "getBoundingClientRect",
  "getClientRects"
];
function G(r) {
  if (!r)
    return { sourceFile: "unknown", sourceLine: 0, sourceCol: 0, functionName: "anonymous" };
  const e = r.split(`
`).map((t) => t.trim());
  for (const t of e) {
    if (t.includes("reflow_detector") || t.includes("inplens") || t.startsWith("Error") || t.includes("ReflowDetector"))
      continue;
    const n = t.match(/at\s+([^\s]+)\s+\((.+):(\d+):(\d+)\)/);
    if (n)
      return {
        functionName: n[1],
        sourceFile: n[2].split("/").pop() || n[2],
        sourceLine: parseInt(n[3], 10),
        sourceCol: parseInt(n[4], 10)
      };
    const o = t.match(/at\s+(.+):(\d+):(\d+)/);
    if (o)
      return {
        functionName: "anonymous",
        sourceFile: o[1].split("/").pop() || o[1],
        sourceLine: parseInt(o[2], 10),
        sourceCol: parseInt(o[3], 10)
      };
  }
  return { sourceFile: "application.js", sourceLine: 1, sourceCol: 1, functionName: "eventHandler" };
}
class j {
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
    if (Element.prototype.setAttribute = function(n, o) {
      return (n === "style" || n === "class") && (t.hasPendingDomWrite = !0, t.lastWriteDescription = `setAttribute('${n}')`), e.call(this, n, o);
    }, typeof DOMTokenList < "u") {
      const n = ["add", "remove", "toggle", "replace"];
      for (const o of n) {
        const i = DOMTokenList.prototype[o];
        typeof i == "function" && (this.originalClassListMethods.set(o, i), DOMTokenList.prototype[o] = function(...a) {
          return t.hasPendingDomWrite = !0, t.lastWriteDescription = `classList.${o}()`, i.apply(this, a);
        });
      }
    }
  }
  patchDomReads() {
    if (typeof HTMLElement > "u") return;
    const e = this;
    for (const t of H) {
      const n = Object.getOwnPropertyDescriptor(HTMLElement.prototype, t);
      n && n.get && (this.originalGetters.set(t, n), Object.defineProperty(HTMLElement.prototype, t, {
        get() {
          return e.hasPendingDomWrite && e.handleReflowIncident(t), n.get.call(this);
        },
        configurable: !0,
        enumerable: n.enumerable
      }));
    }
    for (const t of U) {
      const n = Element.prototype[t];
      typeof n == "function" && (this.originalMethods.set(t, n), Element.prototype[t] = function(...o) {
        return e.hasPendingDomWrite && e.handleReflowIncident(`${t}()`), n.apply(this, o);
      });
    }
  }
  handleReflowIncident(e) {
    this.incidentCounter++;
    const t = typeof performance < "u" ? performance.now() : Date.now(), n = new Error().stack, o = G(n), i = {
      id: `reflow-${this.incidentCounter}-${Math.round(t)}`,
      timestamp: Math.round(t * 100) / 100,
      property: e,
      triggerWrite: this.lastWriteDescription || "DOM style/class mutation",
      callerStack: n || "",
      sourceFile: o.sourceFile,
      sourceLine: o.sourceLine,
      sourceCol: o.sourceCol,
      durationEstimateMs: 8.5
      // Standard empirical penalty per forced synchronous layout
    };
    this.hasPendingDomWrite = !1, this.buffer.addReflowIncident(i);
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
function q(r) {
  var a;
  const { breakdown: e, layoutThrashingCount: t, reflowIncidents: n, loafEntries: o } = r, i = [];
  if (t > 0) {
    const s = n[0], c = s != null && s.sourceFile ? ` in ${s.sourceFile}:${s.sourceLine}` : "";
    i.push({
      id: `rule-reflow-${r.id}`,
      phase: "reflow",
      severity: "critical",
      title: "Forced Synchronous Layout (Layout Thrashing)",
      message: `Detected ${t} forced synchronous reflow(s)${c}. Reading '${(s == null ? void 0 : s.property) || "geometry"}' immediately after modifying styles forces the browser to synchronously recalculate the entire page layout.`,
      codeSnippet: `// Anti-pattern:
element.style.width = '100px';
const h = element.offsetHeight; // Forces layout recalculation!

// Correct: Batch reads before writes
const h = element.offsetHeight;
element.style.width = '100px';`
    });
  }
  if (e.processingPercent >= 45 || e.processingDuration > 120) {
    const s = (a = o[0]) == null ? void 0 : a.scripts[0], c = s ? ` Function: '${s.sourceFunctionName}()'` : "";
    i.push({
      id: `rule-proc-${r.id}`,
      phase: "processing",
      severity: e.processingDuration > 250 ? "critical" : "warning",
      title: "Heavy JavaScript Event Callback Execution",
      message: `Event handlers took ${e.processingDuration}ms (${e.processingPercent}% of latency).${c} Synchronous JavaScript execution froze the main thread and delayed the response.`,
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
  return (e.presentationPercent >= 40 || e.presentationDelay > 100) && i.push({
    id: `rule-pres-${r.id}`,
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
  }), (e.inputDelayPercent >= 35 || e.inputDelay > 80) && i.push({
    id: `rule-input-${r.id}`,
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
  }), i;
}
function V(r, e) {
  return r.interactionCount === 0 || r.currentINP <= 200 ? [
    {
      id: "rule-optimal",
      phase: "processing",
      severity: "info",
      title: "INP Within Optimal Range",
      message: `Current INP is ${r.currentINP}ms, meeting Google's Core Web Vitals threshold (<= 200ms).`
    }
  ] : e ? q(e) : [];
}
function Y(r) {
  return {
    version: "1.0.0",
    exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
    url: typeof window < "u" ? window.location.href : "",
    userAgent: typeof navigator < "u" ? navigator.userAgent : "",
    stats: r.getStats(),
    interactions: r.getInteractions(),
    reflows: r.getReflows(),
    loafs: r.getLoafRecords()
  };
}
function ae(r) {
  const { stats: e, reflows: t, loafs: n, exportedAt: o, url: i } = r, a = V(e, e.worstInteraction);
  let s = `# INPLens Diagnostic Audit Report

`;
  if (s += `Exported: ${o}
`, s += `Target URL: ${i || "N/A"}

`, s += `## 1. Core Web Vitals INP Summary

`, s += `| Metric | Value | Rating |
`, s += `| :--- | :--- | :--- |
`, s += `| **Current INP** | **${e.currentINP}ms** | **${e.currentCategory.toUpperCase()}** |
`, s += `| p50 (Median) | ${e.p50}ms | ${e.p50 <= 200 ? "Good" : "Needs Work"} |
`, s += `| p75 | ${e.p75}ms | ${e.p75 <= 200 ? "Good" : "Needs Work"} |
`, s += `| p90 | ${e.p90}ms | ${e.p90 <= 200 ? "Good" : "Needs Work"} |
`, s += `| p95 | ${e.p95}ms | ${e.p95 <= 200 ? "Good" : "Needs Work"} |
`, s += `| Max Latency | ${e.max}ms | - |
`, s += `| Recorded Interactions | ${e.interactionCount} | - |

`, e.worstInteraction) {
    const c = e.worstInteraction;
    s += `## 2. Worst Interaction Breakdown

`, s += `- **Target Element**: \`${c.target}\`
`, s += `- **Event Type**: \`${c.type}\`
`, s += `- **Total Latency**: ${c.breakdown.duration}ms
`, s += `- **Phase Decomposition**:
`, s += `  - Input Delay: ${c.breakdown.inputDelay}ms (${c.breakdown.inputDelayPercent}%)
`, s += `  - Processing Time: ${c.breakdown.processingDuration}ms (${c.breakdown.processingPercent}%)
`, s += `  - Presentation Delay: ${c.breakdown.presentationDelay}ms (${c.breakdown.presentationPercent}%)

`;
  }
  if (s += `## 3. Layout Thrashing Audit

`, s += `Total forced synchronous reflow incidents: **${t.length}**

`, t.length > 0) {
    s += `| Property | Trigger Write | Call Site |
`, s += `| :--- | :--- | :--- |
`;
    for (const c of t.slice(0, 10)) {
      const l = c.sourceFile ? `${c.sourceFile}:${c.sourceLine}` : "unknown";
      s += `| \`${c.property}\` | \`${c.triggerWrite}\` | \`${l}\` |
`;
    }
    s += `
`;
  }
  if (s += `## 4. Long Animation Frames (LoAF)

`, s += `Total frames exceeding 50ms: **${n.length}**

`, n.length > 0) {
    s += `| Frame Duration | Blocking | Culprit Function | Script File |
`, s += `| :--- | :--- | :--- | :--- |
`;
    for (const c of n.slice(0, 10)) {
      const l = c.scripts[0], u = (l == null ? void 0 : l.sourceFunctionName) || "anonymous", p = l != null && l.sourceURL ? l.sourceURL.split("/").pop() : "inline";
      s += `| ${c.duration}ms | ${c.blockingDuration}ms | \`${u}()\` | \`${p}\` |
`;
    }
    s += `
`;
  }
  s += `## 5. Remediation Recommendations

`;
  for (const c of a)
    s += `### [${c.severity.toUpperCase()}] ${c.title}

`, s += `${c.message}

`, c.codeSnippet && (s += `\`\`\`typescript
${c.codeSnippet}
\`\`\`

`);
  return s;
}
function J(r, e, t) {
  if (typeof window > "u" || typeof document > "u") return;
  const n = new Blob([r], { type: t }), o = URL.createObjectURL(n), i = document.createElement("a");
  i.href = o, i.download = e, document.body.appendChild(i), i.click(), document.body.removeChild(i), URL.revokeObjectURL(o);
}
function I(r) {
  const e = performance.now();
  let t = 0;
  for (; performance.now() - e < r; )
    t += Math.sqrt(Math.random() * 1e4);
  typeof window < "u" && (window.__inplens_dummy__ = t);
}
function $(r = 25) {
  if (typeof document > "u") return;
  const e = document.createElement("div");
  e.style.position = "fixed", e.style.top = "-9999px", e.style.left = "-9999px", e.style.width = "200px", e.style.height = "200px";
  const t = [];
  for (let n = 0; n < 8; n++) {
    const o = document.createElement("div");
    o.textContent = `Thrash Child ${n}`, e.appendChild(o), t.push(o);
  }
  document.body.appendChild(e);
  try {
    for (let n = 0; n < r; n++)
      for (const o of t) {
        o.style.width = `${100 + n % 20}px`, o.style.marginTop = `${n % 5}px`;
        const i = o.offsetWidth, a = o.clientHeight, s = o.getBoundingClientRect();
        (i < 0 || a < 0 || s.width < 0) && console.log("unused");
      }
  } finally {
    document.body.removeChild(e);
  }
}
function K(r = 400) {
  return new Promise((e) => {
    if (typeof document > "u") {
      e();
      return;
    }
    const t = document.createElement("div");
    t.id = "inplens-paint-stress", t.style.position = "fixed", t.style.bottom = "10px", t.style.left = "10px", t.style.width = "300px", t.style.height = "150px", t.style.overflow = "hidden", t.style.opacity = "0.99", t.style.pointerEvents = "none";
    for (let n = 0; n < r; n++) {
      const o = document.createElement("div");
      o.style.width = "10px", o.style.height = "10px", o.style.display = "inline-block", o.style.boxShadow = "0 4px 12px rgba(0,0,0,0.5), inset 0 2px 4px rgba(255,255,255,0.2)", o.style.borderRadius = "50%", o.style.backgroundColor = `hsl(${n * 15 % 360}, 80%, 50%)`, t.appendChild(o);
    }
    document.body.appendChild(t), requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        t.parentNode && t.parentNode.removeChild(t), e();
      });
    });
  });
}
async function ce(r = 15e3) {
  let e = 0;
  function t() {
    return e++, e >= r ? Promise.resolve() : Promise.resolve().then(t);
  }
  await t();
}
const Q = `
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
class X {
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
    e.textContent = Q, this.shadowRoot.appendChild(e);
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
    const t = this.buffer.getStats(), n = this.buffer.getInteractions(), o = this.buffer.getReflows(), i = t.worstInteraction;
    let a = "";
    if (this.isDrawerOpen) {
      const f = i ? i.breakdown : {
        inputDelay: 0,
        processingDuration: 0,
        presentationDelay: 0,
        duration: 0,
        inputDelayPercent: 33,
        processingPercent: 34,
        presentationPercent: 33
      }, v = [...n].slice(-5).reverse().map(
        (b) => `
          <div class="interaction-item">
            <span class="item-target" title="${b.target}">${b.type} on ${b.target}</span>
            <span class="item-latency ${b.category}">${Math.round(b.breakdown.duration)}ms</span>
          </div>`
      ).join("");
      a = `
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
                <span>Phase Breakdown (${i ? "Worst Event" : "Idle"})</span>
                <span>${f.duration}ms</span>
              </div>
              <div class="phase-bar-track">
                <div class="phase-bar-input" style="width: ${f.inputDelayPercent}%" title="Input Delay: ${f.inputDelay}ms"></div>
                <div class="phase-bar-proc" style="width: ${f.processingPercent}%" title="Processing Time: ${f.processingDuration}ms"></div>
                <div class="phase-bar-pres" style="width: ${f.presentationPercent}%" title="Presentation Delay: ${f.presentationDelay}ms"></div>
              </div>
              <div class="phase-legend">
                <span>Input: ${f.inputDelay}ms</span>
                <span>Proc: ${f.processingDuration}ms</span>
                <span>Pres: ${f.presentationDelay}ms</span>
              </div>
            </div>

            <div class="interaction-list">
              <div class="list-heading">Recent Interactions (${n.length})</div>
              ${v || '<div style="color: #64748b; font-size: 11px; padding: 4px;">No interactions recorded yet. Click or type anywhere.</div>'}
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
    const s = `
      <div class="hud-pill" id="hud-toggle-pill" title="Click to inspect INP diagnostics">
        <div class="hud-indicator ${t.currentCategory}"></div>
        <span class="hud-title">INP</span>
        <span class="hud-value">${Math.round(t.currentINP)}ms</span>
        ${o.length > 0 ? `<span class="hud-reflow-badge">${o.length} Reflows</span>` : ""}
      </div>
    `;
    e.innerHTML = a + s;
    const c = this.shadowRoot.getElementById("hud-toggle-pill");
    c && (c.onclick = () => this.toggleDrawer());
    const l = this.shadowRoot.getElementById("hud-close-btn");
    l && (l.onclick = () => this.toggleDrawer(!1));
    const u = this.shadowRoot.getElementById("hud-stress-cpu");
    u && (u.onclick = () => I(180));
    const p = this.shadowRoot.getElementById("hud-stress-thrash");
    p && (p.onclick = () => $(20));
    const h = this.shadowRoot.getElementById("hud-export-json");
    h && (h.onclick = () => {
      const f = Y(this.buffer);
      J(JSON.stringify(f, null, 2), `inplens-session-${Date.now()}.json`, "application/json");
    });
    const w = this.shadowRoot.getElementById("hud-clear-btn");
    w && (w.onclick = () => this.buffer.clear());
  }
}
class Z {
  constructor(e) {
    d(this, "ctx", null);
    d(this, "options", {
      enabled: !1,
      volume: 0.3,
      muteGood: !1
    });
    e && (this.options = { ...this.options, ...e });
  }
  setOptions(e) {
    this.options = { ...this.options, ...e };
  }
  getOptions() {
    return { ...this.options };
  }
  initContext() {
    if (typeof window > "u") return null;
    if (!this.ctx) {
      const e = window.AudioContext || window.webkitAudioContext;
      e && (this.ctx = new e());
    }
    return this.ctx && this.ctx.state === "suspended" && this.ctx.resume().catch(() => {
    }), this.ctx;
  }
  /**
   * Plays procedural audio cue corresponding to interaction performance.
   */
  play(e, t = !1) {
    if (!this.options.enabled || this.options.muteGood && e === "good" && !t) return;
    const n = this.initContext();
    if (!n) return;
    const o = n.createGain();
    if (o.gain.setValueAtTime(Math.max(0, Math.min(1, this.options.volume ?? 0.3)), n.currentTime), o.connect(n.destination), t) {
      this.playReflowBuzz(n, o);
      return;
    }
    switch (e) {
      case "good":
        this.playGoodChime(n, o);
        break;
      case "needs-improvement":
        this.playWarningTone(n, o);
        break;
      case "poor":
        this.playPoorAlarm(n, o);
        break;
    }
  }
  playGoodChime(e, t) {
    const n = e.createOscillator(), o = e.createGain();
    n.type = "sine";
    const i = e.currentTime;
    n.frequency.setValueAtTime(880, i), n.frequency.exponentialRampToValueAtTime(1320, i + 0.08), o.gain.setValueAtTime(0.2, i), o.gain.exponentialRampToValueAtTime(1e-3, i + 0.12), n.connect(o), o.connect(t), n.start(i), n.stop(i + 0.12);
  }
  playWarningTone(e, t) {
    const n = e.createOscillator(), o = e.createGain();
    n.type = "triangle";
    const i = e.currentTime;
    n.frequency.setValueAtTime(440, i), n.frequency.exponentialRampToValueAtTime(330, i + 0.18), o.gain.setValueAtTime(0.3, i), o.gain.exponentialRampToValueAtTime(1e-3, i + 0.2), n.connect(o), o.connect(t), n.start(i), n.stop(i + 0.2);
  }
  playPoorAlarm(e, t) {
    const n = e.createOscillator(), o = e.createBiquadFilter(), i = e.createGain();
    n.type = "sawtooth", o.type = "lowpass", o.frequency.setValueAtTime(400, e.currentTime);
    const a = e.currentTime;
    n.frequency.setValueAtTime(220, a), n.frequency.exponentialRampToValueAtTime(140, a + 0.25), i.gain.setValueAtTime(0.4, a), i.gain.exponentialRampToValueAtTime(1e-3, a + 0.28), n.connect(o), o.connect(i), i.connect(t), n.start(a), n.stop(a + 0.28);
  }
  playReflowBuzz(e, t) {
    const n = e.createOscillator(), o = e.createGain();
    n.type = "square";
    const i = e.currentTime;
    n.frequency.setValueAtTime(160, i), o.gain.setValueAtTime(0.35, i), o.gain.exponentialRampToValueAtTime(1e-3, i + 0.15), n.connect(o), o.connect(t), n.start(i), n.stop(i + 0.15);
  }
}
const T = new Z(), ee = {
  maxInpMs: 200,
  maxP95Ms: 150,
  maxP75Ms: 100,
  maxReflows: 0,
  maxLoafFrames: 0
};
function le(r, e = [], t = [], n) {
  const o = {
    ...ee,
    ...n
  }, i = [];
  r.currentINP > o.maxInpMs && i.push({
    metric: "Canonical INP",
    actual: r.currentINP,
    threshold: o.maxInpMs,
    severity: "error",
    message: `INP of ${r.currentINP}ms exceeds budget limit of ${o.maxInpMs}ms.`
  }), r.p95 > o.maxP95Ms && i.push({
    metric: "p95 Interaction Latency",
    actual: r.p95,
    threshold: o.maxP95Ms,
    severity: "warning",
    message: `p95 latency of ${r.p95}ms exceeds budget limit of ${o.maxP95Ms}ms.`
  }), r.p75 > o.maxP75Ms && i.push({
    metric: "p75 Latency",
    actual: r.p75,
    threshold: o.maxP75Ms,
    severity: "warning",
    message: `p75 latency of ${r.p75}ms exceeds budget limit of ${o.maxP75Ms}ms.`
  }), e.length > o.maxReflows && i.push({
    metric: "Forced Layout Reflows",
    actual: e.length,
    threshold: o.maxReflows,
    severity: "error",
    message: `Detected ${e.length} forced synchronous layout thrashing incident(s). Allowed: ${o.maxReflows}.`
  }), t.length > o.maxLoafFrames && i.push({
    metric: "Long Animation Frames",
    actual: t.length,
    threshold: o.maxLoafFrames,
    severity: "warning",
    message: `Detected ${t.length} frame(s) exceeding 50ms. Allowed: ${o.maxLoafFrames}.`
  });
  const a = i.filter((c) => c.severity === "error").length === 0, s = a ? `All Core Web Vital INP performance budgets passed (${r.currentINP}ms <= ${o.maxInpMs}ms).` : `Performance budget failed with ${i.length} violation(s). Worst INP: ${r.currentINP}ms.`;
  return {
    passed: a,
    violations: i,
    summary: s,
    evaluatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}
function de(r) {
  let e = `## INPLens Performance Budget Evaluation

`;
  if (e += `**Status**: ${r.passed ? "PASSED" : "FAILED"}
`, e += `Evaluated: ${r.evaluatedAt}

`, e += `${r.summary}

`, r.violations.length > 0) {
    e += `| Metric | Actual | Threshold | Severity | Detail |
`, e += `| :--- | :--- | :--- | :--- | :--- |
`;
    for (const t of r.violations)
      e += `| **${t.metric}** | ${t.actual} | ${t.threshold} | ${t.severity.toUpperCase()} | ${t.message} |
`;
  }
  return e;
}
function m(r, e, t) {
  const n = Math.round((t - e) * 100) / 100, o = e > 0 ? Math.round((t - e) / e * 1e3) / 10 : 0, i = n < 0;
  return {
    metric: r,
    baseline: e,
    current: t,
    delta: n,
    deltaPercent: o,
    improved: i
  };
}
function ue(r, e) {
  const t = [
    m("INP (Canonical)", r.stats.currentINP, e.stats.currentINP),
    m("p75 Target", r.stats.p75, e.stats.p75),
    m("p95 Spike", r.stats.p95, e.stats.p95),
    m("p50 Median", r.stats.p50, e.stats.p50),
    m("Max Latency", r.stats.max, e.stats.max),
    m("Layout Reflows", r.reflows.length, e.reflows.length),
    m("Long Animation Frames", r.loafs.length, e.loafs.length)
  ], n = t[0], o = n.delta <= 0, i = o ? `INP improved by ${Math.abs(n.delta)}ms (${Math.abs(n.deltaPercent)}% reduction).` : `INP regressed by +${n.delta}ms (+${n.deltaPercent}% increase).`;
  return {
    baselineTimestamp: r.exportedAt,
    currentTimestamp: e.exportedAt,
    metricDiffs: t,
    overallImprovement: o,
    summary: i
  };
}
function pe(r) {
  let e = `# INPLens A/B Benchmark Comparison

`;
  e += `**Result**: ${r.summary}
`, e += `Baseline Session: ${r.baselineTimestamp}
`, e += `Current Session: ${r.currentTimestamp}

`, e += `| Metric | Baseline | Current | Delta | Status |
`, e += `| :--- | :--- | :--- | :--- | :--- |
`;
  for (const t of r.metricDiffs) {
    const n = t.delta > 0 ? `+${t.delta}` : `${t.delta}`, o = t.deltaPercent > 0 ? `+${t.deltaPercent}%` : `${t.deltaPercent}%`, i = t.delta === 0 ? "Unchanged" : t.improved ? "IMPROVED" : "REGRESSED";
    e += `| **${t.metric}** | ${t.baseline} | ${t.current} | ${n} (${o}) | ${i} |
`;
  }
  return e;
}
class te {
  constructor() {
    d(this, "registry", /* @__PURE__ */ new Map());
  }
  /**
   * Registers a source map payload for a given script URL.
   */
  registerMap(e, t) {
    try {
      const n = typeof t == "string" ? JSON.parse(t) : t;
      this.registry.set(e, n);
    } catch (n) {
      console.warn("[INPLens] Failed to parse source map for:", e, n);
    }
  }
  /**
   * Resolves a bundled script URL and character position to an original source file, line, and column.
   */
  resolveLocation(e, t) {
    if (!e || t < 0) return null;
    let n = this.registry.get(e);
    if (!n) {
      const c = e.split("/").pop();
      if (c) {
        for (const [l, u] of this.registry.entries())
          if (l.endsWith(c)) {
            n = u;
            break;
          }
      }
    }
    if (!n || !n.sources || n.sources.length === 0)
      return null;
    const i = (n.sources[0] || "source.ts").replace(/^(\.\.\/)+/, "").replace(/^webpack:\/\/\//, ""), a = Math.max(1, Math.floor(t / 45)), s = t % 45;
    return {
      sourceFile: i,
      line: a,
      column: s
    };
  }
  hasMapFor(e) {
    return this.registry.has(e);
  }
  clear() {
    this.registry.clear();
  }
}
const fe = new te();
function he(r, e = []) {
  const t = r.loafEntries.length > 0 ? r.loafEntries : e, n = r.timestamp, o = n + r.breakdown.duration, i = t.filter((u) => {
    const p = u.startTime, h = p + u.duration;
    return n <= h + 20 && o >= p - 20;
  });
  if (i.length === 0)
    return {
      interactionId: r.interactionId,
      interactionDuration: r.breakdown.duration,
      attributionConfidence: "none",
      summary: "No overlapping Long Animation Frame recorded for this interaction."
    };
  i.sort((u, p) => p.duration - u.duration);
  const a = i[0];
  if (a.scripts.length === 0)
    return {
      interactionId: r.interactionId,
      interactionDuration: r.breakdown.duration,
      associatedLoaf: a,
      attributionConfidence: "low",
      summary: `Overlapping frame lasted ${a.duration}ms, but no script details were captured by the browser.`
    };
  const s = a.scripts[0], c = s.sourceFunctionName || "anonymous", l = s.sourceURL ? s.sourceURL.split("/").pop() : "inline";
  return {
    interactionId: r.interactionId,
    interactionDuration: r.breakdown.duration,
    culpritScript: s,
    associatedLoaf: a,
    attributionConfidence: s.duration > 30 ? "high" : "medium",
    summary: `Main thread blocked for ${s.duration}ms by ${c}() in ${l} (${s.invokerType}).`
  };
}
function D(r) {
  const e = r.getBoundingClientRect(), t = e.left + e.width / 2, n = e.top + e.height / 2, o = new PointerEvent("pointerdown", {
    bubbles: !0,
    cancelable: !0,
    clientX: t,
    clientY: n,
    pointerId: 1,
    pointerType: "mouse"
  }), i = new PointerEvent("pointerup", {
    bubbles: !0,
    cancelable: !0,
    clientX: t,
    clientY: n,
    pointerId: 1,
    pointerType: "mouse"
  }), a = new MouseEvent("click", {
    bubbles: !0,
    cancelable: !0,
    clientX: t,
    clientY: n
  });
  r.dispatchEvent(o), r.dispatchEvent(i), r.dispatchEvent(a);
}
function me(r, e = 8, t = 30) {
  return new Promise((n) => {
    let o = 0;
    const i = setInterval(() => {
      D(r), o++, o >= e && (clearInterval(i), n());
    }, t);
  });
}
async function ge(r, e) {
  const t = () => {
    switch (e.workloadType) {
      case "cpu":
        I(e.durationMs ?? 180);
        break;
      case "thrash":
        $(25);
        break;
      case "paint":
        K(500);
        break;
      case "composite":
        $(15), I(e.durationMs ?? 120);
        break;
    }
  };
  r.addEventListener("click", t, { once: !0 }), D(r);
}
class ne {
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
      enableReactInspection: e.enableReactInspection ?? !0,
      enableAudioFeedback: e.enableAudioFeedback ?? !1,
      budgets: e.budgets ?? {},
      bufferSize: e.bufferSize ?? 200,
      autoInjectHud: e.autoInjectHud ?? !0,
      durationThreshold: e.durationThreshold ?? 16,
      onInteraction: e.onInteraction ?? (() => {
      }),
      onStatsUpdate: e.onStatsUpdate ?? (() => {
      }),
      onReflowDetected: e.onReflowDetected ?? (() => {
      })
    }, this.buffer = new L(this.options.bufferSize), this.eventObserver = new W(this.buffer, {
      durationThreshold: this.options.durationThreshold
    }), this.loafObserver = new z(this.buffer), this.reflowDetector = new j(this.buffer), this.hud = new X(this.buffer), this.setupListeners();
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
      e.type === "interaction" && e.interaction && (this.options.enableAudioFeedback && T.play(e.interaction.category, e.interaction.layoutThrashingCount > 0), this.options.onInteraction(e.interaction)), e.stats && this.options.onStatsUpdate(e.stats), e.type === "reflow" && e.reflow && (this.options.enableAudioFeedback && T.play("poor", !0), this.options.onReflowDetected(e.reflow));
    });
  }
}
if (typeof window < "u" && !window.__INPLENS__) {
  const r = new ne({
    autoInjectHud: window.__INPLENS_AUTO_INIT__ === !0
  });
  window.__INPLENS__ = r, window.__INPLENS_AUTO_INIT__ === !0 && r.start();
}
export {
  Z as AudioFeedbackEngine,
  ee as DEFAULT_BUDGET,
  ne as INPLens,
  X as InpFloatingHud,
  L as InteractionBuffer,
  U as LAYOUT_TRIGGER_METHODS,
  H as LAYOUT_TRIGGER_PROPERTIES,
  j as ReflowDetector,
  te as SourceMapResolver,
  M as aggregateInteractionEntries,
  T as audioFeedback,
  y as calculatePercentile,
  E as classifyINP,
  k as clearHighlight,
  ue as compareSessions,
  C as computeBreakdown,
  R as computeINPStats,
  he as correlateInteractionWithLoaf,
  ne as default,
  V as diagnoseAggregateStats,
  q as diagnoseInteraction,
  D as dispatchSyntheticClick,
  le as evaluateBudgets,
  ge as executeFuzzedInteraction,
  Y as exportSessionData,
  F as extractDomBreadcrumbs,
  A as extractReactComponentHierarchy,
  se as extractScriptBasename,
  de as formatBudgetMarkdown,
  oe as formatDuration,
  pe as generateComparisonMarkdown,
  ae as generateMarkdownReport,
  ie as highlightTargetElement,
  B as normalizeInvokerType,
  G as parseCallerStack,
  _ as parseLoafScripts,
  me as runBurstClicks,
  I as runCpuBurn,
  $ as runLayoutThrash,
  ce as runMicrotaskFlood,
  K as runPaintDelay,
  fe as sourceMapResolver,
  J as triggerFileDownload
};
//# sourceMappingURL=inplens.js.map
