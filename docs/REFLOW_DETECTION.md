# Forced Synchronous Layout & Layout Thrashing

Layout thrashing occurs when JavaScript repeatedly modifies the DOM and queries layout geometry before the browser has a chance to execute its normal rendering pipeline.

---

## 1. Mechanics of Layout Thrashing

Normally, browsers batch DOM changes and calculate style and layout once per animation frame (typically every 16.6ms at 60Hz):

```
Write Style -> Write Class -> [ Frame End ] -> Batch Style Recalc & Layout -> Paint
```

When a layout geometry getter is called immediately after a write, the browser must synchronously calculate styles and compute layout right away to return an accurate value:

```
Write Style -> Read offsetWidth -> [ FORCED SYNCHRONOUS REFLOW ]
Write Style -> Read offsetHeight -> [ FORCED SYNCHRONOUS REFLOW ]
Write Style -> Read clientWidth -> [ FORCED SYNCHRONOUS REFLOW ]
```

In a loop of 50 elements, this forces 50 separate synchronous layouts in a single frame. A single forced reflow can cost between 5ms and 30ms, causing immediate frame drops and INP spikes above 500ms.

---

## 2. Trigger Properties Monitored by INPLens

INPLens instruments the following DOM properties and methods:

### Element Geometry Properties
- `offsetWidth`, `offsetHeight`, `offsetTop`, `offsetLeft`
- `clientWidth`, `clientHeight`, `clientTop`, `clientLeft`
- `scrollWidth`, `scrollHeight`, `scrollTop`, `scrollLeft`
- `innerText`

### Element Geometry Methods
- `getBoundingClientRect()`
- `getClientRects()`

---

## 3. Detection Strategy in INPLens

1. **Write Monitoring**: INPLens intercepts `Element.prototype.setAttribute` (when `style` or `class` is changed) and `DOMTokenList.prototype` methods (`add`, `remove`, `toggle`). When any of these are invoked, INPLens marks a pending write flag.
2. **Read Interception**: When any geometry getter or method is accessed while the pending write flag is true, INPLens creates a `ReflowIncident`.
3. **Call Stack Capture**: INPLens uses `new Error().stack` to isolate the calling function, file name, line, and column.
4. **Frame Synchronization**: A `requestAnimationFrame` tick resets the pending write flag after each browser frame, ensuring that reads occurring in a subsequent clean frame are not falsely flagged.

---

## 4. Remediation Pattern

### Anti-Pattern
```typescript
// Triggers layout thrashing:
for (const card of cards) {
  card.style.width = '200px'; // Write (marks layout dirty)
  const h = card.offsetHeight; // Read (forces immediate synchronous layout!)
  card.style.height = `${h * 1.2}px`;
}
```

### Remediated Pattern
```typescript
// 1. Batch all reads first:
const heights = cards.map((card) => card.offsetHeight);

// 2. Batch all writes together:
cards.forEach((card, index) => {
  card.style.width = '200px';
  card.style.height = `${heights[index] * 1.2}px`;
});
```
