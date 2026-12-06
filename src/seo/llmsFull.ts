/**
 * Builds /llms-full.txt (see https://llmstxt.org): the whole atlas as plain Markdown, so a
 * language model can read the content the 3D map shows. Written at build time by the
 * `llmsFull` plugin in vite.config.ts. Every fact here is the atlas's own original text.
 */
import type { Atlas } from '../model/atlas';
import { formatDate } from '../model/chronology';
import type { DateRef, Facet } from '../model/schemas';

const SERIES: Record<string, string> = {
  robots: 'Robots',
  empire: 'Galactic Empire',
  foundation: 'Foundation',
  bridge: 'Bridge (links between the series)',
};

function span(from?: DateRef, to?: DateRef): string {
  if (from && to) return ` (${formatDate(from)} to ${formatDate(to)})`;
  if (from) return ` (from ${formatDate(from)})`;
  if (to) return ` (until ${formatDate(to)})`;
  return '';
}

export function buildLlmsFull(a: Atlas, siteUrl: string): string {
  const partLabel = (id: string) => {
    const p = a.partById.get(id);
    return p ? `${p.book.title}, "${p.title}"` : id;
  };
  const worldName = (id: string) => a.worldById.get(id)?.name ?? id;
  const facet = (f: Facet) => {
    const source = f.revealedBy.length ? ` [${f.revealedBy.map(partLabel).join('; ')}]` : '';
    const note = f.ooc ? ` Note: ${f.ooc}` : '';
    return `- ${f.text}${span(f.from, f.to)}${source}${note}`;
  };

  const out: string[] = [
    '# Galactic Atlas: Asimov World (full text)',
    '',
    "> A time-aware 3D atlas of Isaac Asimov's shared Robots, Galactic Empire and Foundation universe. " +
      'This file holds everything the map shows, as text.',
    '',
    `Site: ${siteUrl}`,
    '',
    'A non-commercial fan project. All text is original; it summarises and paraphrases, and never ' +
      "quotes the books. Isaac Asimov's works belong to their rights holders. This file contains " +
      'spoilers for every book. Each fact names, in square brackets, the book part that reveals it.',
    '',
    '## Dating systems',
    '',
    '- A.D.: the familiar calendar, used for the Robot stories.',
    '- G.E. (Galactic Era): counted from the founding of the Galactic Empire.',
    '- F.E. (Foundation Era): counted from the setting up of the Foundation on Terminus.',
    ...a.chronologyNotes.map((n) => `- ${n}`),
    '',
    '## Books',
    '',
  ];

  for (const b of a.books) {
    out.push(`### ${b.title} (${b.published}, ${b.kind}, ${SERIES[b.series]} series)`, '');
    if (b.flagNote) out.push(`Canon note: ${b.flagNote}`, '');
    for (const p of b.parts) {
      const where = p.worlds.map(worldName).join(', ') + (p.place ? ` (${p.place})` : '');
      out.push(`- **${p.title}**, ${formatDate(p.start)}, ${where}: ${p.summary}`);
    }
    out.push('');
  }

  out.push('## Worlds and places', '');
  for (const w of a.worlds) {
    out.push(`### ${w.name}${w.kind === 'landmark' ? ' (landmark)' : ''}${span(w.from, w.to)}`, '');
    const general = w.facets.filter((f) => f.topic !== 'sky');
    const sky = w.facets.filter((f) => f.topic === 'sky');
    out.push(...general.map(facet));
    if (w.sky || sky.length) {
      const s = w.sky;
      const star = [s?.starName, s?.star && `${s.star} star`].filter(Boolean).join(', ');
      const head = [star && `Star: ${star}`, s?.moons !== undefined && `Moons: ${s.moons}`].filter(Boolean);
      out.push('', `Sun and sky${head.length ? ` (${head.join('; ')})` : ''}:`, ...sky.map(facet));
    }
    out.push(
      '',
      `Position on the map: ${w.positionConfidence}.${w.positionNote ? ` ${w.positionNote}` : ''}`,
      '',
    );
  }

  out.push('## Characters', '');
  for (const c of a.characters) {
    const aka = c.aliases.length ? `, also known as ${c.aliases.map((x) => x.name).join(', ')}` : '';
    out.push(`### ${c.name} (${c.kind}${aka})`, '', ...c.facets.map(facet), '');
  }

  out.push('## Realms', '');
  for (const p of a.polities) out.push(`- **${p.name}**, centred on ${worldName(p.center)}: ${p.summary}`);
  out.push('');

  out.push("## Seldon's appearances and the Seldon crises", '');
  for (const m of a.milestones) {
    out.push(`### ${m.title} (${formatDate(m.at)}, ${worldName(m.world)})`, '');
    if (m.seldon) out.push(`- What Seldon says: ${m.seldon}`);
    if (m.crisis) out.push(`- The crisis: ${m.crisis}`);
    out.push(`- Source: ${m.parts.map(partLabel).join('; ')}`, '');
  }

  out.push('## Threads through the books', '');
  for (const t of a.threads) {
    out.push(`### ${t.title}`, '', t.summary, '');
    for (const s of t.stops) out.push(`- ${formatDate(s.at)}, ${worldName(s.world)}: ${s.caption}`);
    out.push('');
  }

  return out.join('\n');
}
