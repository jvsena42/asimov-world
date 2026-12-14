/**
 * Script tools an AI agent in the browser can call through WebMCP (docs/DESIGN.md §3.7): read
 * the atlas and drive the map the way a reader would. Two more tools are forms in the panel
 * (`show_world`, `set_display`; see ControlPanel.tsx). Every tool answers from what the reader may
 * see, so the spoiler horizon holds for agents too. Registration lives in ./webmcp.ts; these
 * definitions are plain objects so they can be tested without a browser.
 */
import { z } from 'zod';
import { atlas, partsAtWorld, partsWithCharacter, type PartInfo } from '../model/atlas';
import { formatDate, fromT } from '../model/chronology';
import { facetsAt, peopleAtWorld, splitSkyFacets, visibleAliases, visibleSky } from '../model/entries';
import { milestoneVisible } from '../model/milestones';
import type { Book, Character, Era, Facet, World } from '../model/schemas';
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
import { searchAtlas } from './search';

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

/** The span the chronometer covers, for notes about clamped dates. */
const SPAN = `${dateAt(scale.tMin)} to ${dateAt(scale.tMax)}`;

const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/** Places are given as `{ id, name }`, so a name read in one answer can be passed to the next tool. */
const worldRef = (id: string) => ({ id, name: atlas.worldById.get(id)?.name ?? id });

/** A world the reader may see, by id or by its exact name. */
function findWorld(gate: Gate, key: string): World | undefined {
  const w = atlas.worldById.get(key) ?? atlas.worlds.find((x) => fold(x.name) === fold(key));
  return w && worldVisible(atlas, gate, w) ? w : undefined;
}

/** A character the reader may see, by id, exact name or an alias the reader knows. */
function findCharacter(gate: Gate, key: string): Character | undefined {
  const k = fold(key);
  const c =
    atlas.characterById.get(key) ??
    atlas.characters.find((x) => fold(x.name) === k || visibleAliases(gate, x).some((al) => fold(al) === k));
  return c && characterVisible(atlas, gate, c) ? c : undefined;
}

/**
 * Whether the reader chose a spoiler setting (docs/DESIGN.md §3.6). "undecided": the horizon is
 * off only because the reader has not answered the first-run notice yet.
 */
function spoilerSetting(): 'on' | 'off' | 'undecided' {
  const { horizon, noticeDismissed } = useAtlas.getState();
  return horizon ? 'on' : noticeDismissed ? 'off' : 'undecided';
}

const SPOILER_NOTICE =
  'The reader has not said whether they mind spoilers. Ask before repeating plot details, ' +
  'or suggest turning on the spoiler horizon.';

/** Adds a reminder to answers that carry plot, while the reader's spoiler setting is undecided. */
function withSpoilerNotice<T extends object>(result: T): T | (T & { spoilerNotice: string }) {
  return spoilerSetting() === 'undecided' ? { ...result, spoilerNotice: SPOILER_NOTICE } : result;
}

/** Said in every tool that returns plot. */
const PLOT =
  ' If the answer has a spoilerNotice, ask the reader about spoilers before repeating plot details.';

function facetText(f: Facet) {
  return {
    text: f.text,
    ...(f.ooc ? { note: f.ooc } : {}),
    ...(f.from ? { from: formatDate(f.from) } : {}),
    ...(f.to ? { until: formatDate(f.to) } : {}),
  };
}

/** A part as the reader may know it: unread parts keep only the shelf's safe label. */
function partSummary(gate: Gate, p: PartInfo, withSummary = true) {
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
    worlds: p.worlds.map(worldRef),
    ...(p.place ? { place: p.place } : {}),
    ...(withSummary ? { summary: p.summary } : {}),
  };
}

function bookSummary(gate: Gate, b: Book, withSummaries: boolean) {
  return {
    id: b.id,
    title: b.title,
    published: b.published,
    kind: b.kind,
    series: b.series,
    ...(b.flagNote ? { note: b.flagNote } : {}),
    parts: b.parts.map((p) => {
      const info = atlas.partById.get(p.id);
      return info ? partSummary(gate, info, withSummaries) : { id: p.id };
    }),
  };
}

