/**
 * Tools an AI agent in the browser can call through WebMCP (docs/DESIGN.md §3.7): read the
 * atlas and drive the map the way a reader would. Every tool answers from what the reader may
 * see, so the spoiler horizon holds for agents too. Registration lives in ./webmcp.ts; these
 * definitions are plain objects so they can be tested without a browser.
 */
import { z } from 'zod';
import { atlas, partsAtWorld, partsWithCharacter, type PartInfo } from '../model/atlas';
import { formatDate, fromT } from '../model/chronology';
import { facetsAt, peopleAtWorld, splitSkyFacets, visibleAliases, visibleSky } from '../model/entries';
import { milestoneVisible } from '../model/milestones';
import type { Facet } from '../model/schemas';
import {
  characterVisible,
  partVisible,
  READING_ORDERS,
  readingOrder,
  shelfPartLabel,
  worldVisible,
  type Gate,
} from '../model/spoilers';
import { availableThreads, visibleStops } from '../model/threads';
import { scale } from '../model/scale';
import { partsAt, worldExistsAt } from '../model/timeline';
import { cameraPresets } from '../scene/cameraPresets';
import { currentGate } from '../state/useGate';
import { useAtlas } from '../state/store';

export interface ToolAnnotations {
  readOnlyHint?: boolean;
}

/** One WebMCP tool, as passed to `registerTool` (minus the browser-supplied options). */
export interface AgentTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations?: ToolAnnotations;
  execute(input: unknown): unknown;
}

/** Recoverable failures go back as data: a thrown error reaches the agent only as "failed". */
export interface ToolError {
  error: string;
}

/**
 * Builds a tool from a Zod schema: the same schema gives the agent its JSON Schema and checks
 * the input, since the browser validates nothing and fills in no defaults.
 */
function tool<S extends z.ZodObject>(def: {
  name: string;
  description: string;
  input: S;
  readOnly?: boolean;
  run(input: z.infer<S>): unknown;
}): AgentTool {
  const { $schema: _ignored, ...inputSchema } = z.toJSONSchema(def.input);
  return {
    name: def.name,
    description: def.description,
    inputSchema,
    annotations: def.readOnly ? { readOnlyHint: true } : undefined,
    execute(input) {
      const parsed = def.input.safeParse(input ?? {});
      if (!parsed.success) return { error: `Invalid input: ${z.prettifyError(parsed.error)}` };
      return def.run(parsed.data);
    },
  };
}

const notFound = (kind: string, id: string): ToolError => ({
  error: `No ${kind} "${id}" the reader can see. Use search_atlas to find ids.`,
});

const dateAt = (t: number) => formatDate(fromT(t, atlas.epochs));

function facetText(f: Facet) {
  return {
    text: f.text,
    ...(f.ooc ? { note: f.ooc } : {}),
    ...(f.from ? { from: formatDate(f.from) } : {}),
    ...(f.to ? { until: formatDate(f.to) } : {}),
  };
}

/** A part as the reader may know it: unread parts keep only the shelf's safe label. */
function partSummary(gate: Gate, p: PartInfo) {
  if (!partVisible(gate, p)) {
    const index = p.book.parts.findIndex((x) => x.id === p.id);
    return { id: p.id, title: shelfPartLabel(p.book, index), read: false };
  }
  return {
    id: p.id,
    book: p.book.title,
    title: p.title,
    date: formatDate(p.start),
    ...(p.end ? { until: formatDate(p.end) } : {}),
    worlds: p.worlds.map((w) => atlas.worldById.get(w)?.name ?? w),
    ...(p.place ? { place: p.place } : {}),
    summary: p.summary,
  };
}

interface SearchHit {
  type: 'world' | 'character' | 'book' | 'part' | 'thread' | 'milestone';
  id: string;
  name: string;
  detail: string;
}

