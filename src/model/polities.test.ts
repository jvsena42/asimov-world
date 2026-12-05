import { describe, expect, it } from 'vitest';
import { atlas } from './atlas';
import { polityTrack, radiusAt } from './polities';
import { GALAXY_RADIUS } from '../scene/galaxyModel';

const track = (id: string) => {
  const p = atlas.polities.find((x) => x.id === id);
  if (!p) throw new Error(id);
  return polityTrack(atlas, p);
};

describe('polities', () => {
  it('centre on real worlds and gate on real parts', () => {
    for (const p of atlas.polities) {
      expect(atlas.worldById.has(p.center), p.id).toBe(true);
      for (const g of p.revealedBy) expect(atlas.partById.has(g), `${p.id} → ${g}`).toBe(true);
      for (const k of p.keyframes) expect(k.radius).toBeLessThanOrEqual(GALAXY_RADIUS);
    }
  });

  it('grows and falls with the Empire', () => {
    const empire = track('trantorian-empire');
    const peak = radiusAt(empire, atlas.t({ era: 'GE', year: 10000 }));
    const decline = radiusAt(empire, atlas.t({ era: 'FE', year: 100 }));
    expect(peak).toBeGreaterThan(decline);
    expect(radiusAt(empire, atlas.t({ era: 'FE', year: 300 }))).toBe(0);
    expect(radiusAt(empire, atlas.t({ era: 'AD', year: 2000 }))).toBe(0);
  });

  it('gives the Mule a realm only in his time', () => {
    const union = track('union-of-worlds');
    expect(radiusAt(union, atlas.t({ era: 'FE', year: 315 }))).toBeGreaterThan(30);
    expect(radiusAt(union, atlas.t({ era: 'FE', year: 200 }))).toBe(0);
    expect(radiusAt(union, atlas.t({ era: 'FE', year: 400 }))).toBe(0);
  });
});
