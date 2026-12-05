import { useMemo } from 'react';
import { Line } from '@react-three/drei';
import { palette } from '../theme/tokens';
import { useAtlas } from '../state/store';
import { useThread } from '../state/useThread';
import { atlas } from '../model/atlas';
import type { Vec3 } from './cameraPresets';

/** The toured thread as a path: faint ahead, bright where the tour has been. */
export function ThreadPath() {
  const { stops } = useThread();
  const index = useAtlas((s) => s.stopIndex);
  const points = useMemo(
    () =>
      stops.flatMap((s): Vec3[] => {
        const w = atlas.worldById.get(s.world);
        return w ? [w.position] : [];
      }),
    [stops],
  );
  // Consecutive stops on one world make a zero-length segment; a line needs two distinct points.
  const distinct = new Set(points.map((p) => p.join())).size;
  if (distinct < 2) return null;
  const done = points.slice(0, Math.min(index, points.length - 1) + 1);

  return (
    <group>
      <Line
        points={points}
        color={palette.amber}
        lineWidth={1.2}
        transparent
        opacity={0.35}
        toneMapped={false}
      />
      {new Set(done.map((p) => p.join())).size >= 2 && (
        <Line
          points={done}
          color={palette.filament}
          lineWidth={2.4}
          transparent
          opacity={0.95}
          toneMapped={false}
        />
      )}
    </group>
  );
}
