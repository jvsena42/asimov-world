/**
 * Content schemas (docs/DESIGN.md §6). All content under /data is validated against
 * these at load time and in the data-integrity tests.
 *
 * Spoiler model: anything a reader could learn from a book carries `revealedBy`, the id
 * of the book part that reveals it ("foundation/the-mayors"). The spoiler horizon hides
 * an item until that part is marked as read. In-universe validity (`from`/`to`) is a
 * separate concept: when something is true in the story, not when the reader learns it.
 */
import { z } from 'zod';

export const Era = z.enum(['AD', 'GE', 'FE']);
export type Era = z.infer<typeof Era>;

/** A date as written in (or inferred from) the source, in its own dating system. */
export const DateRef = z.object({
  era: Era,
  year: z.number().int(),
  /** The source gives no exact year; this is a best estimate. */
  approx: z.boolean().optional(),
  /** Why the date is uncertain or disputed. Shown as a chronology note. */
  note: z.string().optional(),
});
export type DateRef = z.infer<typeof DateRef>;

const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'ids are kebab-case');
/** "book-id/part-id" */
export const PartId = z.string().regex(/^[a-z0-9-]+\/[a-z0-9-]+$/, 'part ids are "book/part"');
export type PartId = z.infer<typeof PartId>;

/**
 * One part, or several: a fact many books mention is revealed by whichever the reader
 * reaches first. Always normalised to a list.
 */
export const Reveal = z
  .union([PartId, z.array(PartId).min(1)])
  .transform((v) => (Array.isArray(v) ? v : [v]));

export const Facet = z.object({
  /** Original text in the in-universe encyclopedia voice. */
  text: z.string().min(1),
  /** Out-of-universe note. */
  ooc: z.string().optional(),
  /** When the fact is true in-universe. Omitted = always. */
  from: DateRef.optional(),
  to: DateRef.optional(),
  /** Omitted only on landmarks: common knowledge that no book part reveals. */
  revealedBy: Reveal.optional().transform((v) => v ?? []),
  /** `sky`: an astronomical fact (its star, moons, climate, night sky), shown in its own section. */
  topic: z.enum(['sky']).optional(),
});
export type Facet = z.infer<typeof Facet>;

export const Part = z.object({
  id: PartId,
  title: z.string().min(1),
  /** Named by the book itself, or a descriptive arc name we chose. */
  kind: z.enum(['named', 'story', 'arc']),
  start: DateRef,
  end: DateRef.optional(),
  /** Where it happens; the first is the main location. */
  worlds: z.array(id).min(1),
  /** A more specific place, e.g. "Mercury" or "Mycogen Sector" (shown with the world). */
  place: z.string().optional(),
  /** Order of travel between worlds, if any. */
  route: z.array(id).optional(),
  characters: z.array(id),
  /** One-line original summary, kept light on spoilers. */
  summary: z.string().min(1),
});
export type Part = z.infer<typeof Part>;

export const Series = z.enum(['robots', 'empire', 'foundation', 'bridge']);
export type Series = z.infer<typeof Series>;

export const Book = z.object({
  id,
  title: z.string().min(1),
  /** Year of first publication in book form. */
  published: z.number().int().min(1940).max(1995),
  kind: z.enum(['novel', 'collection', 'story', 'novella']),
  series: Series,
  canonStatus: z.enum(['core', 'flagged']),
  flagNote: z.string().optional(),
  parts: z.array(Part).min(1),
});
export type Book = z.infer<typeof Book>;

export const StarColor = z.enum(['red', 'orange', 'yellow', 'white', 'blue']);
export type StarColor = z.infer<typeof StarColor>;

/** What the map can draw of a world's system, from what the books say. */
export const Sky = z.object({
  /** The colour of the star it orbits. */
  star: StarColor.optional(),
  /** The star's name, when the books give one (Tau Ceti). */
  starName: z.string().optional(),
  /** Number of moons, only when stated. */
  moons: z.number().int().min(0).max(8).optional(),
  revealedBy: Reveal,
});
export type Sky = z.infer<typeof Sky>;

export const PositionConfidence = z.enum(['stated', 'inferred', 'speculative']);
export type PositionConfidence = z.infer<typeof PositionConfidence>;

