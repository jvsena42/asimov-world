/**
 * Loads and validates all content from /data once, and builds lookup indexes.
 * Everything else reads content through this module, never from the JSON directly.
 */
import { z } from 'zod';
import booksJson from '../../data/books.json';
import charactersJson from '../../data/characters.json';
import chronologyJson from '../../data/chronology.json';
import politiesJson from '../../data/polities.json';
import threadsJson from '../../data/threads.json';
import worldsJson from '../../data/worlds.json';
import { epochsOf, toT, type Epochs } from './chronology';
import { Book, Character, Chronology, Polity, Thread, World, type DateRef, type Part } from './schemas';

export interface PartInfo extends Part {
  book: Book;
  /** Internal time of start and end (end = start when the part has no end). */
  t0: number;
  t1: number;
}

export interface Atlas {
  epochs: Epochs;
  chronologyNotes: string[];
  books: Book[];
  parts: PartInfo[];
  worlds: World[];
  characters: Character[];
  threads: Thread[];
  polities: Polity[];
  partById: Map<string, PartInfo>;
  bookById: Map<string, Book>;
  worldById: Map<string, World>;
  characterById: Map<string, Character>;
  t(date: DateRef): number;
}

export function buildAtlas(raw: {
  books: unknown;
  worlds: unknown;
  characters: unknown;
  chronology: unknown;
  threads?: unknown;
  polities?: unknown;
}): Atlas {
  const chronology = Chronology.parse(raw.chronology);
  const books = z.array(Book).parse(raw.books);
  const worlds = z.array(World).parse(raw.worlds);
  const characters = z.array(Character).parse(raw.characters);
  const threads = z.array(Thread).parse(raw.threads ?? []);
  const polities = z.array(Polity).parse(raw.polities ?? []);
  const epochs = epochsOf(chronology);
  const t = (d: DateRef) => toT(d, epochs);

  const parts: PartInfo[] = books.flatMap((book) =>
    book.parts.map((p) => {
      const t0 = t(p.start);
      return { ...p, book, t0, t1: p.end ? t(p.end) : t0 };
    }),
  );

  return {
    epochs,
    chronologyNotes: chronology.notes,
    books,
    parts,
    worlds,
    characters,
    threads,
    polities,
    partById: new Map(parts.map((p) => [p.id, p])),
    bookById: new Map(books.map((b) => [b.id, b])),
    worldById: new Map(worlds.map((w) => [w.id, w])),
    characterById: new Map(characters.map((c) => [c.id, c])),
    t,
  };
}

export const atlas: Atlas = buildAtlas({
  books: booksJson,
  worlds: worldsJson,
  characters: charactersJson,
  chronology: chronologyJson,
  threads: threadsJson,
  polities: politiesJson,
});

/** Parts set on a world, in story-time order. */
export function partsAtWorld(a: Atlas, worldId: string): PartInfo[] {
  return a.parts.filter((p) => p.worlds.includes(worldId)).sort((x, y) => x.t0 - y.t0);
}

/** Parts a character appears in, in story-time order. */
export function partsWithCharacter(a: Atlas, characterId: string): PartInfo[] {
  return a.parts.filter((p) => p.characters.includes(characterId)).sort((x, y) => x.t0 - y.t0);
}
