import { describe, expect, it } from 'vitest';
import { atlas } from './atlas';
import {
  characterVisible,
  finish,
  makeGate,
  ORIGINAL_TRILOGY,
  readingOrder,
  shelfPartLabel,
  unreadCount,
  visibleFacets,
  worldVisible,
} from './spoilers';

const world = (id: string) => {
  const w = atlas.worldById.get(id);
  if (!w) throw new Error(id);
  return w;
};
const character = (id: string) => {
  const c = atlas.characterById.get(id);
  if (!c) throw new Error(id);
  return c;
};
const books = (ids: string[]) => atlas.books.filter((b) => ids.includes(b.id));

describe('spoiler horizon', () => {
  it('opens everything when off', () => {
    const gate = makeGate(atlas, false, {});
    expect(gate('foundation-and-earth/earth')).toBe(true);
  });

  it('opens parts in reading order', () => {
    const gate = makeGate(atlas, true, { foundation: 2 });
    expect(gate('foundation/the-psychohistorians')).toBe(true);
    expect(gate('foundation/the-encyclopedists')).toBe(true);
    expect(gate('foundation/the-mayors')).toBe(false);
    expect(gate('prelude-to-foundation/the-arrival')).toBe(false);
    expect(gate('nowhere/at-all')).toBe(false);
  });

  it('hides worlds until a read part reveals them', () => {
    const none = makeGate(atlas, true, {});
    const trilogy = makeGate(atlas, true, finish({}, books(ORIGINAL_TRILOGY)));
    expect(worldVisible(atlas, none, world('terminus'))).toBe(false);
    expect(worldVisible(atlas, trilogy, world('terminus'))).toBe(true);
    expect(worldVisible(atlas, trilogy, world('kalgan'))).toBe(true);
    expect(worldVisible(atlas, trilogy, world('gaia'))).toBe(false);
  });

  it('keeps hidden identities hidden', () => {
    const early = makeGate(atlas, true, { 'prelude-to-foundation': 1 });
    const done = makeGate(atlas, true, { 'prelude-to-foundation': 5 });
    const demerzel = character('eto-demerzel');
    expect(characterVisible(atlas, early, demerzel)).toBe(true);
    const reveal = (g: typeof early) =>
      visibleFacets(g, demerzel.facets).some((f) => f.text.includes('Daneel'));
    expect(reveal(early)).toBe(false);
    expect(reveal(done)).toBe(true);
  });

  it('reveals a common fact through whichever book the reader has read', () => {
    const capital = world('trantor').facets[0];
    const viaFoundation = makeGate(atlas, true, { foundation: 1 });
    const viaCurrents = makeGate(atlas, true, { 'the-currents-of-space': 1 });
    const none = makeGate(atlas, true, {});
    expect(visibleFacets(viaFoundation, [capital])).toHaveLength(1);
    expect(visibleFacets(viaCurrents, [capital])).toHaveLength(1);
    expect(visibleFacets(none, [capital])).toHaveLength(0);
  });

  it('counts unread books', () => {
    expect(unreadCount(atlas, {})).toBe(atlas.books.length);
    expect(unreadCount(atlas, finish({}, books(ORIGINAL_TRILOGY)))).toBe(atlas.books.length - 3);
  });
});

describe('reading orders', () => {
  it('lists every book once in each order', () => {
    for (const id of ['publication', 'chronological', 'asimov'] as const) {
      const ids = readingOrder(atlas, id).map((b) => b.id);
      expect(new Set(ids).size, id).toBe(atlas.books.length);
    }
  });
  it('follows Asimov’s order for the main sequence', () => {
    const ids = readingOrder(atlas, 'asimov').map((b) => b.id);
    expect(ids.indexOf('the-caves-of-steel')).toBeLessThan(ids.indexOf('prelude-to-foundation'));
    expect(ids.indexOf('prelude-to-foundation')).toBeLessThan(ids.indexOf('foundation'));
    expect(ids.indexOf('foundations-edge')).toBeLessThan(ids.indexOf('foundation-and-earth'));
  });
  it('puts publication order by year', () => {
    const years = readingOrder(atlas, 'publication').map((b) => b.published);
    expect([...years].sort((x, y) => x - y)).toEqual(years);
  });
  it('does not name our own arcs on the shelf', () => {
    const caves = atlas.bookById.get('the-caves-of-steel');
    const foundation = atlas.bookById.get('foundation');
    if (!caves || !foundation) throw new Error('missing books');
    expect(shelfPartLabel(caves, 1)).toBe('Arc 2');
    expect(shelfPartLabel(foundation, 2)).toBe('The Mayors');
  });
});
