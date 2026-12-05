import { describe, expect, it } from 'vitest';
import { atlas, partsWithCharacter } from './atlas';
import { chronologyNotes, facetsAt, peopleAtWorld, visibleAliases } from './entries';
import { makeGate, OPEN } from './spoilers';

const get = <T>(v: T | undefined, id: string): T => {
  if (!v) throw new Error(id);
  return v;
};
const trantor = get(atlas.worldById.get('trantor'), 'trantor');
const has = (facets: { text: string }[], s: string) => facets.some((f) => f.text.includes(s));

describe('time-aware entries', () => {
  it('describes Trantor before and after the Sack', () => {
    const before = facetsAt(atlas, OPEN, trantor.facets, atlas.t({ era: 'GE', year: 10000 }));
    const after = facetsAt(atlas, OPEN, trantor.facets, atlas.t({ era: 'FE', year: 300 }));
    expect(has(before.current, 'Library')).toBe(true);
    expect(has(before.current, 'Sacked')).toBe(false);
    expect(has(after.current, 'Sacked')).toBe(true);
    expect(has(after.earlier, 'Library')).toBe(true);
  });

  it('never mentions an entry’s future', () => {
    const early = facetsAt(atlas, OPEN, trantor.facets, atlas.t({ era: 'AD', year: 5000 }));
    expect(has([...early.current, ...early.earlier], 'Second Foundation')).toBe(false);
  });
});

describe('people and aliases', () => {
  it('lists people the reader knows on a world', () => {
    const all = peopleAtWorld(atlas, OPEN, 'terminus').map((c) => c.id);
    expect(all).toContain('salvor-hardin');
    const none = peopleAtWorld(atlas, makeGate(atlas, true, {}), 'terminus');
    expect(none).toHaveLength(0);
  });

  it('unlocks Daneel’s other names only at the reveal', () => {
    const daneel = get(atlas.characterById.get('daneel-olivaw'), 'daneel');
    expect(visibleAliases(makeGate(atlas, true, { 'prelude-to-foundation': 4 }), daneel)).toEqual([]);
    expect(visibleAliases(makeGate(atlas, true, { 'prelude-to-foundation': 5 }), daneel)).toContain(
      'Eto Demerzel',
    );
  });
});

describe('chronology notes', () => {
  it('collects distinct notes from parts', () => {
    const notes = chronologyNotes(partsWithCharacter(atlas, 'the-mule'));
    expect(notes.length).toBeGreaterThan(0);
    expect(new Set(notes.map((n) => n.note)).size).toBe(notes.length);
  });
});
