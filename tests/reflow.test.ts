import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { InteractionBuffer } from '../src/core/buffer';
import { ReflowDetector, parseCallerStack } from '../src/dom/reflow_detector';

describe('Layout Thrashing Detector', () => {
  let buffer: InteractionBuffer;
  let detector: ReflowDetector;

  beforeEach(() => {
    buffer = new InteractionBuffer(50);
    detector = new ReflowDetector(buffer);
  });

  afterEach(() => {
    detector.stop();
  });

  it('parses caller stack traces correctly', () => {
    const mockStack = `Error: Reflow
      at ReflowDetector.handleReflowIncident (http://localhost:5173/src/dom/reflow_detector.ts:180:20)
      at HTMLElement.get offsetWidth (http://localhost:5173/src/dom/reflow_detector.ts:150:12)
      at updateBadLayout (http://localhost:5173/src/components/card.ts:85:22)
      at HTMLButtonElement.dispatch (http://localhost:5173/src/main.ts:12:5)`;

    const parsed = parseCallerStack(mockStack);
    expect(parsed.functionName).toBe('updateBadLayout');
    expect(parsed.sourceFile).toBe('card.ts');
    expect(parsed.sourceLine).toBe(85);
    expect(parsed.sourceCol).toBe(22);
  });

  it('detects forced synchronous reflow when reading geometry after a DOM write', () => {
    detector.start();

    const div = document.createElement('div');
    document.body.appendChild(div);

    expect(buffer.getReflows().length).toBe(0);

    // Write style
    div.setAttribute('style', 'width: 250px');

    // Read offsetWidth (geometry getter)
    const _w = div.offsetWidth;
    expect(_w).toBeDefined();

    // The incident should be recorded
    const reflows = buffer.getReflows();
    expect(reflows.length).toBe(1);
    expect(reflows[0].property).toBe('offsetWidth');
    expect(reflows[0].triggerWrite).toContain('setAttribute');

    document.body.removeChild(div);
  });
});
