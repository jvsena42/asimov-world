/** Threads: storylines across eras, played as guided tours (docs/DESIGN.md §3.5). */
import type { Atlas } from './atlas';
import type { Thread, ThreadStop } from './schemas';
import type { Gate } from './spoilers';

export interface Stop extends ThreadStop {
  t: number;
}

/**
 * The stops the reader may see, in time order. With the spoiler horizon on, the tour
 * ends at the first stop the reader has not reached, even if a later one is unlocked:
 * a thread is a story and should not skip ahead.
 */
export function visibleStops(a: Atlas, gate: Gate, thread: Thread): Stop[] {
  const out: Stop[] = [];
  const sorted = thread.stops.map((s) => ({ ...s, t: a.t(s.at) })).sort((x, y) => x.t - y.t);
  for (const s of sorted) {
    if (!s.revealedBy.some(gate)) break;
    out.push(s);
  }
  return out;
}

/** Threads with at least two stops the reader may see. */
export function availableThreads(a: Atlas, gate: Gate): Thread[] {
  return a.threads.filter((th) => visibleStops(a, gate, th).length >= 2);
}
