import { LoafInvokerType, LoafScriptRecord } from '../core/types';
import { PerformanceScriptTimingLike } from './types';

/**
 * Extracts the file basename from a full script URL.
 */
export function extractScriptBasename(url: string): string {
  if (!url) return 'inline-script';
  try {
    const parsed = new URL(url, 'http://localhost');
    const pathname = parsed.pathname;
    const parts = pathname.split('/').filter(Boolean);
    return parts.length > 0 ? parts[parts.length - 1] : url;
  } catch {
    const match = url.match(/([^/?#]+)(?:[?#].*)?$/);
    return match ? match[1] : url;
  }
}

/**
 * Normalizes an invokerType string to a typed union.
 */
export function normalizeInvokerType(rawType?: string): LoafInvokerType {
  if (!rawType) return 'unknown';
  const lower = rawType.toLowerCase();
  if (lower.includes('user-callback') || lower.includes('callback')) return 'user-callback';
  if (lower.includes('event-listener') || lower.includes('listener')) return 'event-listener';
  if (lower.includes('promise')) return 'promise-resolve';
  if (lower.includes('timer') || lower.includes('settimeout') || lower.includes('setinterval')) return 'timer';
  if (lower.includes('module')) return 'module-script';
  if (lower.includes('classic')) return 'classic-script';
  return 'unknown';
}

/**
 * Parses raw PerformanceScriptTiming entries into clean LoafScriptRecord objects.
 */
export function parseLoafScripts(rawScripts?: PerformanceScriptTimingLike[]): LoafScriptRecord[] {
  if (!rawScripts || !Array.isArray(rawScripts) || rawScripts.length === 0) {
    return [];
  }

  const parsed: LoafScriptRecord[] = rawScripts.map((s) => {
    const sourceURL = s.sourceURL || '';
    const sourceFunctionName = s.sourceFunctionName && s.sourceFunctionName.trim() !== ''
      ? s.sourceFunctionName.trim()
      : (s.invoker || 'anonymous');
    const sourceCharPosition = typeof s.sourceCharPosition === 'number' ? s.sourceCharPosition : -1;
    const duration = Math.round((s.duration || 0) * 100) / 100;
    const pauseDuration = Math.round((s.pauseDuration || 0) * 100) / 100;
    const forcedStyleAndLayoutDuration = Math.round((s.forcedStyleAndLayoutDuration || 0) * 100) / 100;
    const invokerType = normalizeInvokerType(s.invokerType || s.invoker);

    return {
      sourceURL,
      sourceFunctionName,
      sourceCharPosition,
      invokerType,
      duration,
      pauseDuration,
      forcedStyleAndLayoutDuration,
    };
  });

  // Sort by execution duration descending
  return parsed.sort((a, b) => b.duration - a.duration);
}
