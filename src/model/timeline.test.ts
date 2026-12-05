import { describe, expect, it } from 'vitest';
import { atlas } from './atlas';
import {
  bookSpan,
  defaultSegments,
  makeScale,
  packLanes,
  segmentAt,
  tToU,
  uToT,
  worldExistsAt,
} from './timeline';

const scale = makeScale(defaultSegments(atlas));

describe('timeline scale', () => {
  it('has contiguous segments that cover every part', () => {
    for (let i = 1; i < scale.segments.length; i++) {
      expect(scale.segments[i].t0).toBe(scale.segments[i - 1].t1);
    }
    for (const p of atlas.parts) {
      expect(p.t0, p.id).toBeGreaterThanOrEqual(scale.tMin);
      expect(p.t1, p.id).toBeLessThanOrEqual(scale.tMax);
    }
  });

  it('is monotonic and round-trips', () => {
    let prev = -1;
    for (let u = 0; u <= 1; u += 0.01) {
      const t = uToT(scale, u);
      expect(t).toBeGreaterThan(prev);
      prev = t;
      expect(tToU(scale, t)).toBeCloseTo(u, 9);
    }
  });

  it('clamps outside the range', () => {
    expect(tToU(scale, -1e9)).toBe(0);
    expect(tToU(scale, 1e9)).toBe(1);
    expect(uToT(scale, 2)).toBe(scale.tMax);
  });

  it('names the segment for a date', () => {
    expect(segmentAt(scale, atlas.t({ era: 'FE', year: 50 })).id).toBe('foundation');
    expect(segmentAt(scale, atlas.t({ era: 'AD', year: 3421 })).id).toBe('spacers');
  });
});

describe('worlds over time', () => {
  const w = (id: string) => {
    const world = atlas.worldById.get(id);
    if (!world) throw new Error(id);
    return world;
  };
  it('shows Terminus only once the Foundation exists', () => {
    expect(worldExistsAt(atlas, w('terminus'), atlas.t({ era: 'GE', year: 12020 }))).toBe(false);
    expect(worldExistsAt(atlas, w('terminus'), atlas.t({ era: 'FE', year: 50 }))).toBe(true);
  });
  it('swaps Baleyworld for Comporellon', () => {
    const early = atlas.t({ era: 'AD', year: 3624 });
    const late = atlas.t({ era: 'FE', year: 499 });
    expect(worldExistsAt(atlas, w('baleyworld'), early)).toBe(true);
    expect(worldExistsAt(atlas, w('comporellon'), early)).toBe(false);
    expect(worldExistsAt(atlas, w('baleyworld'), late)).toBe(false);
    expect(worldExistsAt(atlas, w('comporellon'), late)).toBe(true);
  });
  it('keeps every part’s main world on the map during that part', () => {
    for (const p of atlas.parts) {
      expect(worldExistsAt(atlas, w(p.worlds[0]), p.t0), p.id).toBe(true);
    }
  });
});

describe('book lanes', () => {
  it('never overlaps bands within a lane', () => {
    const items = atlas.books.map((b) => {
      const s = bookSpan(atlas, b);
      return { id: b.id, u0: tToU(scale, s.t0), u1: tToU(scale, s.t1) };
    });
    const lanes = packLanes(items, 0.004);
    expect(lanes.flat()).toHaveLength(items.length);
    for (const lane of lanes)
      for (let i = 1; i < lane.length; i++) expect(lane[i].u0).toBeGreaterThanOrEqual(lane[i - 1].u1 + 0.004);
  });
});
