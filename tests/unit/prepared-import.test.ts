import { describe, expect, it } from 'vitest';
import type { PreparedImport } from '../../src/shared/media';
import {
  filesForChoice,
  type PreparedFile,
  type WrittenImport,
} from '../../src/main/infrastructure/media/prepared-import';

function writtenImport(optimizedBytes: number): WrittenImport {
  const source: PreparedFile = {
    path: 'source',
    sha256: 'source-hash',
    format: 'png',
    byteSize: 100,
    width: 200,
    height: 100,
  };
  const optimized: PreparedFile = {
    path: 'optimized',
    sha256: 'optimized-hash',
    format: 'webp',
    byteSize: optimizedBytes,
    width: 200,
    height: 100,
  };
  const summary: PreparedImport = {
    id: 'import-id',
    fileName: 'image.png',
    kind: 'image',
    format: 'png',
    byteSize: source.byteSize,
    width: source.width,
    height: source.height,
    isAnimated: false,
    fitsOptimizedSize: true,
    optimized: {
      byteSize: optimized.byteSize,
      width: optimized.width!,
      height: optimized.height!,
    },
  };
  return { summary, source, optimized, thumbnails: new Map() };
}

describe('filesForChoice', () => {
  it.each([100, 120])('keeps the exact source when the optimized copy takes %i bytes', (size) => {
    const prepared = writtenImport(size);

    expect(filesForChoice(prepared, 'optimized_only')).toEqual({
      used: prepared.source,
      original: null,
    });
    expect(filesForChoice(prepared, 'optimized_with_original')).toEqual({
      used: prepared.source,
      original: prepared.source,
    });
  });

  it('uses a smaller optimized copy and keeps the source separately when chosen', () => {
    const prepared = writtenImport(99);

    expect(filesForChoice(prepared, 'optimized_with_original')).toEqual({
      used: prepared.optimized,
      original: prepared.source,
    });
    expect(filesForChoice(prepared, 'optimized_only')).toEqual({
      used: prepared.optimized,
      original: null,
    });
  });
});