export const World = z.object({
  id,
  name: z.string().min(1),
  /** A landmark (the galactic core) is a place, not a world: it is always shown. */
  kind: z.enum(['world', 'landmark']).default('world'),
  /** What a landmark looks like on the map; worlds have none. */
  feature: z.enum(['black-hole', 'nebula', 'dark-nebula']).optional(),
  /** Galaxy units: 1 unit = 100 parsecs, core at the origin, Sol at (82, 0, 0). */
  position: z.tuple([z.number(), z.number(), z.number()]),
  positionConfidence: PositionConfidence,
  positionNote: z.string().optional(),
  /** Major worlds keep their label at galaxy scale; minor ones only up close. */
  prominence: z.enum(['major', 'minor']),
  /** In-universe span during which the world is settled / matters. */
  from: DateRef.optional(),
  to: DateRef.optional(),
  /** Required on worlds; landmarks have none (see the data-integrity tests). */
  revealedBy: PartId.optional(),
  facets: z.array(Facet).min(1),
  sky: Sky.optional(),
});
export type World = z.infer<typeof World>;

export const Character = z.object({
  id,
  name: z.string().min(1),
  kind: z.enum(['human', 'robot', 'other']),
  /** Names a reader learns later (e.g. a hidden identity), each with its own gate. */
  aliases: z.array(z.object({ name: z.string(), revealedBy: PartId })).default([]),
  revealedBy: PartId,
  facets: z.array(Facet).min(1),
});
export type Character = z.infer<typeof Character>;

export const Chronology = z.object({
  /** AD-equivalent year of 1 G.E. (Asimov gives no firm figure; see docs/CHRONOLOGY.md). */
  geEpochAd: z.number().int(),
  /** G.E. year of 1 F.E. */
  feEpochGe: z.number().int(),
  notes: z.array(z.string()),
});
export type Chronology = z.infer<typeof Chronology>;

export const ThreadStop = z.object({
  at: DateRef,
  world: id,
  /** Original caption shown during the tour. */
  caption: z.string().min(1),
  /** Book parts this stop draws on. */
  parts: z.array(PartId).min(1),
  revealedBy: Reveal,
});
export type ThreadStop = z.infer<typeof ThreadStop>;

/** A storyline across eras, drawn as a path and played as a guided tour (docs/DESIGN.md §3.5). */
export const Thread = z.object({
  id,
  title: z.string().min(1),
  /** One-line description, safe to show before any stop is unlocked. */
  summary: z.string().min(1),
  stops: z.array(ThreadStop).min(2),
});
export type Thread = z.infer<typeof Thread>;

/**
 * A moment marked on the chronometer: a time Hari Seldon speaks to the Foundation (at his
 * trial, or as a recording in the Time Vault) and/or a Seldon crisis.
 */
export const Milestone = z
  .object({
    id,
    at: DateRef,
    world: id,
    title: z.string().min(1),
    /** Original summary of what Seldon says. */
    seldon: z.string().min(1).optional(),
    /** Original summary of the crisis and how it ends. */
    crisis: z.string().min(1).optional(),
    people: z.array(id).default([]),
    parts: z.array(PartId).min(1),
    revealedBy: Reveal,
  })
  .refine((m) => m.seldon || m.crisis, "a milestone needs Seldon's words, a crisis, or both");
export type Milestone = z.infer<typeof Milestone>;

export const PolityKeyframe = z.object({
  at: DateRef,
  /** Galaxy units; 0 means the realm does not exist yet (or any more). */
  radius: z.number().min(0),
});

/** A political realm drawn as a translucent region that changes with time (docs/DESIGN.md §3.1). */
export const Polity = z.object({
  id,
  name: z.string().min(1),
  summary: z.string().min(1),
  /** The world it is centred on. */
  center: id,
  /** Colour token, from the palette in src/theme/tokens.ts. */
  color: z.enum(['teal', 'amber', 'pulpRed', 'brassLight', 'seriesBridge', 'nebulaTeal']),
  keyframes: z.array(PolityKeyframe).min(2),
  revealedBy: Reveal,
});
export type Polity = z.infer<typeof Polity>;
