/**
 * What the narrator says: plain sentences built from an encyclopedia entry or a tour stop.
 * Only what the reader may see is read: facts behind the spoiler horizon stay unspoken, as do
 * earlier facts, out-of-universe notes and lists of links.
 */
import type { Atlas } from '../model/atlas';
import type { DateRef, World, Character, Milestone, ThreadStop } from '../model/schemas';
import { facetsAt, splitSkyFacets, visibleAliases, visibleSky } from '../model/entries';
import type { Gate } from '../model/spoilers';

const ERA_SPOKEN = { AD: 'A.D.', GE: 'of the Galactic Era', FE: 'of the Foundation Era' } as const;

/** "about the year 12,067 of the Galactic Era", read better than "c. 12,067 G.E.". */
export function spokenDate(d: Pick<DateRef, 'era' | 'year' | 'approx'>): string {
  const about = d.approx ? 'about ' : '';
  if (d.era === 'AD') return `${about}the year ${d.year} A.D.`;
  return `${about}the year ${d.year.toLocaleString('en-US')} ${ERA_SPOKEN[d.era]}`;
}

const STAR_SPOKEN = { red: 'red', orange: 'orange', yellow: 'yellow', white: 'white', blue: 'blue-white' };

export function worldScript(a: Atlas, gate: Gate, w: World, t: number): string {
  const { general, sky } = splitSkyFacets(w.facets);
  const lines = [`${w.name}.`, ...facetsAt(a, gate, general, t).current.map((f) => f.text)];
  const s = visibleSky(gate, w);
  if (s?.star) {
    const colour = STAR_SPOKEN[s.star];
    const article = /^[aeiou]/.test(colour) ? 'an' : 'a';
    lines.push(`It circles ${s.starName ? `${s.starName}, ` : ''}${article} ${colour} star.`);
  } else if (s?.starName) lines.push(`Its sun is ${s.starName}.`);
  if (s?.moons !== undefined)
    lines.push(
      s.moons === 0 ? 'It has no moon.' : s.moons === 1 ? 'It has one moon.' : `It has ${s.moons} moons.`,
    );
  lines.push(...facetsAt(a, gate, sky, t).current.map((f) => f.text));
  return lines.join(' ');
}

const KIND_SPOKEN: Record<Character['kind'], string> = { human: '', robot: 'A robot. ', other: '' };

export function characterScript(a: Atlas, gate: Gate, c: Character, t: number): string {
  const aliases = visibleAliases(gate, c);
  const aka = aliases.length ? ` Also known as ${aliases.join(', ')}.` : '';
  const facts = facetsAt(a, gate, c.facets, t).current.map((f) => f.text);
  return [`${c.name}.${aka}`, KIND_SPOKEN[c.kind] + facts.join(' ')].join(' ').trim();
}

export function stopScript(stop: Pick<ThreadStop, 'at' | 'caption'>, worldName: string): string {
  const when = spokenDate(stop.at);
  return `${worldName}, ${when}. ${stop.caption}`;
}

export function milestoneScript(
  m: Pick<Milestone, 'title' | 'at' | 'seldon' | 'crisis'>,
  worldName: string,
): string {
  const lines = [`${m.title}. ${worldName}, ${spokenDate(m.at)}.`];
  if (m.seldon) lines.push(m.crisis ? `Seldon's message. ${m.seldon}` : m.seldon);
  if (m.crisis) lines.push(`The crisis. ${m.crisis}`);
  return lines.join(' ');
}

/**
 * Splits text into sentence-sized pieces. Some browsers stop speaking a long utterance after
 * about fifteen seconds, so the narrator queues short ones instead.
 */
export function chunks(text: string, max = 220): string[] {
  // A sentence ends at . ! or ? followed by a space, so 22.3 stays whole.
  const sentences = text.split(/(?<=[.!?]["')\]]*)\s+/).map((x) => x + ' ');
  const out: string[] = [];
  let cur = '';
  for (const s of sentences) {
    if (cur && (cur + s).length > max) {
      out.push(cur.trim());
      cur = '';
    }
    cur += s;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
