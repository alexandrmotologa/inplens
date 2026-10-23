import { InteractionRecord, LoafRecord, LoafScriptRecord } from '../core/types';

export interface InteractionAttribution {
  interactionId: number;
  interactionDuration: number;
  culpritScript?: LoafScriptRecord;
  associatedLoaf?: LoafRecord;
  attributionConfidence: 'high' | 'medium' | 'low' | 'none';
  summary: string;
}

/**
 * Correlates an InteractionRecord with associated LoAF entries to identify the culprit script.
 */
export function correlateInteractionWithLoaf(
  interaction: InteractionRecord,
  availableLoafs: LoafRecord[] = []
): InteractionAttribution {
  const loafs = interaction.loafEntries.length > 0 ? interaction.loafEntries : availableLoafs;

  const interactionStart = interaction.timestamp;
  const interactionEnd = interactionStart + interaction.breakdown.duration;

  // Find candidate LoAF frames that intersect this interaction window
  const matchingLoafs = loafs.filter((loaf) => {
    const loafStart = loaf.startTime;
    const loafEnd = loafStart + loaf.duration;
    return interactionStart <= loafEnd + 20 && interactionEnd >= loafStart - 20;
  });

  if (matchingLoafs.length === 0) {
    return {
      interactionId: interaction.interactionId,
      interactionDuration: interaction.breakdown.duration,
      attributionConfidence: 'none',
      summary: 'No overlapping Long Animation Frame recorded for this interaction.',
    };
  }

  // Pick the longest matching frame
  matchingLoafs.sort((a, b) => b.duration - a.duration);
  const primaryLoaf = matchingLoafs[0];

  if (primaryLoaf.scripts.length === 0) {
    return {
      interactionId: interaction.interactionId,
      interactionDuration: interaction.breakdown.duration,
      associatedLoaf: primaryLoaf,
      attributionConfidence: 'low',
      summary: `Overlapping frame lasted ${primaryLoaf.duration}ms, but no script details were captured by the browser.`,
    };
  }

  // Pick the most expensive script in the frame
  const culprit = primaryLoaf.scripts[0];
  const functionName = culprit.sourceFunctionName || 'anonymous';
  const scriptName = culprit.sourceURL ? culprit.sourceURL.split('/').pop() : 'inline';

  return {
    interactionId: interaction.interactionId,
    interactionDuration: interaction.breakdown.duration,
    culpritScript: culprit,
    associatedLoaf: primaryLoaf,
    attributionConfidence: culprit.duration > 30 ? 'high' : 'medium',
    summary: `Main thread blocked for ${culprit.duration}ms by ${functionName}() in ${scriptName} (${culprit.invokerType}).`,
  };
}
