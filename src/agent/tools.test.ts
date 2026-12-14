import { beforeEach, describe, expect, it } from 'vitest';
import { atlas } from '../model/atlas';
import { START_T, useAtlas } from '../state/store';
import { agentTools, type AgentTool } from './tools';
import { answerAgent, findModelContext, registerAgentTools } from './webmcp';

function byName(name: string): AgentTool {
  const t = agentTools.find((x) => x.name === name);
  if (!t) throw new Error(`no tool ${name}`);
  return t;
}
const call = (name: string, input: unknown = {}) => byName(name).execute(input) as Record<string, unknown>;

/** The first part of the first book: read once its book has one part read. */
const firstPart = atlas.parts[0];

beforeEach(() =>
  useAtlas.setState({
    t: START_T,
    horizon: false,
    progress: {},
    selectedId: null,
    characterId: null,
    partId: null,
    bookId: null,
    threadId: null,
    milestoneId: null,
  }),
);

describe('tool definitions', () => {
  it('have unique snake_case names, descriptions and object schemas', () => {
    const names = agentTools.map((t) => t.name);
    expect(new Set(names).size).toBe(names.length);
    for (const t of agentTools) {
      expect(t.name).toMatch(/^[a-z]+(_[a-z]+)*$/);
      expect(t.description.length).toBeGreaterThan(20);
      expect(t.inputSchema.type).toBe('object');
      expect(t.inputSchema).not.toHaveProperty('$schema');
    }
  });

  it('return an error, not an exception, for bad input', () => {
    expect(call('get_world', {})).toHaveProperty('error');
    expect(call('set_date', { era: 'XX', year: 1 })).toHaveProperty('error');
    expect(call('get_world', { id: 'nowhere' })).toHaveProperty('error');
  });
});

describe('reading the atlas', () => {
  it('search finds worlds and characters by name, ignoring case', () => {
    const { results } = call('search_atlas', { query: 'TERMINUS' }) as { results: { id: string }[] };
    expect(results.map((r) => r.id)).toContain('terminus');
    const seldon = call('search_atlas', { query: 'seldon' }) as { results: { type: string }[] };
    expect(seldon.results.some((r) => r.type === 'character')).toBe(true);
  });

  it('a world entry lists its facts and the parts set there', () => {
    const w = call('get_world', { id: 'terminus' });
    expect(w.name).toBe('Terminus');
    expect(Array.isArray(w.parts)).toBe(true);
    expect((w.parts as unknown[]).length).toBeGreaterThan(0);
  });

  it('respects the spoiler horizon', () => {
    useAtlas.setState({ horizon: true, progress: {} });
    const w = atlas.worlds.find((x) => x.kind === 'world');
    if (!w) throw new Error('no worlds');
    expect(call('get_world', { id: w.id })).toHaveProperty('error');
    // Book titles are never hidden, but the world itself is.
    const { results } = call('search_atlas', { query: w.name }) as { results: { type: string }[] };
    expect(results.filter((r) => r.type === 'world')).toEqual([]);
    const { books } = call('list_books', { summaries: true }) as {
      books: { parts: { read?: boolean; summary?: string }[] }[];
    };
    expect(books.every((b) => b.parts.every((p) => p.read === false && !p.summary))).toBe(true);
    useAtlas.setState({ progress: { [firstPart.book.id]: 1 } });
    expect(call('open_part', { id: firstPart.id })).not.toHaveProperty('error');
  });
});

describe('driving the map', () => {
  it('set_date moves the chronometer and reports the date', () => {
    const r = call('set_date', { era: 'FE', year: 50 });
    expect(r.date).toBe('50 F.E.');
    expect(useAtlas.getState().t).toBe(atlas.t({ era: 'FE', year: 50 }));
  });

  it('start_tour shows the asked stop, and null ends the tour', () => {
    const thread = atlas.threads[0];
    const r = call('start_tour', { id: thread.id, stop: 2 });
    expect(r.stop).toBe(2);
    expect(useAtlas.getState().t).toBe(atlas.t(thread.stops[1].at));
    expect(useAtlas.getState().focusWorldId).toBe(thread.stops[1].world);
    expect(useAtlas.getState().threadId).toBe(thread.id);
    expect(useAtlas.getState().stopIndex).toBe(1);
    call('start_tour', { id: null });
    expect(useAtlas.getState().threadId).toBeNull();
  });
});

