import { useMemo } from 'react';
import { Line } from '@react-three/drei';
import { palette } from '../theme/tokens';
import { useAtlas } from '../state/store';
import { atlas } from '../model/atlas';
import type { Vec3 } from './cameraPresets';
import { useGate } from '../state/useGate';

/** Path through the worlds of the open part, in travel order. */
export function PartRoute() {
  const gate = useGate();
  const open = useAtlas((s) => s.partId);
  const partId = open && gate(open) ? open : null;
  const points = useMemo(() => {
    const p = partId ? atlas.partById.get(partId) : undefined;
    const ids = p?.route ?? [];
    return ids.flatMap((id): Vec3[] => {
      const w = atlas.worldById.get(id);
      return w ? [w.position] : [];
    });
  }, [partId]);

  if (points.length < 2) return null;
  return (
    <Line
      points={points}
      color={palette.filament}
      lineWidth={1.4}
      transparent
      opacity={0.55}
      toneMapped={false}
    />
  );
}
