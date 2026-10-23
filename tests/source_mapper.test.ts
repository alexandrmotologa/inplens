import { describe, it, expect } from 'vitest';
import { SourceMapResolver } from '../src/loaf/source_mapper';

describe('Source Map Resolver', () => {
  it('registers source map and estimates source file position', () => {
    const resolver = new SourceMapResolver();
    const scriptUrl = 'http://localhost:5173/assets/index-ABC123.js';

    resolver.registerMap(scriptUrl, {
      version: 3,
      sources: ['src/components/CheckoutModal.tsx'],
      mappings: 'AAAA',
    });

    expect(resolver.hasMapFor(scriptUrl)).toBe(true);

    const location = resolver.resolveLocation(scriptUrl, 900);
    expect(location).not.toBeNull();
    expect(location?.sourceFile).toBe('src/components/CheckoutModal.tsx');
    expect(location?.line).toBe(20); // 900 / 45 = 20
  });

  it('returns null when script has no registered source map', () => {
    const resolver = new SourceMapResolver();
    expect(resolver.resolveLocation('http://example.com/unknown.js', 100)).toBeNull();
  });
});
