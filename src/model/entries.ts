/**
 * Building encyclopedia entries (docs/DESIGN.md §3.4): which facts are true at the chosen
 * time, who appears where, and which dates need a chronology note.
 */
import type { Atlas, PartInfo } from './atlas';
import type { Character, Facet, Sky, World } from './schemas';
import type { Gate } from './spoilers';
import { characterVisible, visibleFacets } from './spoilers';

export interface FacetsAt {
  /** True at time `t`. */
  current: Facet[];
  /** No longer true at `t` (shown as history). */
  earlier: Facet[];
}

/**
 * Splits the reader's visible facets by in-universe time. Facts that only become true
 * after `t` are left out: an entry never mentions its own future.
 */
export function facetsAt(a: Atlas, gate: Gate, facets: Facet[], t: number): FacetsAt {
  const current: Facet[] = [];
  const earlier: Facet[] = [];
  for (const f of visibleFacets(gate, facets)) {
    if (f.from && t < a.t(f.from)) continue;
    if (f.to && t > a.t(f.to)) earlier.push(f);
    else current.push(f);
  }
  return { current, earlier };
}

/** Splits a world's facts into general ones and astronomical (`sky`) ones. */
export function splitSkyFacets(facets: Facet[]): { general: Facet[]; sky: Facet[] } {
  return {
    general: facets.filter((f) => f.topic !== 'sky'),
    sky: facets.filter((f) => f.topic === 'sky'),
  };
}

/** The world's star and moons, once the reader has reached a part that describes them. */
export function visibleSky(gate: Gate, w: World): Sky | undefined {
  return w.sky && w.sky.revealedBy.some(gate) ? w.sky : undefined;
}

/** Characters the reader knows who appear in readable parts set on a world. */
export function peopleAtWorld(a: Atlas, gate: Gate, worldId: string): Character[] {
  const ids = new Set<string>();
  for (const p of a.parts)
    if (gate(p.id) && p.worlds.includes(worldId)) p.characters.forEach((c) => ids.add(c));
  return [...ids]
    .map((id) => a.characterById.get(id))
    .filter((c): c is Character => !!c && characterVisible(a, gate, c))
    .sort((x, y) => x.name.localeCompare(y.name));
}

/** Aliases the reader has unlocked. */
export function visibleAliases(gate: Gate, c: Character): string[] {
  return c.aliases.filter((al) => gate(al.revealedBy)).map((al) => al.name);
}

/** Distinct chronology notes on a list of parts' dates. */
export function chronologyNotes(parts: PartInfo[]): { part: PartInfo; note: string }[] {
  const seen = new Set<string>();
  const out: { part: PartInfo; note: string }[] = [];
  for (const p of parts) {
    for (const d of [p.start, p.end]) {
      if (d?.note && !seen.has(d.note)) {
        seen.add(d.note);
        out.push({ part: p, note: d.note });
      }
    }
  }
  return out;
}
