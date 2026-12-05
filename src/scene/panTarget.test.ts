import { describe, expect, it } from 'vitest';
import { panTarget } from './panTarget';

describe('panTarget', () => {
  it('finds where a downward ray meets the plane', () => {
    expect(panTarget([10, 20, 0], [0, -1, 1])).toEqual([10, 0, 20]);
  });

  it('ignores rays that miss the plane', () => {
    expect(panTarget([0, 20, 0], [1, 0, 0])).toBeNull();
    expect(panTarget([0, 20, 0], [0, 1, 0])).toBeNull();
  });

  it('keeps the target inside the Galaxy', () => {
    const p = panTarget([0, 1, 0], [1, -0.0001, 0], 100);
    expect(p).not.toBeNull();
    expect(Math.hypot(p![0], p![2])).toBeCloseTo(100);
  });
});
