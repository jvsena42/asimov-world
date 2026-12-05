import { atlas } from '../model/atlas';
import { BlackHole } from './BlackHole';
import { Nebula } from './Nebula';

const landmarks = atlas.worlds.filter((w) => w.kind === 'landmark');

/** The galactic core's black hole, the Horsehead Nebula and any other landmark visuals. */
export function Landmarks({ animate }: { animate: boolean }) {
  return (
    <>
      {landmarks.map((w) =>
        w.feature === 'black-hole' ? (
          <BlackHole key={w.id} animate={animate} position={w.position} />
        ) : w.feature === 'nebula' ? (
          <Nebula key={w.id} animate={animate} position={w.position} />
        ) : null,
      )}
    </>
  );
}