describe('registration', () => {
  it('prefers document.modelContext and falls back to navigator', () => {
    const ctx = { registerTool: () => undefined };
    expect(findModelContext({ modelContext: ctx }, {})).toBe(ctx);
    expect(findModelContext({}, { modelContext: ctx })).toBe(ctx);
    expect(findModelContext({}, {})).toBeUndefined();
  });

  it('registers every tool with the signal, and survives one failing', async () => {
    const seen: string[] = [];
    const signal = new AbortController().signal;
    const ctx = {
      registerTool: (t: { name: string }, o?: { signal?: AbortSignal }) => {
        expect(o?.signal).toBe(signal);
        seen.push(t.name);
        return t.name === 'get_view' ? Promise.reject(new Error('taken')) : Promise.resolve();
      },
    };
    const warn = console.warn;
    console.warn = () => undefined;
    registerAgentTools(ctx, agentTools, signal);
    await new Promise((r) => setTimeout(r, 0));
    console.warn = warn;
    expect(seen).toEqual(agentTools.map((t) => t.name));
  });
});

describe('entries follow the date (issue #25)', () => {
  const facts = (era: 'AD' | 'GE' | 'FE', year: number) => {
    call('set_date', { era, year });
    return call('get_world', { id: 'trantor' }) as {
      facts: { text: string }[];
      history: { text: string }[];
      note?: string;
    };
  };
  const has = (list: { text: string }[], start: string) => list.some((f) => f.text.startsWith(start));

  it('Trantor is the imperial capital only while the Empire stands', () => {
    expect(has(facts('AD', 9000).facts, 'Capital of the Galactic Empire')).toBe(false);
    expect(has(facts('GE', 12067).facts, 'Capital of the Galactic Empire')).toBe(true);
    const after = facts('FE', 300);
    expect(has(after.facts, 'Capital of the Galactic Empire')).toBe(false);
    expect(has(after.history, 'Capital of the Galactic Empire')).toBe(true);
    expect(has(after.history, 'Its whole land surface is one city')).toBe(true);
  });

  it('says when the date is outside the span the map shows the world', () => {
    expect(facts('AD', 3500).note).toMatch(/only from/);
    expect(facts('GE', 12067).note).toBeUndefined();
  });
});

describe('form tools', () => {
  it('answer only submissions an agent made', async () => {
    let answered: unknown;
    const agentSubmit = Object.assign(new Event('submit'), {
      agentInvoked: true,
      respondWith: (p: Promise<unknown>) => void p.then((v) => (answered = v)),
    });
    answerAgent(agentSubmit, () => ({ shown: 'Trantor' }));
    await new Promise((r) => setTimeout(r, 0));
    expect(answered).toEqual({ shown: 'Trantor' });

    let ran = false;
    answerAgent(new Event('submit'), () => (ran = true));
    await new Promise((r) => setTimeout(r, 0));
    expect(ran).toBe(false);
  });

  it('the store counts calls, so a repeated tool shows again', () => {
    useAtlas.setState({ agentCall: null });
    useAtlas.getState().noteAgentCall('set_date');
    useAtlas.getState().noteAgentCall('set_date');
    expect(useAtlas.getState().agentCall).toEqual({ tool: 'set_date', nonce: 2 });
  });
});

