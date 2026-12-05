/**
 * The spoiler horizon (docs/DESIGN.md §3.6). Reading progress is the number of parts of
 * each book the reader has finished, in order; a gate ("book/part") is open once that
 * part is read. When the horizon is off, every gate is open.
 */
import type { Atlas, PartInfo } from './atlas';
import type { Book, Character, Facet, World } from './schemas';

/** Book id → number of its parts read (0 = unread; parts.length = finished). */
export type Progress = Record<string, number>;

export type Gate = (partId: string) => boolean;

export const OPEN: Gate = () => true;

export function makeGate(a: Atlas, on: boolean, progress: Progress): Gate {
  if (!on) return OPEN;
  return (partId) => {
    const p = a.partById.get(partId);
    if (!p) return false;
    return p.book.parts.findIndex((x) => x.id === partId) < (progress[p.book.id] ?? 0);
  };
}

export function partVisible(gate: Gate, p: PartInfo): boolean {
  return gate(p.id);
}

/**
 * A world is known once its gate is read, or once any read part takes place there.
 * Landmarks have no gate and are always known.
 */
export function worldVisible(a: Atlas, gate: Gate, w: World): boolean {
  if (!w.revealedBy || gate(w.revealedBy)) return true;
  return a.parts.some((p) => (p.worlds.includes(w.id) || !!p.route?.includes(w.id)) && gate(p.id));
}

export function characterVisible(a: Atlas, gate: Gate, c: Character): boolean {
  if (gate(c.revealedBy)) return true;
  return a.parts.some((p) => p.characters.includes(c.id) && gate(p.id));
}

export function visibleFacets(gate: Gate, facets: Facet[]): Facet[] {
  return facets.filter((f) => f.revealedBy.length === 0 || f.revealedBy.some(gate));
}

export function isFinished(progress: Progress, b: Book): boolean {
  return (progress[b.id] ?? 0) >= b.parts.length;
}

export function unreadCount(a: Atlas, progress: Progress): number {
  return a.books.filter((b) => (progress[b.id] ?? 0) === 0).length;
}

/** Progress with every listed book finished (others unchanged). */
export function finish(progress: Progress, books: Book[]): Progress {
  const next = { ...progress };
  for (const b of books) next[b.id] = b.parts.length;
  return next;
}

export const ORIGINAL_TRILOGY = ['foundation', 'foundation-and-empire', 'second-foundation'];

export type ReadingOrderId = 'publication' | 'chronological' | 'asimov';

export const READING_ORDERS: { id: ReadingOrderId; label: string; note?: string }[] = [
  { id: 'publication', label: 'Publication' },
  { id: 'chronological', label: 'Story time' },
  {
    id: 'asimov',
    label: 'Asimov’s 1988 order',
    note: 'From his note to Prelude to Foundation. Books he did not list are placed where they fit.',
  },
];

/**
 * Asimov's suggested order, with the books he did not name (or wrote later) slotted in
 * beside their neighbours.
 */
const ASIMOV_ORDER = [
  'i-robot',
  'the-bicentennial-man',
  'mirror-image',
  'robot-dreams',
  'the-positronic-man',
  'mother-earth',
  'the-caves-of-steel',
  'the-naked-sun',
  'the-robots-of-dawn',
  'robots-and-empire',
  'the-currents-of-space',
  'the-stars-like-dust',
  'pebble-in-the-sky',
  'blind-alley',
  'prelude-to-foundation',
  'forward-the-foundation',
  'foundation',
  'foundation-and-empire',
  'second-foundation',
  'foundations-edge',
  'foundation-and-earth',
  'the-end-of-eternity',
];

export function readingOrder(a: Atlas, id: ReadingOrderId): Book[] {
  const books = [...a.books];
  switch (id) {
    case 'publication':
      return books.sort((x, y) => x.published - y.published || x.title.localeCompare(y.title));
    case 'chronological': {
      const start = (b: Book) => Math.min(...a.parts.filter((p) => p.book.id === b.id).map((p) => p.t0));
      return books.sort((x, y) => start(x) - start(y));
    }
    case 'asimov': {
      const rank = (b: Book) => {
        const i = ASIMOV_ORDER.indexOf(b.id);
        return i < 0 ? ASIMOV_ORDER.length : i;
      };
      return books.sort((x, y) => rank(x) - rank(y));
    }
  }
}

/** How a part is named on the shelf: a book's own titles are safe, our arc names may not be. */
export function shelfPartLabel(b: Book, index: number): string {
  const p = b.parts[index];
  return p.kind === 'arc' ? `Arc ${index + 1}` : p.title;
}
