import { atlas } from '../model/atlas';
import { worldVisible } from '../model/spoilers';
import { useGate } from '../state/useGate';
import { BlackHole } from './BlackHole';
import { Nebula } from './Nebula';

const landmarks = atlas.worlds.filter((w) => w.kind === 'landmark');

/**
 * The galactic core's black hole, the nebulae and any other landmark visuals. A landmark
 * that exists only in the books (Pelot's Nebula) stays hidden behind the spoiler horizon.
 */
export function Landmarks({ animate }: { animate: boolean }) {
  const gate = useGate();
  return (
    <>
      {landmarks
        .filter((w) => worldVisible(atlas, gate, w))
        .map((w) =>
          w.feature === 'black-hole' ? (
            <BlackHole key={w.id} animate={animate} position={w.position} />
          ) : w.feature === 'nebula' || w.feature === 'dark-nebula' ? (
            <Nebula key={w.id} animate={animate} position={w.position} rift={w.feature === 'dark-nebula'} />
          ) : null,
        )}
    </>
  );
}