/** Everything the reader may see, matched on names and ids (case and accents ignored). */
export function searchAtlas(gate: Gate, query: string): SearchHit[] {
  const fold = (s: string) =>
    s
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase();
  const words = fold(query).split(/\s+/).filter(Boolean);
  const matches = (...fields: string[]) => {
    const hay = fold(fields.join(' '));
    return words.every((w) => hay.includes(w));
  };
  const hits: SearchHit[] = [];
  for (const w of atlas.worlds)
    if (worldVisible(atlas, gate, w) && matches(w.name, w.id))
      hits.push({ type: 'world', id: w.id, name: w.name, detail: w.kind });
  for (const c of atlas.characters)
    if (characterVisible(atlas, gate, c) && matches(c.name, c.id, ...visibleAliases(gate, c)))
      hits.push({ type: 'character', id: c.id, name: c.name, detail: c.kind });
  for (const b of atlas.books)
    if (matches(b.title, b.id))
      hits.push({ type: 'book', id: b.id, name: b.title, detail: `${b.kind}, ${b.published}` });
  for (const p of atlas.parts)
    if (partVisible(gate, p) && matches(p.title, p.id))
      hits.push({ type: 'part', id: p.id, name: p.title, detail: `${p.book.title}, ${formatDate(p.start)}` });
  for (const th of availableThreads(atlas, gate))
    if (matches(th.title, th.id))
      hits.push({ type: 'thread', id: th.id, name: th.title, detail: th.summary });
  for (const m of atlas.milestones)
    if (milestoneVisible(gate, m) && matches(m.title, m.id))
      hits.push({ type: 'milestone', id: m.id, name: m.title, detail: formatDate(m.at) });
  return hits;
}

/** What the map shows right now. */
export function viewState() {
  const s = useAtlas.getState();
  const gate = currentGate();
  const world = s.selectedId ? atlas.worldById.get(s.selectedId) : undefined;
  const character = s.characterId ? atlas.characterById.get(s.characterId) : undefined;
  const part = s.partId ? atlas.partById.get(s.partId) : undefined;
  const thread = s.threadId ? atlas.threads.find((x) => x.id === s.threadId) : undefined;
  const milestone = s.milestoneId ? atlas.milestones.find((m) => m.id === s.milestoneId) : undefined;
  return {
    date: dateAt(s.t),
    era: fromT(s.t, atlas.epochs).era,
    playing: s.playing,
    selectedWorld: world ? { id: world.id, name: world.name } : null,
    openCharacter: character ? { id: character.id, name: character.name } : null,
    openBook: s.bookId,
    openPart: part ? partSummary(gate, part) : null,
    openMilestone: milestone ? { id: milestone.id, title: milestone.title } : null,
    tour: thread
      ? {
          id: thread.id,
          title: thread.title,
          stop: s.stopIndex + 1,
          stops: visibleStops(atlas, gate, thread).length,
          playing: s.touring,
        }
      : null,
    cameraPreset: s.presetId,
    spoilerHorizon: s.horizon,
    display: { effects: s.effects, realms: s.realms, narration: s.narration },
  };
}

const Id = z.string().min(1);
const EraInput = z
  .enum(['AD', 'GE', 'FE'])
  .describe('AD (Robots era), GE (Galactic Era) or FE (Foundation Era)');

