import { describe, expect, it } from 'vitest';
import { atlas } from './atlas';
import { milestoneKind, milestoneVisible } from './milestones';
import { finish, makeGate } from './spoilers';

describe('milestones', () => {
  it('reference real worlds, people and parts', () => {
    for (const m of atlas.milestones) {
      expect(atlas.worldById.has(m.world), `${m.id} → ${m.world}`).toBe(true);
      for (const c of m.people) expect(atlas.characterById.has(c), `${m.id} → ${c}`).toBe(true);
      for (const p of [...m.parts, ...m.revealedBy])
        expect(atlas.partById.has(p), `${m.id} → ${p}`).toBe(true);
    }
  });

  it('are in time order and include every Time Vault appearance told', () => {
    const ts = atlas.milestones.map((m) => m.t);
    expect(ts).toEqual([...ts].sort((x, y) => x - y));
    const vault = atlas.milestones.filter((m) => milestoneKind(m) !== 'crisis').map((m) => m.id);
    expect(vault).toEqual(['seldon-trial', 'first-crisis', 'second-crisis', 'the-mule', 'capital-crisis']);
  });

  it('hide what happens until the reader reaches it', () => {
    const foundation = atlas.books.filter((b) => b.id === 'foundation');
    const gate = makeGate(atlas, true, finish({}, foundation));
    const seen = atlas.milestones.filter((m) => milestoneVisible(gate, m)).map((m) => m.id);
    expect(seen).toEqual(['seldon-trial', 'first-crisis', 'second-crisis', 'third-crisis']);
  });
});