describe('issue #27: easier for agents', () => {
  beforeEach(() => useAtlas.setState({ noticeDismissed: true }));

  it('tells the agent when the reader has not chosen a spoiler setting', () => {
    useAtlas.setState({ horizon: false, noticeDismissed: false });
    expect((call('get_view') as { spoilerHorizon: string }).spoilerHorizon).toBe('undecided');
    expect(call('get_world', { id: 'trantor' })).toHaveProperty('spoilerNotice');
    useAtlas.setState({ noticeDismissed: true });
    expect((call('get_view') as { spoilerHorizon: string }).spoilerHorizon).toBe('off');
    expect(call('get_world', { id: 'trantor' })).not.toHaveProperty('spoilerNotice');
    useAtlas.setState({ horizon: true });
    expect((call('get_view') as { spoilerHorizon: string }).spoilerHorizon).toBe('on');
  });

  it('reads an entry at another date without moving the map', () => {
    const before = useAtlas.getState().t;
    const w = call('get_world', { id: 'trantor', era: 'FE', year: 300 }) as { asOf: string };
    expect(w.asOf).toBe('300 F.E.');
    expect(useAtlas.getState().t).toBe(before);
    expect(call('get_character', { id: 'hari-seldon', era: 'FE', year: 300 })).toHaveProperty(
      'asOf',
      '300 F.E.',
    );
    expect(call('get_world', { id: 'trantor', era: 'FE' })).toHaveProperty('error');
  });

  it('gives worlds as ids with names, and takes names as input', () => {
    const r = call('open_part', { id: 'foundation/the-mayors' }) as {
      opened: { worlds: { id: string; name: string }[] };
    };
    expect(r.opened.worlds[0]).toEqual({ id: 'terminus', name: 'Terminus' });
    expect(call('get_world', { id: 'Terminus' })).toHaveProperty('id', 'terminus');
    expect(call('get_character', { id: 'Hari Seldon' })).toHaveProperty('id', 'hari-seldon');
  });

  it('action tools return what is on screen', () => {
    const thread = atlas.threads[0];
    const r = call('start_tour', { id: thread.id, stop: 2 }) as { view: { tour: { stop: number } } };
    expect(r.view.tour.stop).toBe(2);
    expect((call('set_date', { era: 'FE', year: 50 }) as { view: { date: string } }).view.date).toBe(
      '50 F.E.',
    );
  });

  it('search covers descriptions, after name matches', () => {
    const { results } = call('search_atlas', { query: 'robot who protects humanity' }) as {
      results: { id: string; match: string }[];
    };
    expect(results.map((x) => x.id)).toContain('daneel-olivaw');
    expect(results.every((x) => x.match === 'text')).toBe(true);
    const named = call('search_atlas', { query: 'Trantor' }) as { results: { id: string; match: string }[] };
    expect(named.results[0]).toMatchObject({ id: 'trantor', match: 'name' });
  });

  it('search leaves out descriptions the spoiler horizon hides', () => {
    useAtlas.setState({ horizon: true, progress: {} });
    const { results } = call('search_atlas', { query: 'robot who protects humanity' }) as {
      results: { id: string }[];
    };
    expect(results.map((x) => x.id)).not.toContain('daneel-olivaw');
  });

  it('list_books is small by default and can list one book', () => {
    const all = JSON.stringify(call('list_books'));
    expect(all).not.toContain('"summary"');
    expect(all.length).toBeLessThan(20000);
    const one = call('list_books', { book: 'foundation' }) as { id: string; parts: { summary?: string }[] };
    expect(one.id).toBe('foundation');
    expect(one.parts[0].summary).toBeTruthy();
  });

  it('opens and closes a book', () => {
    call('open_book', { id: 'foundation' });
    expect(useAtlas.getState().bookId).toBe('foundation');
    call('open_book', { id: null });
    expect(useAtlas.getState().bookId).toBeNull();
  });

  it('says when it changed an out-of-range request', () => {
    expect((call('set_date', { era: 'FE', year: 9999 }) as { note: string }).note).toMatch(/ to /);
    const thread = atlas.threads[0];
    const r = call('start_tour', { id: thread.id, stop: 99 }) as { note: string; stop: number; of: number };
    expect(r.stop).toBe(r.of);
    expect(r.note).toMatch(/stops/);
  });
});