export const agentTools: AgentTool[] = [
  tool({
    name: 'search_atlas',
    description:
      'Find worlds, characters, books, book parts, story threads and Seldon milestones by name. ' +
      'Use it first to get the ids the other tools take.',
    input: z.object({ query: z.string().min(1).describe('Words to look for, e.g. "Trantor" or "Daneel"') }),
    readOnly: true,
    run: ({ query }) => {
      const hits = searchAtlas(currentGate(), query);
      return { count: hits.length, results: hits.slice(0, 25) };
    },
  }),

  tool({
    name: 'get_view',
    description:
      'Describe what the atlas shows now: the date on the chronometer, the open world, character, ' +
      'book part, milestone or tour, and display settings.',
    input: z.object({}),
    readOnly: true,
    run: () => viewState(),
  }),

  tool({
    name: 'get_world',
    description:
      'Read the Encyclopedia Galactica entry for a world (or landmark) as it stands at the ' +
      "chronometer's date: current facts, history, its sky, who appears there and the book parts set there.",
    input: z.object({ id: Id.describe('World id, e.g. "terminus"') }),
    readOnly: true,
    run: ({ id }) => {
      const gate = currentGate();
      const w = atlas.worldById.get(id);
      if (!w || !worldVisible(atlas, gate, w)) return notFound('world', id);
      const { t } = useAtlas.getState();
      const { general, sky } = splitSkyFacets(w.facets);
      const facts = facetsAt(atlas, gate, general, t);
      const skyFacts = facetsAt(atlas, gate, sky, t);
      const system = visibleSky(gate, w);
      return {
        id: w.id,
        name: w.name,
        kind: w.kind,
        asOf: dateAt(t),
        ...(!worldExistsAt(atlas, w, t) && {
          onMap: false,
          note: `The map shows ${w.name} only${w.from ? ` from ${formatDate(w.from)}` : ''}${w.to ? ` until ${formatDate(w.to)}` : ''}.`,
        }),
        positionConfidence: w.positionConfidence,
        ...(w.positionNote ? { positionNote: w.positionNote } : {}),
        facts: facts.current.map(facetText),
        history: facts.earlier.map(facetText),
        sky: {
          ...(system ? { star: system.star, starName: system.starName, moons: system.moons } : {}),
          facts: [...skyFacts.current, ...skyFacts.earlier].map(facetText),
        },
        people: peopleAtWorld(atlas, gate, w.id).map((c) => ({ id: c.id, name: c.name })),
        parts: partsAtWorld(atlas, w.id).map((p) => partSummary(gate, p)),
      };
    },
  }),

  tool({
    name: 'get_character',
    description:
      'Read the encyclopedia entry for a character: facts, the names they go by, and the book parts they appear in.',
    input: z.object({ id: Id.describe('Character id, e.g. "hari-seldon"') }),
    readOnly: true,
    run: ({ id }) => {
      const gate = currentGate();
      const c = atlas.characterById.get(id);
      if (!c || !characterVisible(atlas, gate, c)) return notFound('character', id);
      const facts = facetsAt(atlas, gate, c.facets, useAtlas.getState().t);
      return {
        id: c.id,
        name: c.name,
        kind: c.kind,
        aliases: visibleAliases(gate, c),
        facts: facts.current.map(facetText),
        history: facts.earlier.map(facetText),
        parts: partsWithCharacter(atlas, c.id)
          .filter((p) => partVisible(gate, p))
          .map((p) => partSummary(gate, p)),
      };
    },
  }),

  tool({
    name: 'list_books',
    description:
      'List the books of the shared Robots, Galactic Empire and Foundation universe with their parts, ' +
      'in a chosen reading order.',
    input: z.object({
      order: z
        .enum(READING_ORDERS.map((o) => o.id) as [string, ...string[]])
        .optional()
        .describe(
          'publication, chronological (story time) or asimov (his 1988 suggested order); default asimov',
        ),
    }),
    readOnly: true,
    run: ({ order }) => {
      const gate = currentGate();
      const id = READING_ORDERS.find((o) => o.id === order)?.id ?? 'asimov';
      return readingOrder(atlas, id).map((b) => ({
        id: b.id,
        title: b.title,
        published: b.published,
        kind: b.kind,
        series: b.series,
        ...(b.flagNote ? { note: b.flagNote } : {}),
        parts: b.parts.map((p) => {
          const info = atlas.partById.get(p.id);
          return info ? partSummary(gate, info) : { id: p.id };
        }),
      }));
    },
  }),

  tool({
    name: 'list_threads',
    description: 'List the story threads that can be played as guided tours across the galaxy and the eras.',
    input: z.object({}),
    readOnly: true,
    run: () => {
      const gate = currentGate();
      return availableThreads(atlas, gate).map((th) => ({
        id: th.id,
        title: th.title,
        summary: th.summary,
        stops: visibleStops(atlas, gate, th).map((s) => ({
          date: formatDate(s.at),
          world: atlas.worldById.get(s.world)?.name ?? s.world,
          caption: s.caption,
        })),
      }));
    },
  }),

  tool({
    name: 'set_date',
    description:
      'Move the chronometer to a year, so the map and every entry show the galaxy as it was then. ' +
      'Returns the book parts set around that date.',
    input: z.object({
      era: EraInput,
      year: z.number().int().describe('Year in that era, e.g. 12067 for GE'),
    }),
    run: ({ era, year }) => {
      const t = Math.min(scale.tMax, Math.max(scale.tMin, atlas.t({ era, year })));
      const s = useAtlas.getState();
      s.setPlaying(false);
      s.setT(t);
      const gate = currentGate();
      const near = partsAt(atlas, t, 2).filter((p) => partVisible(gate, p));
      return {
        date: dateAt(t),
        ...(t !== atlas.t({ era, year }) ? { note: 'Clamped to the span the chronometer covers.' } : {}),
        partsAround: near.map((p) => partSummary(gate, p)),
      };
    },
  }),

  tool({
    name: 'show_world',
    description: 'Fly the camera to a world and open its encyclopedia entry for the reader.',
    input: z.object({ id: Id.describe('World id') }),
    run: ({ id }) => {
      const w = atlas.worldById.get(id);
      if (!w || !worldVisible(atlas, currentGate(), w)) return notFound('world', id);
      const s = useAtlas.getState();
      s.select(w.id);
      s.flyTo(w.id);
      return { shown: w.name };
    },
  }),

  tool({
    name: 'show_character',
    description: "Open a character's encyclopedia entry for the reader, over the world shown.",
    input: z.object({ id: Id.describe('Character id') }),
    run: ({ id }) => {
      const c = atlas.characterById.get(id);
      if (!c || !characterVisible(atlas, currentGate(), c)) return notFound('character', id);
      useAtlas.getState().openCharacter(c.id);
      return { shown: c.name };
    },
  }),

  tool({
    name: 'open_part',
    description: 'Open a book part: set its date, show its route and fly to its main world.',
    input: z.object({ id: Id.describe('Part id, "book/part", e.g. "foundation/the-mayors"') }),
    run: ({ id }) => {
      const p = atlas.partById.get(id);
      if (!p || !partVisible(currentGate(), p)) return notFound('book part', id);
      useAtlas.getState().openPart(p.id);
      return { opened: partSummary(currentGate(), p) };
    },
  }),

  tool({
    name: 'open_milestone',
    description:
      'Show a Seldon milestone (a Time Vault appearance or Seldon crisis): its date and its world.',
    input: z.object({ id: Id.describe('Milestone id') }),
    run: ({ id }) => {
      const gate = currentGate();
      const m = atlas.milestones.find((x) => x.id === id);
      if (!m || !milestoneVisible(gate, m)) return notFound('milestone', id);
      useAtlas.getState().openMilestone(m.id);
      return {
        title: m.title,
        date: formatDate(m.at),
        world: atlas.worldById.get(m.world)?.name ?? m.world,
        ...(m.seldon ? { seldon: m.seldon } : {}),
        ...(m.crisis ? { crisis: m.crisis } : {}),
      };
    },
  }),

  tool({
    name: 'start_tour',
    description:
      'Start the guided tour of a story thread, optionally at a given stop, or end the current tour.',
    input: z.object({
      id: Id.nullable().describe('Thread id, or null to end the tour'),
      stop: z.number().int().min(1).optional().describe('Stop to show, counting from 1; default 1'),
      play: z.boolean().optional().describe('Advance through the stops by itself; default false'),
    }),
    run: ({ id, stop, play }) => {
      const s = useAtlas.getState();
      if (id === null) {
        s.startThread(null);
        return { ended: true };
      }
      const gate = currentGate();
      const thread = availableThreads(atlas, gate).find((th) => th.id === id);
      if (!thread) return notFound('thread', id);
      const stops = visibleStops(atlas, gate, thread);
      const index = Math.min((stop ?? 1) - 1, stops.length - 1);
      const at = stops[index];
      s.startThread(thread.id, index);
      if (play) s.setTouring(true);
      return {
        thread: thread.title,
        stop: index + 1,
        of: stops.length,
        date: formatDate(at.at),
        world: atlas.worldById.get(at.world)?.name ?? at.world,
        caption: at.caption,
      };
    },
  }),

  tool({
    name: 'set_camera',
    description: 'Move the camera to one of the overview positions.',
    input: z.object({
      preset: z
        .enum(cameraPresets.map((p) => p.id) as [string, ...string[]])
        .describe(cameraPresets.map((p) => `${p.id}: ${p.caption}`).join('; ')),
    }),
    run: ({ preset }) => {
      useAtlas.getState().goToPreset(preset);
      return { camera: preset };
    },
  }),

  tool({
    name: 'set_display',
    description:
      'Change what the map draws: visual effects (glow, grain, scanlines), the political realms overlay, ' +
      'and narration of entries aloud.',
    input: z.object({
      effects: z.boolean().optional(),
      realms: z.boolean().optional(),
      narration: z.boolean().optional(),
    }),
    run: ({ effects, realms, narration }) => {
      const s = useAtlas.getState();
      if (effects !== undefined) s.setEffects(effects);
      if (realms !== undefined) s.setRealms(realms);
      if (narration !== undefined) s.setNarration(narration);
      return viewState().display;
    },
  }),
];
