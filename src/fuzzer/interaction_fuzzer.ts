import { runCpuBurn, runLayoutThrash, runPaintDelay } from './workloads';

export interface FuzzScenarioOptions {
  workloadType: 'cpu' | 'thrash' | 'paint' | 'composite';
  durationMs?: number;
  clickBurstCount?: number;
}

/**
 * Dispatches a synthetic pointer/click sequence to an element.
 */
export function dispatchSyntheticClick(element: HTMLElement): void {
  const rect = element.getBoundingClientRect();
  const clientX = rect.left + rect.width / 2;
  const clientY = rect.top + rect.height / 2;

  const pointerDown = new PointerEvent('pointerdown', {
    bubbles: true,
    cancelable: true,
    clientX,
    clientY,
    pointerId: 1,
    pointerType: 'mouse',
  });

  const pointerUp = new PointerEvent('pointerup', {
    bubbles: true,
    cancelable: true,
    clientX,
    clientY,
    pointerId: 1,
    pointerType: 'mouse',
  });

  const click = new MouseEvent('click', {
    bubbles: true,
    cancelable: true,
    clientX,
    clientY,
  });

  element.dispatchEvent(pointerDown);
  element.dispatchEvent(pointerUp);
  element.dispatchEvent(click);
}

/**
 * Runs a rapid burst of automated user interactions.
 */
export function runBurstClicks(
  target: HTMLElement,
  count = 8,
  intervalMs = 30
): Promise<void> {
  return new Promise((resolve) => {
    let fired = 0;
    const timer = setInterval(() => {
      dispatchSyntheticClick(target);
      fired++;
      if (fired >= count) {
        clearInterval(timer);
        resolve();
      }
    }, intervalMs);
  });
}

/**
 * Executes a simulated user interaction while executing a heavy workload during the handler.
 */
export async function executeFuzzedInteraction(
  target: HTMLElement,
  options: FuzzScenarioOptions
): Promise<void> {
  const handler = () => {
    switch (options.workloadType) {
      case 'cpu':
        runCpuBurn(options.durationMs ?? 180);
        break;
      case 'thrash':
        runLayoutThrash(25);
        break;
      case 'paint':
        runPaintDelay(500);
        break;
      case 'composite':
        runLayoutThrash(15);
        runCpuBurn(options.durationMs ?? 120);
        break;
    }
  };

  target.addEventListener('click', handler, { once: true });
  dispatchSyntheticClick(target);
}
