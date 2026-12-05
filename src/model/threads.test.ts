import { describe, expect, it } from 'vitest';
import { atlas } from './atlas';
import { availableThreads, visibleStops } from './threads';
import { finish, makeGate, OPEN } from './spoilers';

const longWatch = atlas.threads.find((t) => t.id === 'the-long-watch');

describe('threads', () => {
  it('reference real worlds and parts', () => {
    for (const th of atlas.threads)
      for (const s of th.stops) {
        expect(atlas.worldById.has(s.world), `${th.id} → ${s.world}`).toBe(true);
        for (const p of [...s.parts, ...s.revealedBy])
          expect(atlas.partById.has(p), `${th.id} → ${p}`).toBe(true);
      }
  });

  it('includes The Long Watch, in time order', () => {
    if (!longWatch) throw new Error('missing');
    const stops = visibleStops(atlas, OPEN, longWatch);
    expect(stops.length).toBe(longWatch.stops.length);
    for (let i = 1; i < stops.length; i++) expect(stops[i].t).toBeGreaterThanOrEqual(stops[i - 1].t);
  });

  it('stops the tour at the reader’s horizon', () => {
    if (!longWatch) throw new Error('missing');
    const robots = ['the-caves-of-steel', 'the-naked-sun', 'the-robots-of-dawn', 'robots-and-empire'];
    const gate = makeGate(
      atlas,
      true,
      finish(
        {},
        atlas.books.filter((b) => robots.includes(b.id)),
      ),
    );
    const stops = visibleStops(atlas, gate, longWatch);
    expect(stops).toHaveLength(4);
    expect(stops.every((s) => s.t < atlas.t({ era: 'GE', year: 1 }))).toBe(true);
  });

  it('hides threads the reader has not started', () => {
    expect(availableThreads(atlas, makeGate(atlas, true, {}))).toHaveLength(0);
    expect(availableThreads(atlas, OPEN).length).toBe(atlas.threads.length);
  });
});
