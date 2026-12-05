/**
 * Temporary landmarks for M1, used to anchor the camera presets.
 * In M2 these move into validated data under /data/worlds (see docs/DESIGN.md §6).
 *
 * Positions follow docs/DESIGN.md §5: Sol is placed at its real distance from the
 * core; the books put Trantor near the core and Terminus at the galaxy's edge, but
 * give no directions, so those are our placements.
 */
export type PositionConfidence = 'stated' | 'inferred' | 'speculative';

export interface Landmark {
  id: string;
  name: string;
  position: [number, number, number];
  positionConfidence: PositionConfidence;
  /** In-universe encyclopedia text (original, spoiler-free). */
  entry: string;
  /** Out-of-universe note. */
  note?: string;
}

export const landmarks: Landmark[] = [
  {
    id: 'sol',
    name: 'Sol',
    position: [82, 0.4, 0],
    positionConfidence: 'stated',
    entry:
      'An unremarkable yellow star in a minor spiral arm, some eight thousand parsecs from the Core. ' +
      'Several old traditions name a planet of this system as the birthplace of humanity.',
    note: 'Placed at the Sun’s real distance from the galactic center.',
  },
  {
    id: 'trantor',
    name: 'Trantor',
    position: [7, 0.3, -5],
    positionConfidence: 'inferred',
    entry:
      'Capital world of the Galactic Empire. Its entire land surface lies beneath metal domes, ' +
      'and its population is fed by the grain fleets of twenty agricultural worlds.',
    note: 'The books place Trantor near the center of the Galaxy; the exact spot is ours.',
  },
  {
    id: 'terminus',
    name: 'Terminus',
    position: [-128, 0.2, -78],
    positionConfidence: 'speculative',
    entry:
      'A small world at the outermost rim of the Galaxy, poor in metals and alone in an empty sky. ' +
      'Few in the Empire could find it on a map.',
    note: 'The books put Terminus at the Galaxy’s edge but give no direction; this placement is a guess.',
  },
];

export function getLandmark(id: string): Landmark | undefined {
  return landmarks.find((l) => l.id === id);
}
