/** Political realms over time (docs/DESIGN.md §3.1). */
import type { Atlas } from './atlas';
import type { Polity } from './schemas';

/** Radius of a realm at time `t`, interpolated between keyframes; 0 outside its span. */
export function radiusAt(track: Track, t: number): number {
  const { ts, rs } = track;
  if (t < ts[0] || t > ts[ts.length - 1]) return 0;
  let i = 0;
  while (ts[i] < t) i++;
  if (i === 0) return rs[0];
  const f = (t - ts[i - 1]) / (ts[i] - ts[i - 1]);
  return rs[i - 1] + f * (rs[i] - rs[i - 1]);
}

/** Keyframes converted to internal time once, for use every frame. */
export interface Track {
  ts: number[];
  rs: number[];
}

export function polityTrack(a: Atlas, p: Polity): Track {
  const frames = p.keyframes.map((k) => ({ t: a.t(k.at), r: k.radius })).sort((x, y) => x.t - y.t);
  return { ts: frames.map((f) => f.t), rs: frames.map((f) => f.r) };
}
