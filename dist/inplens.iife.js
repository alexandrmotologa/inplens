var INPLens=(function(l){"use strict";var K=Object.defineProperty;var Z=(l,g,m)=>g in l?K(l,g,{enumerable:!0,configurable:!0,writable:!0,value:m}):l[g]=m;var d=(l,g,m)=>Z(l,typeof g!="symbol"?g+"":g,m);function g(n){const e=n.startTime,t=Math.max(e,n.processingStart),r=Math.max(t,n.processingEnd),o=e+n.duration,s=Math.max(0,t-e),c=Math.max(0,r-t),i=Math.max(0,o-r),a=Math.max(s+c+i,n.duration),u=Math.round(a*100)/100,h=Math.round(s*100)/100,f=Math.round(c*100)/100,b=Math.round(i*100)/100,I=u>0?Math.round(h/u*1e3)/10:0,p=u>0?Math.round(f/u*1e3)/10:0,E=u>0?Math.round(b/u*1e3)/10:0;return{inputDelay:h,processingDuration:f,presentationDelay:b,duration:u,inputDelayPercent:I,processingPercent:p,presentationPercent:E}}function m(n){return n<=200?"good":n<=500?"needs-improvement":"poor"}function z(n){return n>=1e3?`${(n/1e3).toFixed(2)}s`:`${Math.round(n)}ms`}function y(n,e){if(n.length===0)return 0;if(n.length===1)return n[0];const t=e/100*(n.length-1),r=Math.floor(t),o=Math.ceil(t),s=t-r;return Math.round((n[r]*(1-s)+n[o]*s)*100)/100}function T(n,e){if(e.length===0)throw new Error("Cannot aggregate empty event entries array");let t=e[0];for(let a=1;a<e.length;a++)e[a].duration>t.duration&&(t=e[a]);const r=g(t),o=t.name||e[0].name||"interaction",s=t.target||e[0].target||"unknown",c=t.targetTagName||e[0].targetTagName||"",i=Math.min(...e.map(a=>a.startTime));return{id:`interaction-${n}-${Math.round(i)}`,interactionId:n,type:o,target:s,targetTagName:c,timestamp:i,breakdown:r,category:m(r.duration),entries:[...e],loafEntries:[],layoutThrashingCount:0,reflowIncidents:[]}}function S(n){if(n.length===0)return{currentINP:0,currentCategory:"good",interactionCount:0,p50:0,p75:0,p90:0,p95:0,p99:0,max:0};const e=[...n].sort((c,i)=>i.breakdown.duration-c.breakdown.duration),t=[...n].map(c=>c.breakdown.duration).sort((c,i)=>c-i),r=Math.min(e.length-1,Math.floor(e.length/50)),s=e[r].breakdown.duration;return{currentINP:s,currentCategory:m(s),interactionCount:n.length,p50:y(t,50),p75:y(t,75),p90:y(t,90),p95:y(t,95),p99:y(t,99),max:e[0].breakdown.duration,worstInteraction:e[0]}}class ${constructor(e=200){d(this,"capacity");d(this,"interactions",[]);d(this,"reflows",[]);d(this,"loafs",[]);d(this,"listeners",new Set);d(this,"cachedStats",null);this.capacity=Math.max(10,e)}addOrUpdateInteraction(e){const t=this.interactions.findIndex(o=>o.interactionId===e.interactionId&&o.interactionId!==0);if(t>=0){const o=this.interactions[t];e.breakdown.duration>=o.breakdown.duration&&(this.interactions[t]={...e,loafEntries:[...o.loafEntries,...e.loafEntries],reflowIncidents:[...o.reflowIncidents,...e.reflowIncidents],layoutThrashingCount:o.layoutThrashingCount+e.layoutThrashingCount})}else this.interactions.length>=this.capacity&&this.interactions.shift(),this.interactions.push(e);this.cachedStats=null;const r=this.getStats();this.emit({type:"interaction",interaction:e,stats:r})}addReflowIncident(e){this.reflows.length>=this.capacity&&this.reflows.shift(),this.reflows.push(e);for(let t=this.interactions.length-1;t>=0;t--){const r=this.interactions[t],o=r.timestamp,s=o+r.breakdown.duration+50;if(e.timestamp>=o-20&&e.timestamp<=s){r.layoutThrashingCount+=1,r.reflowIncidents.push(e);break}}this.emit({type:"reflow",reflow:e,stats:this.getStats()})}addLoafRecord(e){this.loafs.length>=this.capacity&&this.loafs.shift(),this.loafs.push(e);const t=e.startTime,r=t+e.duration;for(let o=this.interactions.length-1;o>=0;o--){const s=this.interactions[o],c=s.timestamp,i=c+s.breakdown.duration;c<=r&&i>=t&&(s.loafEntries.some(u=>u.id===e.id)||s.loafEntries.push(e))}this.emit({type:"loaf",loaf:e,stats:this.getStats()})}getInteractions(){return[...this.interactions]}getReflows(){return[...this.reflows]}getLoafRecords(){return[...this.loafs]}getStats(){return this.cachedStats||(this.cachedStats=S(this.interactions)),this.cachedStats}clear(){this.interactions=[],this.reflows=[],this.loafs=[],this.cachedStats=null,this.emit({type:"clear",stats:this.getStats()})}subscribe(e){return this.listeners.add(e),()=>{this.listeners.delete(e)}}emit(e){for(const t of this.listeners)try{t(e)}catch(r){console.error("[INPLens] Buffer listener threw error:",r)}}}function U(n){if(!n)return"unknown";if(!(n instanceof Element))return"window";const e=[n.tagName.toLowerCase()];if(n.id)e.push(`#${n.id}`);else if(n.className&&typeof n.className=="string"){const o=n.className.trim().split(/\s+/).filter(s=>s&&!s.startsWith("inplens-")).slice(0,2);o.length>0&&e.push(`.${o.join(".")}`)}const t=n.getAttribute("type");t&&e.push(`[type="${t}"]`);const r=n.getAttribute("role");return r&&!n.id&&e.push(`[role="${r}"]`),e.join("")}class H{constructor(e,t={}){d(this,"buffer");d(this,"observer",null);d(this,"running",!1);d(this,"durationThreshold");d(this,"pendingEntriesByInteractionId",new Map);d(this,"debounceTimers",new Map);this.buffer=e,this.durationThreshold=t.durationThreshold??16}isSupported(){return typeof window<"u"&&typeof PerformanceObserver<"u"&&Array.isArray(PerformanceObserver.supportedEntryTypes)&&PerformanceObserver.supportedEntryTypes.includes("event")}start(){if(this.running||!this.isSupported())return!1;try{this.observer=new PerformanceObserver(e=>{const t=e.getEntries();for(const r of t)this.handlePerformanceEntry(r)});try{this.observer.observe({type:"event",buffered:!0,durationThreshold:this.durationThreshold})}catch{this.observer.observe({type:"event",buffered:!0})}return this.running=!0,!0}catch(e){return console.warn("[INPLens] Failed to initialize PerformanceObserver for event timing:",e),!1}}stop(){if(this.running){this.observer&&(this.observer.disconnect(),this.observer=null);for(const[e,t]of this.debounceTimers.entries())clearTimeout(t),this.flushInteraction(e);this.debounceTimers.clear(),this.pendingEntriesByInteractionId.clear(),this.running=!1}}isObserving(){return this.running}handlePerformanceEntry(e){if(!new Set(["pointerdown","pointerup","click","keydown","keyup","touchstart","touchend"]).has(e.name))return;const r=e.target,o=U(r),s=r?r.tagName.toLowerCase():"",c={name:e.name,entryType:e.entryType,startTime:e.startTime,duration:e.duration,processingStart:e.processingStart,processingEnd:e.processingEnd,interactionId:e.interactionId||0,cancelable:e.cancelable,target:o,targetTagName:s},i=c.interactionId>0?c.interactionId:Math.floor(c.startTime/50)+1e6,a=this.pendingEntriesByInteractionId.get(i)||[];a.push(c),this.pendingEntriesByInteractionId.set(i,a),this.debounceTimers.has(i)&&clearTimeout(this.debounceTimers.get(i));const u=setTimeout(()=>{this.flushInteraction(i),this.debounceTimers.delete(i)},60);this.debounceTimers.set(i,u)}flushInteraction(e){const t=this.pendingEntriesByInteractionId.get(e);if(!t||t.length===0)return;this.pendingEntriesByInteractionId.delete(e);const r=T(e,t);this.buffer.addOrUpdateInteraction(r)}}function j(n){if(!n)return"inline-script";try{const r=new URL(n,"http://localhost").pathname.split("/").filter(Boolean);return r.length>0?r[r.length-1]:n}catch{const e=n.match(/([^/?#]+)(?:[?#].*)?$/);return e?e[1]:n}}function P(n){if(!n)return"unknown";const e=n.toLowerCase();return e.includes("user-callback")||e.includes("callback")?"user-callback":e.includes("event-listener")||e.includes("listener")?"event-listener":e.includes("promise")?"promise-resolve":e.includes("timer")||e.includes("settimeout")||e.includes("setinterval")?"timer":e.includes("module")?"module-script":e.includes("classic")?"classic-script":"unknown"}function L(n){return!n||!Array.isArray(n)||n.length===0?[]:n.map(t=>{const r=t.sourceURL||"",o=t.sourceFunctionName&&t.sourceFunctionName.trim()!==""?t.sourceFunctionName.trim():t.invoker||"anonymous",s=typeof t.sourceCharPosition=="number"?t.sourceCharPosition:-1,c=Math.round((t.duration||0)*100)/100,i=Math.round((t.pauseDuration||0)*100)/100,a=Math.round((t.forcedStyleAndLayoutDuration||0)*100)/100,u=P(t.invokerType||t.invoker);return{sourceURL:r,sourceFunctionName:o,sourceCharPosition:s,invokerType:u,duration:c,pauseDuration:i,forcedStyleAndLayoutDuration:a}}).sort((t,r)=>r.duration-t.duration)}class G{constructor(e){d(this,"buffer");d(this,"observer",null);d(this,"running",!1);d(this,"idCounter",0);this.buffer=e}isSupported(){return typeof window<"u"&&typeof PerformanceObserver<"u"&&Array.isArray(PerformanceObserver.supportedEntryTypes)&&PerformanceObserver.supportedEntryTypes.includes("long-animation-frame")}start(){if(this.running||!this.isSupported())return!1;try{return this.observer=new PerformanceObserver(e=>{const t=e.getEntries();for(const r of t)this.handleLoafEntry(r)}),this.observer.observe({type:"long-animation-frame",buffered:!0}),this.running=!0,!0}catch(e){return console.warn("[INPLens] Failed to initialize PerformanceObserver for long-animation-frame:",e),!1}}stop(){this.running&&(this.observer&&(this.observer.disconnect(),this.observer=null),this.running=!1)}isObserving(){return this.running}handleLoafEntry(e){this.idCounter++;const t=L(e.scripts),r={id:`loaf-${this.idCounter}-${Math.round(e.startTime)}`,startTime:Math.round(e.startTime*100)/100,duration:Math.round(e.duration*100)/100,blockingDuration:Math.round((e.blockingDuration||Math.max(0,e.duration-50))*100)/100,renderStart:Math.round((e.renderStart||0)*100)/100,styleAndLayoutStart:Math.round((e.styleAndLayoutStart||0)*100)/100,scripts:t};this.buffer.addLoafRecord(r)}}const C=["offsetWidth","offsetHeight","offsetTop","offsetLeft","clientWidth","clientHeight","clientTop","clientLeft","scrollWidth","scrollHeight","scrollTop","scrollLeft","innerText"],R=["getBoundingClientRect","getClientRects"];function M(n){if(!n)return{sourceFile:"unknown",sourceLine:0,sourceCol:0,functionName:"anonymous"};const e=n.split(`
`).map(t=>t.trim());for(const t of e){if(t.includes("reflow_detector")||t.includes("inplens")||t.startsWith("Error")||t.includes("ReflowDetector"))continue;const r=t.match(/at\s+([^\s]+)\s+\((.+):(\d+):(\d+)\)/);if(r)return{functionName:r[1],sourceFile:r[2].split("/").pop()||r[2],sourceLine:parseInt(r[3],10),sourceCol:parseInt(r[4],10)};const o=t.match(/at\s+(.+):(\d+):(\d+)/);if(o)return{functionName:"anonymous",sourceFile:o[1].split("/").pop()||o[1],sourceLine:parseInt(o[2],10),sourceCol:parseInt(o[3],10)}}return{sourceFile:"application.js",sourceLine:1,sourceCol:1,functionName:"eventHandler"}}class N{constructor(e){d(this,"buffer");d(this,"running",!1);d(this,"hasPendingDomWrite",!1);d(this,"lastWriteDescription","");d(this,"incidentCounter",0);d(this,"rafId",null);d(this,"originalGetters",new Map);d(this,"originalMethods",new Map);d(this,"originalClassListMethods",new Map);d(this,"originalSetAttribute",null);this.buffer=e}isSupported(){return typeof window<"u"&&typeof HTMLElement<"u"}start(){return this.running||!this.isSupported()?!1:(this.patchDomWrites(),this.patchDomReads(),this.scheduleRafReset(),this.running=!0,!0)}stop(){this.running&&(this.restoreDomReads(),this.restoreDomWrites(),this.rafId!==null&&typeof cancelAnimationFrame<"u"&&(cancelAnimationFrame(this.rafId),this.rafId=null),this.running=!1)}isDetecting(){return this.running}recordManualWrite(e="manual-mutation"){this.hasPendingDomWrite=!0,this.lastWriteDescription=e}scheduleRafReset(){if(typeof requestAnimationFrame>"u")return;const e=()=>{this.hasPendingDomWrite=!1,this.lastWriteDescription="",this.running&&(this.rafId=requestAnimationFrame(e))};this.rafId=requestAnimationFrame(e)}patchDomWrites(){if(typeof Element>"u")return;const e=Element.prototype.setAttribute;this.originalSetAttribute=e;const t=this;if(Element.prototype.setAttribute=function(r,o){return(r==="style"||r==="class")&&(t.hasPendingDomWrite=!0,t.lastWriteDescription=`setAttribute('${r}')`),e.call(this,r,o)},typeof DOMTokenList<"u"){const r=["add","remove","toggle","replace"];for(const o of r){const s=DOMTokenList.prototype[o];typeof s=="function"&&(this.originalClassListMethods.set(o,s),DOMTokenList.prototype[o]=function(...c){return t.hasPendingDomWrite=!0,t.lastWriteDescription=`classList.${o}()`,s.apply(this,c)})}}}patchDomReads(){if(typeof HTMLElement>"u")return;const e=this;for(const t of C){const r=Object.getOwnPropertyDescriptor(HTMLElement.prototype,t);r&&r.get&&(this.originalGetters.set(t,r),Object.defineProperty(HTMLElement.prototype,t,{get(){return e.hasPendingDomWrite&&e.handleReflowIncident(t),r.get.call(this)},configurable:!0,enumerable:r.enumerable}))}for(const t of R){const r=Element.prototype[t];typeof r=="function"&&(this.originalMethods.set(t,r),Element.prototype[t]=function(...o){return e.hasPendingDomWrite&&e.handleReflowIncident(`${t}()`),r.apply(this,o)})}}handleReflowIncident(e){this.incidentCounter++;const t=typeof performance<"u"?performance.now():Date.now(),r=new Error().stack,o=M(r),s={id:`reflow-${this.incidentCounter}-${Math.round(t)}`,timestamp:Math.round(t*100)/100,property:e,triggerWrite:this.lastWriteDescription||"DOM style/class mutation",callerStack:r||"",sourceFile:o.sourceFile,sourceLine:o.sourceLine,sourceCol:o.sourceCol,durationEstimateMs:8.5};this.hasPendingDomWrite=!1,this.buffer.addReflowIncident(s)}restoreDomWrites(){if(this.originalSetAttribute&&typeof Element<"u"&&(Element.prototype.setAttribute=this.originalSetAttribute,this.originalSetAttribute=null),typeof DOMTokenList<"u"){for(const[e,t]of this.originalClassListMethods.entries())DOMTokenList.prototype[e]=t;this.originalClassListMethods.clear()}}restoreDomReads(){if(typeof HTMLElement<"u"){for(const[e,t]of this.originalGetters.entries())Object.defineProperty(HTMLElement.prototype,e,t);this.originalGetters.clear()}if(typeof Element<"u"){for(const[e,t]of this.originalMethods.entries())Element.prototype[e]=t;this.originalMethods.clear()}}}function O(n){var c;const{breakdown:e,layoutThrashingCount:t,reflowIncidents:r,loafEntries:o}=n,s=[];if(t>0){const i=r[0],a=i!=null&&i.sourceFile?` in ${i.sourceFile}:${i.sourceLine}`:"";s.push({id:`rule-reflow-${n.id}`,phase:"reflow",severity:"critical",title:"Forced Synchronous Layout (Layout Thrashing)",message:`Detected ${t} forced synchronous reflow(s)${a}. Reading '${(i==null?void 0:i.property)||"geometry"}' immediately after modifying styles forces the browser to synchronously recalculate the entire page layout.`,codeSnippet:`// Anti-pattern:
element.style.width = '100px';
const h = element.offsetHeight; // Forces layout recalculation!

// Correct: Batch reads before writes
const h = element.offsetHeight;
element.style.width = '100px';`})}if(e.processingPercent>=45||e.processingDuration>120){const i=(c=o[0])==null?void 0:c.scripts[0],a=i?` Function: '${i.sourceFunctionName}()'`:"";s.push({id:`rule-proc-${n.id}`,phase:"processing",severity:e.processingDuration>250?"critical":"warning",title:"Heavy JavaScript Event Callback Execution",message:`Event handlers took ${e.processingDuration}ms (${e.processingPercent}% of latency).${a} Synchronous JavaScript execution froze the main thread and delayed the response.`,codeSnippet:`// Yield main thread execution to allow the browser to paint:
async function handleInteraction() {
  prepareState();
  if ('scheduler' in window && 'yield' in (window as any).scheduler) {
    await (window as any).scheduler.yield();
  } else {
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  executeHeavyWork();
}`})}return(e.presentationPercent>=40||e.presentationDelay>100)&&s.push({id:`rule-pres-${n.id}`,phase:"presentation",severity:e.presentationDelay>200?"critical":"warning",title:"Excessive Presentation & Paint Delay",message:`Frame rendering took ${e.presentationDelay}ms (${e.presentationPercent}% of latency) after handlers finished. This usually indicates heavy DOM mutations, complex CSS selector matching, or expensive paint effects.`,codeSnippet:`// Optimize rendering performance:
// 1. Offload off-screen rendering:
.heavy-container {
  content-visibility: auto;
  contain-intrinsic-size: 0 500px;
}

// 2. Restrict animations strictly to composite properties:
// Prefer 'transform' and 'opacity' over 'top', 'left', 'width', 'height'`}),(e.inputDelayPercent>=35||e.inputDelay>80)&&s.push({id:`rule-input-${n.id}`,phase:"input",severity:e.inputDelay>150?"critical":"warning",title:"High Input Delay (Event Queue Contention)",message:`The user interacted, but the browser took ${e.inputDelay}ms before running the handler. The main thread was busy servicing background timers, unbatched promises, or heavy framework re-renders.`,codeSnippet:`// Break down long background tasks so user input is prioritized:
function scheduleNonCriticalTask(taskFn) {
  if ('requestIdleCallback' in window) {
    requestIdleCallback(() => taskFn());
  } else {
    setTimeout(taskFn, 50);
  }
}`}),s}function F(n,e){return n.interactionCount===0||n.currentINP<=200?[{id:"rule-optimal",phase:"processing",severity:"info",title:"INP Within Optimal Range",message:`Current INP is ${n.currentINP}ms, meeting Google's Core Web Vitals threshold (<= 200ms).`}]:e?O(e):[]}function A(n){return{version:"1.0.0",exportedAt:new Date().toISOString(),url:typeof window<"u"?window.location.href:"",userAgent:typeof navigator<"u"?navigator.userAgent:"",stats:n.getStats(),interactions:n.getInteractions(),reflows:n.getReflows(),loafs:n.getLoafRecords()}}function Y(n){const{stats:e,reflows:t,loafs:r,exportedAt:o,url:s}=n,c=F(e,e.worstInteraction);let i=`# INPLens Diagnostic Audit Report

`;if(i+=`Exported: ${o}
`,i+=`Target URL: ${s||"N/A"}

`,i+=`## 1. Core Web Vitals INP Summary

`,i+=`| Metric | Value | Rating |
`,i+=`| :--- | :--- | :--- |
`,i+=`| **Current INP** | **${e.currentINP}ms** | **${e.currentCategory.toUpperCase()}** |
`,i+=`| p50 (Median) | ${e.p50}ms | ${e.p50<=200?"Good":"Needs Work"} |
`,i+=`| p75 | ${e.p75}ms | ${e.p75<=200?"Good":"Needs Work"} |
`,i+=`| p90 | ${e.p90}ms | ${e.p90<=200?"Good":"Needs Work"} |
`,i+=`| p95 | ${e.p95}ms | ${e.p95<=200?"Good":"Needs Work"} |
`,i+=`| Max Latency | ${e.max}ms | - |
`,i+=`| Recorded Interactions | ${e.interactionCount} | - |

`,e.worstInteraction){const a=e.worstInteraction;i+=`## 2. Worst Interaction Breakdown

`,i+=`- **Target Element**: \`${a.target}\`
`,i+=`- **Event Type**: \`${a.type}\`
`,i+=`- **Total Latency**: ${a.breakdown.duration}ms
`,i+=`- **Phase Decomposition**:
`,i+=`  - Input Delay: ${a.breakdown.inputDelay}ms (${a.breakdown.inputDelayPercent}%)
`,i+=`  - Processing Time: ${a.breakdown.processingDuration}ms (${a.breakdown.processingPercent}%)
`,i+=`  - Presentation Delay: ${a.breakdown.presentationDelay}ms (${a.breakdown.presentationPercent}%)

`}if(i+=`## 3. Layout Thrashing Audit

`,i+=`Total forced synchronous reflow incidents: **${t.length}**

`,t.length>0){i+=`| Property | Trigger Write | Call Site |
`,i+=`| :--- | :--- | :--- |
`;for(const a of t.slice(0,10)){const u=a.sourceFile?`${a.sourceFile}:${a.sourceLine}`:"unknown";i+=`| \`${a.property}\` | \`${a.triggerWrite}\` | \`${u}\` |
`}i+=`
`}if(i+=`## 4. Long Animation Frames (LoAF)

`,i+=`Total frames exceeding 50ms: **${r.length}**

`,r.length>0){i+=`| Frame Duration | Blocking | Culprit Function | Script File |
`,i+=`| :--- | :--- | :--- | :--- |
`;for(const a of r.slice(0,10)){const u=a.scripts[0],h=(u==null?void 0:u.sourceFunctionName)||"anonymous",f=u!=null&&u.sourceURL?u.sourceURL.split("/").pop():"inline";i+=`| ${a.duration}ms | ${a.blockingDuration}ms | \`${h}()\` | \`${f}\` |
`}i+=`
`}i+=`## 5. Remediation Recommendations

`;for(const a of c)i+=`### [${a.severity.toUpperCase()}] ${a.title}

`,i+=`${a.message}

`,a.codeSnippet&&(i+=`\`\`\`typescript
${a.codeSnippet}
\`\`\`

`);return i}function B(n,e,t){if(typeof window>"u"||typeof document>"u")return;const r=new Blob([n],{type:t}),o=URL.createObjectURL(r),s=document.createElement("a");s.href=o,s.download=e,document.body.appendChild(s),s.click(),document.body.removeChild(s),URL.revokeObjectURL(o)}function v(n){const e=performance.now();let t=0;for(;performance.now()-e<n;)t+=Math.sqrt(Math.random()*1e4);typeof window<"u"&&(window.__inplens_dummy__=t)}function x(n=25){if(typeof document>"u")return;const e=document.createElement("div");e.style.position="fixed",e.style.top="-9999px",e.style.left="-9999px",e.style.width="200px",e.style.height="200px";const t=[];for(let r=0;r<8;r++){const o=document.createElement("div");o.textContent=`Thrash Child ${r}`,e.appendChild(o),t.push(o)}document.body.appendChild(e);try{for(let r=0;r<n;r++)for(const o of t){o.style.width=`${100+r%20}px`,o.style.marginTop=`${r%5}px`;const s=o.offsetWidth,c=o.clientHeight,i=o.getBoundingClientRect();(s<0||c<0||i.width<0)&&console.log("unused")}}finally{document.body.removeChild(e)}}function W(n=400){return new Promise(e=>{if(typeof document>"u"){e();return}const t=document.createElement("div");t.id="inplens-paint-stress",t.style.position="fixed",t.style.bottom="10px",t.style.left="10px",t.style.width="300px",t.style.height="150px",t.style.overflow="hidden",t.style.opacity="0.99",t.style.pointerEvents="none";for(let r=0;r<n;r++){const o=document.createElement("div");o.style.width="10px",o.style.height="10px",o.style.display="inline-block",o.style.boxShadow="0 4px 12px rgba(0,0,0,0.5), inset 0 2px 4px rgba(255,255,255,0.2)",o.style.borderRadius="50%",o.style.backgroundColor=`hsl(${r*15%360}, 80%, 50%)`,t.appendChild(o)}document.body.appendChild(t),requestAnimationFrame(()=>{requestAnimationFrame(()=>{t.parentNode&&t.parentNode.removeChild(t),e()})})})}async function q(n=15e3){let e=0;function t(){return e++,e>=n?Promise.resolve():Promise.resolve().then(t)}await t()}const J=`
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
`;class _{constructor(e){d(this,"buffer");d(this,"hostEl",null);d(this,"shadowRoot",null);d(this,"isDrawerOpen",!1);d(this,"unsubscribe",null);this.buffer=e}mount(){if(typeof document>"u"||this.hostEl)return;this.hostEl=document.createElement("div"),this.hostEl.id="inplens-hud-host",this.shadowRoot=this.hostEl.attachShadow({mode:"open"});const e=document.createElement("style");e.textContent=J,this.shadowRoot.appendChild(e);const t=document.createElement("div");t.className="hud-container",t.id="hud-container",this.shadowRoot.appendChild(t),document.body.appendChild(this.hostEl),this.render(),this.unsubscribe=this.buffer.subscribe(()=>{this.render()})}unmount(){this.unsubscribe&&(this.unsubscribe(),this.unsubscribe=null),this.hostEl&&this.hostEl.parentNode&&(this.hostEl.parentNode.removeChild(this.hostEl),this.hostEl=null,this.shadowRoot=null)}toggleDrawer(e){this.isDrawerOpen=typeof e=="boolean"?e:!this.isDrawerOpen,this.render()}render(){if(!this.shadowRoot)return;const e=this.shadowRoot.getElementById("hud-container");if(!e)return;const t=this.buffer.getStats(),r=this.buffer.getInteractions(),o=this.buffer.getReflows(),s=t.worstInteraction;let c="";if(this.isDrawerOpen){const p=s?s.breakdown:{inputDelay:0,processingDuration:0,presentationDelay:0,duration:0,inputDelayPercent:33,processingPercent:34,presentationPercent:33},E=[...r].slice(-5).reverse().map(w=>`
          <div class="interaction-item">
            <span class="item-target" title="${w.target}">${w.type} on ${w.target}</span>
            <span class="item-latency ${w.category}">${Math.round(w.breakdown.duration)}ms</span>
          </div>`).join("");c=`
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
                <span>Phase Breakdown (${s?"Worst Event":"Idle"})</span>
                <span>${p.duration}ms</span>
              </div>
              <div class="phase-bar-track">
                <div class="phase-bar-input" style="width: ${p.inputDelayPercent}%" title="Input Delay: ${p.inputDelay}ms"></div>
                <div class="phase-bar-proc" style="width: ${p.processingPercent}%" title="Processing Time: ${p.processingDuration}ms"></div>
                <div class="phase-bar-pres" style="width: ${p.presentationPercent}%" title="Presentation Delay: ${p.presentationDelay}ms"></div>
              </div>
              <div class="phase-legend">
                <span>Input: ${p.inputDelay}ms</span>
                <span>Proc: ${p.processingDuration}ms</span>
                <span>Pres: ${p.presentationDelay}ms</span>
              </div>
            </div>

            <div class="interaction-list">
              <div class="list-heading">Recent Interactions (${r.length})</div>
              ${E||'<div style="color: #64748b; font-size: 11px; padding: 4px;">No interactions recorded yet. Click or type anywhere.</div>'}
            </div>
          </div>

          <div class="drawer-footer">
            <button class="hud-btn" id="hud-stress-cpu" title="Burn CPU for 180ms">Stress CPU</button>
            <button class="hud-btn" id="hud-stress-thrash" title="Run layout thrashing loop">Thrash</button>
            <button class="hud-btn" id="hud-export-json" title="Download Session JSON">Export</button>
            <button class="hud-btn" id="hud-clear-btn" title="Clear recorded history">Clear</button>
          </div>
        </div>
      `}const i=`
      <div class="hud-pill" id="hud-toggle-pill" title="Click to inspect INP diagnostics">
        <div class="hud-indicator ${t.currentCategory}"></div>
        <span class="hud-title">INP</span>
        <span class="hud-value">${Math.round(t.currentINP)}ms</span>
        ${o.length>0?`<span class="hud-reflow-badge">${o.length} Reflows</span>`:""}
      </div>
    `;e.innerHTML=c+i;const a=this.shadowRoot.getElementById("hud-toggle-pill");a&&(a.onclick=()=>this.toggleDrawer());const u=this.shadowRoot.getElementById("hud-close-btn");u&&(u.onclick=()=>this.toggleDrawer(!1));const h=this.shadowRoot.getElementById("hud-stress-cpu");h&&(h.onclick=()=>v(180));const f=this.shadowRoot.getElementById("hud-stress-thrash");f&&(f.onclick=()=>x(20));const b=this.shadowRoot.getElementById("hud-export-json");b&&(b.onclick=()=>{const p=A(this.buffer);B(JSON.stringify(p,null,2),`inplens-session-${Date.now()}.json`,"application/json")});const I=this.shadowRoot.getElementById("hud-clear-btn");I&&(I.onclick=()=>this.buffer.clear())}}function V(n,e=[]){const t=n.loafEntries.length>0?n.loafEntries:e,r=n.timestamp,o=r+n.breakdown.duration,s=t.filter(h=>{const f=h.startTime,b=f+h.duration;return r<=b+20&&o>=f-20});if(s.length===0)return{interactionId:n.interactionId,interactionDuration:n.breakdown.duration,attributionConfidence:"none",summary:"No overlapping Long Animation Frame recorded for this interaction."};s.sort((h,f)=>f.duration-h.duration);const c=s[0];if(c.scripts.length===0)return{interactionId:n.interactionId,interactionDuration:n.breakdown.duration,associatedLoaf:c,attributionConfidence:"low",summary:`Overlapping frame lasted ${c.duration}ms, but no script details were captured by the browser.`};const i=c.scripts[0],a=i.sourceFunctionName||"anonymous",u=i.sourceURL?i.sourceURL.split("/").pop():"inline";return{interactionId:n.interactionId,interactionDuration:n.breakdown.duration,culpritScript:i,associatedLoaf:c,attributionConfidence:i.duration>30?"high":"medium",summary:`Main thread blocked for ${i.duration}ms by ${a}() in ${u} (${i.invokerType}).`}}function k(n){const e=n.getBoundingClientRect(),t=e.left+e.width/2,r=e.top+e.height/2,o=new PointerEvent("pointerdown",{bubbles:!0,cancelable:!0,clientX:t,clientY:r,pointerId:1,pointerType:"mouse"}),s=new PointerEvent("pointerup",{bubbles:!0,cancelable:!0,clientX:t,clientY:r,pointerId:1,pointerType:"mouse"}),c=new MouseEvent("click",{bubbles:!0,cancelable:!0,clientX:t,clientY:r});n.dispatchEvent(o),n.dispatchEvent(s),n.dispatchEvent(c)}function Q(n,e=8,t=30){return new Promise(r=>{let o=0;const s=setInterval(()=>{k(n),o++,o>=e&&(clearInterval(s),r())},t)})}async function X(n,e){const t=()=>{switch(e.workloadType){case"cpu":v(e.durationMs??180);break;case"thrash":x(25);break;case"paint":W(500);break;case"composite":x(15),v(e.durationMs??120);break}};n.addEventListener("click",t,{once:!0}),k(n)}class D{constructor(e={}){d(this,"buffer");d(this,"eventObserver");d(this,"loafObserver");d(this,"reflowDetector");d(this,"hud");d(this,"options");d(this,"isRunning",!1);this.options={enableLoaf:e.enableLoaf??!0,enableReflowDetector:e.enableReflowDetector??!0,bufferSize:e.bufferSize??200,autoInjectHud:e.autoInjectHud??!0,durationThreshold:e.durationThreshold??16,onInteraction:e.onInteraction??(()=>{}),onStatsUpdate:e.onStatsUpdate??(()=>{}),onReflowDetected:e.onReflowDetected??(()=>{})},this.buffer=new $(this.options.bufferSize),this.eventObserver=new H(this.buffer,{durationThreshold:this.options.durationThreshold}),this.loafObserver=new G(this.buffer),this.reflowDetector=new N(this.buffer),this.hud=new _(this.buffer),this.setupListeners()}start(){return this.isRunning||(this.eventObserver.start(),this.options.enableLoaf&&this.loafObserver.start(),this.options.enableReflowDetector&&this.reflowDetector.start(),this.options.autoInjectHud&&this.hud.mount(),this.isRunning=!0),!0}stop(){this.isRunning&&(this.eventObserver.stop(),this.loafObserver.stop(),this.reflowDetector.stop(),this.hud.unmount(),this.isRunning=!1)}getStats(){return this.buffer.getStats()}getInteractions(){return this.buffer.getInteractions()}getReflows(){return this.buffer.getReflows()}clear(){this.buffer.clear()}setupListeners(){this.buffer.subscribe(e=>{e.type==="interaction"&&e.interaction&&this.options.onInteraction(e.interaction),e.stats&&this.options.onStatsUpdate(e.stats),e.type==="reflow"&&e.reflow&&this.options.onReflowDetected(e.reflow)})}}if(typeof window<"u"&&!window.__INPLENS__){const n=new D({autoInjectHud:window.__INPLENS_AUTO_INIT__===!0});window.__INPLENS__=n,window.__INPLENS_AUTO_INIT__===!0&&n.start()}return l.INPLens=D,l.InpFloatingHud=_,l.InteractionBuffer=$,l.LAYOUT_TRIGGER_METHODS=R,l.LAYOUT_TRIGGER_PROPERTIES=C,l.ReflowDetector=N,l.aggregateInteractionEntries=T,l.calculatePercentile=y,l.classifyINP=m,l.computeBreakdown=g,l.computeINPStats=S,l.correlateInteractionWithLoaf=V,l.default=D,l.diagnoseAggregateStats=F,l.diagnoseInteraction=O,l.dispatchSyntheticClick=k,l.executeFuzzedInteraction=X,l.exportSessionData=A,l.extractScriptBasename=j,l.formatDuration=z,l.generateMarkdownReport=Y,l.normalizeInvokerType=P,l.parseCallerStack=M,l.parseLoafScripts=L,l.runBurstClicks=Q,l.runCpuBurn=v,l.runLayoutThrash=x,l.runMicrotaskFlood=q,l.runPaintDelay=W,l.triggerFileDownload=B,Object.defineProperties(l,{__esModule:{value:!0},[Symbol.toStringTag]:{value:"Module"}}),l})({});
//# sourceMappingURL=inplens.iife.js.map