/** What the map shows right now. */
export function viewState() {
  const s = useAtlas.getState();
  const gate = currentGate();
  const world = s.selectedId ? atlas.worldById.get(s.selectedId) : undefined;
  const character = s.characterId ? atlas.characterById.get(s.characterId) : undefined;
  const book = s.bookId ? atlas.bookById.get(s.bookId) : undefined;
  const part = s.partId ? atlas.partById.get(s.partId) : undefined;
  const thread = s.threadId ? atlas.threads.find((x) => x.id === s.threadId) : undefined;
  const milestone = s.milestoneId ? atlas.milestones.find((m) => m.id === s.milestoneId) : undefined;
  const stops = thread ? visibleStops(atlas, gate, thread) : [];
  const stop = stops[Math.min(s.stopIndex, stops.length - 1)];
  return {
    date: dateAt(s.t),
    era: fromT(s.t, atlas.epochs).era,
    playing: s.playing,
    selectedWorld: world ? worldRef(world.id) : null,
    openCharacter: character ? { id: character.id, name: character.name } : null,
    openBook: book ? { id: book.id, title: book.title } : null,
    openPart: part ? partSummary(gate, part, false) : null,
    openMilestone: milestone ? { id: milestone.id, title: milestone.title } : null,
    tour:
      thread && stop
        ? {
            id: thread.id,
            title: thread.title,
            stop: Math.min(s.stopIndex, stops.length - 1) + 1,
            stops: stops.length,
            world: worldRef(stop.world),
            playing: s.touring,
          }
        : null,
    cameraPreset: s.presetId,
    spoilerHorizon: spoilerSetting(),
    display: { effects: s.effects, realms: s.realms, narration: s.narration },
  };
}

const Id = z.string().min(1);
const EraInput = z
  .enum(['AD', 'GE', 'FE'])
  .describe('AD (Robots era), GE (Galactic Era) or FE (Foundation Era)');

/** Optional date for reading an entry at another time without moving the reader's map. */
const AsOf = {
  era: EraInput.optional().describe('With year: read the entry as of this date instead of the map’s'),
  year: z.number().int().optional().describe('With era: the year in that era'),
};

/** The time to read an entry at: the date asked for, or the chronometer's. */
function entryTime(era: Era | undefined, year: number | undefined): number | ToolError {
  if (era === undefined && year === undefined) return useAtlas.getState().t;
  if (era === undefined || year === undefined) return { error: 'Give both era and year, or neither.' };
  return atlas.t({ era, year });
}

