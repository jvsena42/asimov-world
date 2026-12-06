/**
 * Loads and validates all content from /data once, and builds lookup indexes.
 * Everything else reads content through this module, never from the JSON directly.
 */
import { z } from 'zod';
import booksJson from '../../data/books.json';
import charactersJson from '../../data/characters.json';
import chronologyJson from '../../data/chronology.json';
import milestonesJson from '../../data/milestones.json';
import politiesJson from '../../data/polities.json';
import threadsJson from '../../data/threads.json';
import worldsJson from '../../data/worlds.json';
import { epochsOf, toT, type Epochs } from './chronology';
import {
  Book,
  Character,
  Chronology,
  Milestone,
  Polity,
  Thread,
  World,
  type DateRef,
  type Part,
} from './schemas';

export interface PartInfo extends Part {
  book: Book;
  /** Internal time of start and end (end = start when the part has no end). */
  t0: number;
  t1: number;
}

export interface MilestoneInfo extends Milestone {
  t: number;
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
  /** Seldon's appearances and the Seldon crises, in time order. */
  milestones: MilestoneInfo[];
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
  milestones?: unknown;
}): Atlas {
  const chronology = Chronology.parse(raw.chronology);
  const books = z.array(Book).parse(raw.books);
  const worlds = z.array(World).parse(raw.worlds);
  const characters = z.array(Character).parse(raw.characters);
  const threads = z.array(Thread).parse(raw.threads ?? []);
  const polities = z.array(Polity).parse(raw.polities ?? []);
  const epochs = epochsOf(chronology);
  const t = (d: DateRef) => toT(d, epochs);
  const milestones = z
    .array(Milestone)
    .parse(raw.milestones ?? [])
    .map((m) => ({ ...m, t: t(m.at) }))
    .sort((x, y) => x.t - y.t);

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
    milestones,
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
  milestones: milestonesJson,
});

/** Parts set on a world, in story-time order. */
export function partsAtWorld(a: Atlas, worldId: string): PartInfo[] {
  return a.parts.filter((p) => p.worlds.includes(worldId)).sort((x, y) => x.t0 - y.t0);
}

/** Parts a character appears in, in story-time order. */
export function partsWithCharacter(a: Atlas, characterId: string): PartInfo[] {
  return a.parts.filter((p) => p.characters.includes(characterId)).sort((x, y) => x.t0 - y.t0);
}
