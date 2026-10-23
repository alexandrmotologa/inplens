/**
 * Real synthetic workloads for testing and validating INPLens under heavy main thread contention.
 */

/**
 * Synchronously blocks the JavaScript main thread for the specified duration.
 * Directly simulates heavy computation, expensive regex, or massive JSON deserialization.
 */
export function runCpuBurn(durationMs: number): void {
  const start = performance.now();
  let dummy = 0;
  while (performance.now() - start < durationMs) {
    // Perform compute to prevent JIT compiler from optimizing away the loop
    dummy += Math.sqrt(Math.random() * 10000);
  }
  // Store dummy in window to avoid dead code elimination
  if (typeof window !== 'undefined') {
    (window as any).__inplens_dummy__ = dummy;
  }
}

/**
 * Triggers forced synchronous layout thrashing by interleaving DOM writes and reads.
 */
export function runLayoutThrash(iterations = 25): void {
  if (typeof document === 'undefined') return;

  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.top = '-9999px';
  container.style.left = '-9999px';
  container.style.width = '200px';
  container.style.height = '200px';

  const children: HTMLDivElement[] = [];
  for (let i = 0; i < 8; i++) {
    const child = document.createElement('div');
    child.textContent = `Thrash Child ${i}`;
    container.appendChild(child);
    children.push(child);
  }
  document.body.appendChild(container);

  try {
    for (let i = 0; i < iterations; i++) {
      for (const el of children) {
        // Write: invalidate layout
        el.style.width = `${100 + (i % 20)}px`;
        el.style.marginTop = `${(i % 5)}px`;
        // Read: force synchronous reflow immediately
        const _w = el.offsetWidth;
        const _h = el.clientHeight;
        const _rect = el.getBoundingClientRect();
        if (_w < 0 || _h < 0 || _rect.width < 0) {
          console.log('unused');
        }
      }
    }
  } finally {
    document.body.removeChild(container);
  }
}

/**
 * Injects DOM elements with complex styles to induce presentation and paint delays.
 */
export function runPaintDelay(elementCount = 400): Promise<void> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve();
      return;
    }

    const container = document.createElement('div');
    container.id = 'inplens-paint-stress';
    container.style.position = 'fixed';
    container.style.bottom = '10px';
    container.style.left = '10px';
    container.style.width = '300px';
    container.style.height = '150px';
    container.style.overflow = 'hidden';
    container.style.opacity = '0.99';
    container.style.pointerEvents = 'none';

    for (let i = 0; i < elementCount; i++) {
      const box = document.createElement('div');
      box.style.width = '10px';
      box.style.height = '10px';
      box.style.display = 'inline-block';
      box.style.boxShadow = '0 4px 12px rgba(0,0,0,0.5), inset 0 2px 4px rgba(255,255,255,0.2)';
      box.style.borderRadius = '50%';
      box.style.backgroundColor = `hsl(${(i * 15) % 360}, 80%, 50%)`;
      container.appendChild(box);
    }

    document.body.appendChild(container);

    // Remove in next animation frame
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (container.parentNode) {
          container.parentNode.removeChild(container);
        }
        resolve();
      });
    });
  });
}

/**
 * Floods the microtask queue with chained promises, delaying next paint presentation.
 */
export async function runMicrotaskFlood(depth = 15000): Promise<void> {
  let count = 0;
  function recurse(): Promise<void> {
    count++;
    if (count >= depth) return Promise.resolve();
    return Promise.resolve().then(recurse);
  }
  await recurse();
}
