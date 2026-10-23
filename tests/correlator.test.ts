import { describe, it, expect } from 'vitest';
import { correlateInteractionWithLoaf } from '../src/loaf/frame_correlator';
import { InteractionRecord, LoafRecord } from '../src/core/types';

describe('LoAF Correlator', () => {
  it('correlates an interaction with overlapping Long Animation Frame and extracts culprit script', () => {
    const interaction: InteractionRecord = {
      id: 'int-1',
      interactionId: 101,
      type: 'click',
      target: 'button#filter',
      targetTagName: 'button',
      timestamp: 2000,
      breakdown: {
        inputDelay: 10,
        processingDuration: 180,
        presentationDelay: 30,
        duration: 220,
        inputDelayPercent: 4.5,
        processingPercent: 81.8,
        presentationPercent: 13.7,
      },
      category: 'needs-improvement',
      entries: [],
      loafEntries: [],
      layoutThrashingCount: 0,
      reflowIncidents: [],
    };

    const loaf: LoafRecord = {
      id: 'loaf-1',
      startTime: 1980,
      duration: 240, // 1980 to 2220 covers interaction 2000 to 2220
      blockingDuration: 190,
      renderStart: 2190,
      styleAndLayoutStart: 2200,
      scripts: [
        {
          sourceURL: 'http://localhost:5173/src/components/DataTable.tsx',
          sourceFunctionName: 'filterRowsByPrice',
          sourceCharPosition: 1420,
          invokerType: 'event-listener',
          duration: 175,
          pauseDuration: 0,
          forcedStyleAndLayoutDuration: 0,
        },
      ],
    };

    const result = correlateInteractionWithLoaf(interaction, [loaf]);

    expect(result.attributionConfidence).toBe('high');
    expect(result.culpritScript?.sourceFunctionName).toBe('filterRowsByPrice');
    expect(result.culpritScript?.duration).toBe(175);
    expect(result.summary).toContain('filterRowsByPrice');
    expect(result.summary).toContain('DataTable.tsx');
  });

  it('handles interactions with no matching LoAF gracefully', () => {
    const interaction: InteractionRecord = {
      id: 'int-2',
      interactionId: 102,
      type: 'click',
      target: 'button#ok',
      targetTagName: 'button',
      timestamp: 5000,
      breakdown: {
        inputDelay: 2,
        processingDuration: 5,
        presentationDelay: 3,
        duration: 10,
        inputDelayPercent: 20,
        processingPercent: 50,
        presentationPercent: 30,
      },
      category: 'good',
      entries: [],
      loafEntries: [],
      layoutThrashingCount: 0,
      reflowIncidents: [],
    };

    const result = correlateInteractionWithLoaf(interaction, []);
    expect(result.attributionConfidence).toBe('none');
    expect(result.culpritScript).toBeUndefined();
  });
});
