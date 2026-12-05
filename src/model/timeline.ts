/**
 * The chronometer's non-linear scale (docs/DESIGN.md §3.2). Books cluster in a few eras
 * with long empty stretches between, so the slider is cut into segments, each linear
 * inside, with more room for busy eras. `u` is the slider position, 0..1.
 */
import type { Atlas, PartInfo } from './atlas';
import type { Book, DateRef, World } from './schemas';

export interface Segment {
  id: string;
  label: string;
  /** Internal time at the segment's start and end. */
  t0: number;
  t1: number;
  /** Share of the slider's width. */
  weight: number;
}

export interface Scale {
  segments: Segment[];
  /** Slider position where each segment starts (one more entry than segments: the last is 1). */
  stops: number[];
  tMin: number;
  tMax: number;
}

/** Segment boundaries, chosen around the clusters of books in the data. */
export function defaultSegments(a: Atlas): Segment[] {
  const t = (d: DateRef) => a.t(d);
  const edges = [
    { id: 'robots', label: 'Robots', from: t({ era: 'AD', year: 1990 }), weight: 0.12 },
    { id: 'spacers', label: 'Spacers', from: t({ era: 'AD', year: 2400 }), weight: 0.17 },
    { id: 'kingdoms', label: 'Kingdoms', from: t({ era: 'AD', year: 3700 }), weight: 0.1 },
    { id: 'empire', label: 'Empire', from: t({ era: 'GE', year: 1 }), weight: 0.11 },
    { id: 'seldon', label: 'Seldon', from: t({ era: 'GE', year: 12000 }), weight: 0.16 },
    { id: 'foundation', label: 'Foundation', from: t({ era: 'FE', year: 1 }), weight: 0.34 },
  ];
  const end = t({ era: 'FE', year: 510 });
  return edges.map((e, i) => ({
    id: e.id,
    label: e.label,
    t0: e.from,
    t1: i + 1 < edges.length ? edges[i + 1].from : end,
    weight: e.weight,
  }));
}

export function makeScale(segments: Segment[]): Scale {
  const total = segments.reduce((s, x) => s + x.weight, 0);
  const stops = [0];
  for (const s of segments) stops.push(stops[stops.length - 1] + s.weight / total);
  stops[stops.length - 1] = 1;
  return { segments, stops, tMin: segments[0].t0, tMax: segments[segments.length - 1].t1 };
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** Slider position of a time. */
export function tToU(scale: Scale, t: number): number {
  if (t <= scale.tMin) return 0;
  if (t >= scale.tMax) return 1;
  const i = scale.segments.findIndex((s) => t < s.t1);
  const s = scale.segments[i];
  const f = (t - s.t0) / (s.t1 - s.t0);
  return scale.stops[i] + f * (scale.stops[i + 1] - scale.stops[i]);
}

/** Time at a slider position. */
export function uToT(scale: Scale, u: number): number {
  const v = clamp01(u);
  let i = scale.segments.length - 1;
  while (i > 0 && v < scale.stops[i]) i--;
  const s = scale.segments[i];
  const f = (v - scale.stops[i]) / (scale.stops[i + 1] - scale.stops[i]);
  return s.t0 + f * (s.t1 - s.t0);
}

export function segmentAt(scale: Scale, t: number): Segment {
  return scale.segments.find((s) => t < s.t1) ?? scale.segments[scale.segments.length - 1];
}

/** Whether a world is settled (or still matters) at time `t`. */
export function worldExistsAt(a: Atlas, w: World, t: number): boolean {
  if (w.from && t < a.t(w.from)) return false;
  if (w.to && t > a.t(w.to)) return false;
  return true;
}

/** Story-time span of a book: from its first part's start to its last part's end. */
export function bookSpan(a: Atlas, b: Book): { t0: number; t1: number } {
  const parts = a.parts.filter((p) => p.book.id === b.id);
  return { t0: Math.min(...parts.map((p) => p.t0)), t1: Math.max(...parts.map((p) => p.t1)) };
}

/**
 * Packs book bands into as few lanes as possible so that bands in one lane never touch
 * on the slider. `gap` is the minimum free space between bands, in slider units.
 */
export function packLanes<T extends { u0: number; u1: number }>(items: T[], gap: number): T[][] {
  const lanes: { end: number; items: T[] }[] = [];
  for (const it of [...items].sort((x, y) => x.u0 - y.u0)) {
    const lane = lanes.find((l) => it.u0 >= l.end + gap);
    if (lane) {
      lane.items.push(it);
      lane.end = it.u1;
    } else lanes.push({ end: it.u1, items: [it] });
  }
  return lanes.map((l) => l.items);
}

/** The parts happening at time `t` (with a tolerance for parts that last a moment). */
export function partsAt(a: Atlas, t: number, tolerance = 0.5): PartInfo[] {
  return a.parts.filter((p) => t >= p.t0 - tolerance && t <= p.t1 + tolerance);
}