export const agentTools: AgentTool[] = [
  tool({
    name: 'search_atlas',
    description:
      'Find worlds, characters, books, book parts, story threads and Seldon milestones by name, or by ' +
      'words in their descriptions (e.g. "robot who protects humanity"). Use it first to get the ids ' +
      'the other tools take.' +
      PLOT,
    input: z.object({
      query: z.string().min(1).describe('A name, or words describing what to find'),
    }),
    readOnly: true,
    run: ({ query }) => {
      const hits = searchAtlas(atlas, currentGate(), query);
      return withSpoilerNotice({ count: hits.length, results: hits.slice(0, 25) });
    },
  }),

  tool({
    name: 'get_view',
    description:
      'Describe what the atlas shows now: the date on the chronometer, the open world, character, ' +
      'book, part, milestone or tour, and display settings. Check spoilerHorizon before talking about ' +
      'plot: "undecided" means the reader has not chosen yet, so ask whether they mind spoilers.',
    input: z.object({}),
    readOnly: true,
    run: () => viewState(),
  }),

  tool({
    name: 'get_world',
    description:
      'Read the Encyclopedia Galactica entry for a world (or landmark) as it stands at a date: current ' +
      'facts, history, its sky, who appears there and the book parts set there. Reads at the ' +
      "chronometer's date unless era and year are given; the reader's map does not move." +
      PLOT,
    input: z.object({ id: Id.describe('World id or exact name, e.g. "terminus"'), ...AsOf }),
    readOnly: true,
    run: ({ id, era, year }) => {
      const gate = currentGate();
      const w = findWorld(gate, id);
      if (!w) return notFound('world', id);
      const t = entryTime(era, year);
      if (typeof t !== 'number') return t;
      const { general, sky } = splitSkyFacets(w.facets);
      const facts = facetsAt(atlas, gate, general, t);
      const skyFacts = facetsAt(atlas, gate, sky, t);
      const system = visibleSky(gate, w);
      return withSpoilerNotice({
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
      });
    },
  }),

  tool({
    name: 'get_character',
    description:
      'Read the encyclopedia entry for a character at a date: facts, the names they go by, and the book ' +
      "parts they appear in. Reads at the chronometer's date unless era and year are given; the " +
      "reader's map does not move." +
      PLOT,
    input: z.object({
      id: Id.describe('Character id, exact name or alias, e.g. "hari-seldon"'),
      ...AsOf,
    }),
    readOnly: true,
    run: ({ id, era, year }) => {
      const gate = currentGate();
      const c = findCharacter(gate, id);
      if (!c) return notFound('character', id);
      const t = entryTime(era, year);
      if (typeof t !== 'number') return t;
      const facts = facetsAt(atlas, gate, c.facets, t);
      return withSpoilerNotice({
        id: c.id,
        name: c.name,
        kind: c.kind,
        asOf: dateAt(t),
        aliases: visibleAliases(gate, c),
        facts: facts.current.map(facetText),
        history: facts.earlier.map(facetText),
        parts: partsWithCharacter(atlas, c.id)
          .filter((p) => partVisible(gate, p))
          .map((p) => partSummary(gate, p)),
      });
    },
  }),

  tool({
    name: 'list_books',
    description:
      'List the books of the shared Robots, Galactic Empire and Foundation universe and their parts, in a ' +
      'reading order. Part summaries are left out unless asked for, or one book is asked for.' +
      PLOT,
    input: z.object({
      order: z
        .enum(READING_ORDERS.map((o) => o.id) as [string, ...string[]])
        .optional()
        .describe(
          'publication, chronological (story time) or asimov (his 1988 suggested order); default asimov',
        ),
      book: Id.optional().describe('Only this book (id), with its part summaries'),
      summaries: z.boolean().optional().describe('Include part summaries; default false'),
    }),
    readOnly: true,
    run: ({ order, book, summaries }) => {
      const gate = currentGate();
      if (book !== undefined) {
        const b = atlas.bookById.get(book);
        if (!b) return notFound('book', book);
        return withSpoilerNotice(bookSummary(gate, b, summaries ?? true));
      }
      const id = READING_ORDERS.find((o) => o.id === order)?.id ?? 'asimov';
      return withSpoilerNotice({
        books: readingOrder(atlas, id).map((b) => bookSummary(gate, b, summaries ?? false)),
      });
    },
  }),

  tool({
    name: 'list_threads',
    description:
      'List the story threads that can be played as guided tours across the galaxy and the eras.' + PLOT,
    input: z.object({}),
    readOnly: true,
    run: () => {
      const gate = currentGate();
      return withSpoilerNotice({
        threads: availableThreads(atlas, gate).map((th) => ({
          id: th.id,
          title: th.title,
          summary: th.summary,
          stops: visibleStops(atlas, gate, th).map((s) => ({
            date: formatDate(s.at),
            world: worldRef(s.world),
            caption: s.caption,
          })),
        })),
      });
    },
  }),

  tool({
    name: 'set_date',
    description:
      'Move the chronometer to a year, so the map and every entry show the galaxy as it was then. ' +
      `The chronometer covers ${SPAN}. Returns the book parts set around that date and the new view.` +
      PLOT,
    input: z.object({
      era: EraInput,
      year: z.number().int().describe('Year in that era, e.g. 12067 for GE'),
    }),
    run: ({ era, year }) => {
      const asked = atlas.t({ era, year });
      const t = Math.min(scale.tMax, Math.max(scale.tMin, asked));
      const s = useAtlas.getState();
      s.setPlaying(false);
      s.setT(t);
      const gate = currentGate();
      const near = partsAt(atlas, t, 2).filter((p) => partVisible(gate, p));
      return withSpoilerNotice({
        date: dateAt(t),
        ...(t !== asked ? { note: `Moved to the nearest date the chronometer covers (${SPAN}).` } : {}),
        partsAround: near.map((p) => partSummary(gate, p)),
        view: viewState(),
      });
    },
  }),

  tool({
    name: 'show_character',
    description: "Open a character's encyclopedia entry for the reader, over the world shown.",
    input: z.object({ id: Id.describe('Character id, exact name or alias') }),
    run: ({ id }) => {
      const c = findCharacter(currentGate(), id);
      if (!c) return notFound('character', id);
      useAtlas.getState().openCharacter(c.id);
      return { shown: { id: c.id, name: c.name }, view: viewState() };
    },
  }),

  tool({
    name: 'open_book',
    description:
      "Open a book on the chronometer, so its parts are marked on the reader's timeline. Null closes it.",
    input: z.object({ id: Id.nullable().describe('Book id, or null to close the open book') }),
    run: ({ id }) => {
      const s = useAtlas.getState();
      if (id === null) {
        s.openBook(null);
        return { closed: true, view: viewState() };
      }
      const b = atlas.bookById.get(id);
      if (!b) return notFound('book', id);
      s.openBook(b.id);
      return withSpoilerNotice({ opened: bookSummary(currentGate(), b, false), view: viewState() });
    },
  }),

  tool({
    name: 'open_part',
    description: 'Open a book part: set its date, show its route and fly to its main world.' + PLOT,
    input: z.object({ id: Id.describe('Part id, "book/part", e.g. "foundation/the-mayors"') }),
    run: ({ id }) => {
      const p = atlas.partById.get(id);
      if (!p || !partVisible(currentGate(), p)) return notFound('book part', id);
      useAtlas.getState().openPart(p.id);
      return withSpoilerNotice({ opened: partSummary(currentGate(), p), view: viewState() });
    },
  }),

  tool({
    name: 'open_milestone',
    description:
      'Show a Seldon milestone (a Time Vault appearance or Seldon crisis): its date and its world.' + PLOT,
    input: z.object({ id: Id.describe('Milestone id') }),
    run: ({ id }) => {
      const gate = currentGate();
      const m = atlas.milestones.find((x) => x.id === id);
      if (!m || !milestoneVisible(gate, m)) return notFound('milestone', id);
      useAtlas.getState().openMilestone(m.id);
      return withSpoilerNotice({
        title: m.title,
        date: formatDate(m.at),
        world: worldRef(m.world),
        ...(m.seldon ? { seldon: m.seldon } : {}),
        ...(m.crisis ? { crisis: m.crisis } : {}),
        view: viewState(),
      });
    },
  }),

  tool({
    name: 'start_tour',
    description:
      'Start the guided tour of a story thread, optionally at a given stop, or end the current tour.' + PLOT,
    input: z.object({
      id: Id.nullable().describe('Thread id, or null to end the tour'),
      stop: z.number().int().min(1).optional().describe('Stop to show, counting from 1; default 1'),
      play: z.boolean().optional().describe('Advance through the stops by itself; default false'),
    }),
    run: ({ id, stop, play }) => {
      const s = useAtlas.getState();
      if (id === null) {
        s.startThread(null);
        return { ended: true, view: viewState() };
      }
      const gate = currentGate();
      const thread = availableThreads(atlas, gate).find((th) => th.id === id);
      if (!thread) return notFound('thread', id);
      const stops = visibleStops(atlas, gate, thread);
      const index = Math.min((stop ?? 1) - 1, stops.length - 1);
      const at = stops[index];
      s.startThread(thread.id, index);
      if (play) s.setTouring(true);
      return withSpoilerNotice({
        thread: thread.title,
        stop: index + 1,
        of: stops.length,
        ...(stop !== undefined && stop > stops.length
          ? { note: `This tour has ${stops.length} stops the reader may see; showing the last.` }
          : {}),
        date: formatDate(at.at),
        world: worldRef(at.world),
        caption: at.caption,
        view: viewState(),
      });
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
      return { camera: preset, view: viewState() };
    },
  }),
];
