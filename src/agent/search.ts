/**
 * Search for the `search_atlas` agent tool (docs/DESIGN.md §3.7). Names, ids and aliases match
 * first; descriptions (entry text, part summaries, tour captions, Seldon's words) match too, so
 * an agent can ask for "the robot who protects humanity". Only what the reader may see is searched.
 */
import type { Atlas } from '../model/atlas';
import { formatDate } from '../model/chronology';
import { visibleAliases } from '../model/entries';
import { milestoneVisible } from '../model/milestones';
import { characterVisible, partVisible, visibleFacets, worldVisible, type Gate } from '../model/spoilers';
import { availableThreads, visibleStops } from '../model/threads';

export interface SearchHit {
  type: 'world' | 'character' | 'book' | 'part' | 'thread' | 'milestone';
  id: string;
  name: string;
  detail: string;
  /** Matched on the name (or id, alias), or only on the description. */
  match: 'name' | 'text';
  /** The description that matched best, for text matches. */
  snippet?: string;
}

const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

const STOPWORDS = new Set(
  'a an and are as at by did does for from had has his her how in is it its of on or that the their them they this to was were what when where which who whom why with'.split(
    ' ',
  ),
);

/** A word's stem, loosely: "protects" and "protection" both start with "prote". */
const stem = (word: string) => word.slice(0, Math.max(4, word.length - 3));

/** The query's terms the text has, as word beginnings. */
function termsIn(stems: string[], text: string): string[] {
  const words = fold(text).split(/[^\p{L}\p{N}]+/u);
  return stems.filter((s) => words.some((w) => w.startsWith(s)));
}

interface Candidate {
  hit: Omit<SearchHit, 'match' | 'snippet'>;
  names: string[];
  texts: string[];
}

function candidates(a: Atlas, gate: Gate): Candidate[] {
  const out: Candidate[] = [];
  for (const w of a.worlds)
    if (worldVisible(a, gate, w))
      out.push({
        hit: { type: 'world', id: w.id, name: w.name, detail: w.kind },
        names: [w.name, w.id],
        texts: visibleFacets(gate, w.facets).map((f) => f.text),
      });
  for (const c of a.characters)
    if (characterVisible(a, gate, c))
      out.push({
        hit: { type: 'character', id: c.id, name: c.name, detail: c.kind },
        names: [c.name, c.id, ...visibleAliases(gate, c)],
        texts: visibleFacets(gate, c.facets).map((f) => f.text),
      });
  for (const b of a.books)
    out.push({
      hit: { type: 'book', id: b.id, name: b.title, detail: `${b.kind}, ${b.published}` },
      names: [b.title, b.id],
      texts: [],
    });
  for (const p of a.parts)
    if (partVisible(gate, p))
      out.push({
        hit: { type: 'part', id: p.id, name: p.title, detail: `${p.book.title}, ${formatDate(p.start)}` },
        names: [p.title, p.id],
        texts: [p.summary],
      });
  for (const th of availableThreads(a, gate))
    out.push({
      hit: { type: 'thread', id: th.id, name: th.title, detail: th.summary },
      names: [th.title, th.id],
      texts: [th.summary, ...visibleStops(a, gate, th).map((s) => s.caption)],
    });
  for (const m of a.milestones)
    if (milestoneVisible(gate, m))
      out.push({
        hit: { type: 'milestone', id: m.id, name: m.title, detail: formatDate(m.at) },
        names: [m.title, m.id],
        texts: [m.seldon, m.crisis].filter((x): x is string => !!x),
      });
  return out;
}

/**
 * Name matches (every word in the name, id or an alias) come first, in atlas order. Then
 * description matches, best first: one or two terms must all match, longer queries most of them,
 * counted across all of an entry's text.
 */
export function searchAtlas(a: Atlas, gate: Gate, query: string): SearchHit[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const stems = words.filter((w) => !STOPWORDS.has(w)).map(stem);
  const needed = stems.length <= 2 ? stems.length : Math.ceil(stems.length * 0.6);

  const byName: SearchHit[] = [];
  const byText: { hit: SearchHit; score: number }[] = [];
  for (const c of candidates(a, gate)) {
    const names = fold(c.names.join(' '));
    if (words.every((w) => names.includes(w))) {
      byName.push({ ...c.hit, match: 'name' });
      continue;
    }
    if (stems.length === 0) continue;
    // An entry matches on all its texts together; the text with most terms is the snippet.
    const found = new Set<string>();
    let best = { count: 0, text: '' };
    for (const text of c.texts) {
      const terms = termsIn(stems, text);
      terms.forEach((x) => found.add(x));
      if (terms.length > best.count) best = { count: terms.length, text };
    }
    if (found.size >= needed)
      byText.push({
        hit: { ...c.hit, match: 'text', snippet: best.text },
        score: found.size * 100 + best.count,
      });
  }
  byText.sort((x, y) => y.score - x.score);
  return [...byName, ...byText.map((x) => x.hit)];
}
