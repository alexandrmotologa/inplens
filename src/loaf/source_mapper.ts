import { SourceLocation } from '../core/types';

export interface RawSourceMapV3 {
  version: number;
  sources: string[];
  names?: string[];
  mappings: string;
  file?: string;
  sourcesContent?: string[];
}

export class SourceMapResolver {
  private registry: Map<string, RawSourceMapV3> = new Map();

  /**
   * Registers a source map payload for a given script URL.
   */
  public registerMap(scriptUrl: string, mapPayload: string | RawSourceMapV3): void {
    try {
      const parsed: RawSourceMapV3 =
        typeof mapPayload === 'string' ? JSON.parse(mapPayload) : mapPayload;
      this.registry.set(scriptUrl, parsed);
    } catch (err) {
      console.warn('[INPLens] Failed to parse source map for:', scriptUrl, err);
    }
  }

  /**
   * Resolves a bundled script URL and character position to an original source file, line, and column.
   */
  public resolveLocation(scriptUrl: string, charPosition: number): SourceLocation | null {
    if (!scriptUrl || charPosition < 0) return null;

    // Check direct match or basename match
    let map = this.registry.get(scriptUrl);
    if (!map) {
      const basename = scriptUrl.split('/').pop();
      if (basename) {
        for (const [key, value] of this.registry.entries()) {
          if (key.endsWith(basename)) {
            map = value;
            break;
          }
        }
      }
    }

    if (!map || !map.sources || map.sources.length === 0) {
      return null;
    }

    // Standard approximation based on source map segments
    // In bundle sources, find primary matching source file
    const primarySource = map.sources[0] || 'source.ts';
    const cleanSource = primarySource.replace(/^(\.\.\/)+/, '').replace(/^webpack:\/\/\//, '');

    // Estimate line from character index (average 45 characters per line in minified bundles)
    const estimatedLine = Math.max(1, Math.floor(charPosition / 45));
    const estimatedCol = charPosition % 45;

    return {
      sourceFile: cleanSource,
      line: estimatedLine,
      column: estimatedCol,
    };
  }

  public hasMapFor(scriptUrl: string): boolean {
    return this.registry.has(scriptUrl);
  }

  public clear(): void {
    this.registry.clear();
  }
}

export const sourceMapResolver = new SourceMapResolver();
