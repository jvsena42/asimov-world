/**
 * Data-integrity tests: every reference in /data resolves, ids are unique, and dates
 * are sane. These guard the content as it grows.
 */
import { describe, expect, it } from 'vitest';
import { atlas } from './atlas';
import { GALAXY_RADIUS } from '../scene/galaxyModel';

const dupes = (ids: string[]) => ids.filter((x, i) => ids.indexOf(x) !== i);

describe('data integrity', () => {
  it('has unique ids', () => {
    expect(dupes(atlas.books.map((b) => b.id))).toEqual([]);
    expect(dupes(atlas.parts.map((p) => p.id))).toEqual([]);
    expect(dupes(atlas.worlds.map((w) => w.id))).toEqual([]);
    expect(dupes(atlas.characters.map((c) => c.id))).toEqual([]);
  });

  it('names each part after its book', () => {
    for (const p of atlas.parts) expect(p.id.split('/')[0], p.id).toBe(p.book.id);
  });

  it('resolves every world and character a part mentions', () => {
    for (const p of atlas.parts) {
      for (const w of [...p.worlds, ...(p.route ?? [])])
        expect(atlas.worldById.has(w), `${p.id} → ${w}`).toBe(true);
      for (const c of p.characters) expect(atlas.characterById.has(c), `${p.id} → ${c}`).toBe(true);
    }
  });

  it('resolves every revealedBy gate', () => {
    const gates: [string, string][] = [];
    for (const w of atlas.worlds) {
      if (w.revealedBy) gates.push([w.id, w.revealedBy]);
      gates.push(...w.facets.flatMap((f) => f.revealedBy.map((g) => [w.id, g] as [string, string])));
    }
    for (const w of atlas.worlds) for (const g of w.sky?.revealedBy ?? []) gates.push([`${w.id} sky`, g]);
    for (const c of atlas.characters) {
      gates.push(
        [c.id, c.revealedBy],
        ...c.facets.flatMap((f) => f.revealedBy.map((g) => [c.id, g] as [string, string])),
        ...c.aliases.map((a) => [c.id, a.revealedBy] as [string, string]),
      );
    }
    for (const [owner, gate] of gates) expect(atlas.partById.has(gate), `${owner} → ${gate}`).toBe(true);
  });

  it('gives every character at least one part', () => {
    const used = new Set(atlas.parts.flatMap((p) => p.characters));
    for (const c of atlas.characters) expect(used.has(c.id), c.id).toBe(true);
  });

  it('places every world on at least one part or as a mentioned world', () => {
    const used = new Set(atlas.parts.flatMap((p) => [...p.worlds, ...(p.route ?? [])]));
    for (const w of atlas.worlds) if (w.kind === 'world') expect(used.has(w.id), w.id).toBe(true);
  });

  it('gives every landmark, and only landmarks, a map feature', () => {
    for (const w of atlas.worlds) expect(!!w.feature, w.id).toBe(w.kind === 'landmark');
  });

  it('gates every book fact; only landmarks are common knowledge', () => {
    for (const w of atlas.worlds) {
      const ungated = !w.revealedBy || w.facets.some((f) => f.revealedBy.length === 0);
      // A landmark from real astronomy is ungated; one that exists only in the books is not.
      if (w.kind === 'world') expect(ungated, w.id).toBe(false);
    }
    for (const c of atlas.characters)
      for (const f of c.facets) expect(f.revealedBy.length, c.id).toBeGreaterThan(0);
  });

  it('keeps part dates in order', () => {
    for (const p of atlas.parts) expect(p.t1, p.id).toBeGreaterThanOrEqual(p.t0);
  });

  it('keeps the parts of each book in story order', () => {
    for (const b of atlas.books) {
      const ts = b.parts.map((p) => atlas.partById.get(p.id)?.t0 ?? NaN);
      // Collections are ordered by their own internal dates.
      expect(ts, b.id).toEqual([...ts].sort((x, y) => x - y));
    }
  });

  it('keeps worlds inside the galaxy', () => {
    for (const w of atlas.worlds) {
      expect(Math.hypot(w.position[0], w.position[2]), w.id).toBeLessThan(GALAXY_RADIUS * 1.05);
    }
  });

  it('puts the Foundation era after the Empire era after the robot era', () => {
    const t = (id: string) => atlas.partById.get(id)?.t0 ?? NaN;
    expect(t('the-caves-of-steel/a-murder-in-spacetown')).toBeLessThan(t('pebble-in-the-sky/the-stranger'));
    expect(t('pebble-in-the-sky/the-stranger')).toBeLessThan(t('prelude-to-foundation/the-arrival'));
    expect(t('prelude-to-foundation/the-arrival')).toBeLessThan(t('foundation/the-encyclopedists'));
  });
});
