import { useMemo } from 'react';
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { Text } from '@react-three/drei';
import { palette } from '../theme/tokens';
import { GALAXY_RADIUS, UNITS_PER_KPC } from './galaxyModel';
import jostFont from '@fontsource/jost/files/jost-latin-500-normal.woff?url';

/** Angle (radians) of the line the distance labels sit on, chosen to avoid landmarks. */
const LABEL_ANGLE = Math.PI * 0.32;

/**
 * Faint concentric range rings and radial spokes in the galactic plane, like the
 * diagrams in 1950s popular-science magazines. One ring every 2.5 kpc.
 */

function circle(radius: number, segments = 160): BufferGeometry {
  const pts: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push(Math.cos(a) * radius, 0, Math.sin(a) * radius);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pts, 3));
  return g;
}

function spokes(count: number, inner: number, outer: number): BufferGeometry {
  const pts: number[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    pts.push(Math.cos(a) * inner, 0, Math.sin(a) * inner, Math.cos(a) * outer, 0, Math.sin(a) * outer);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pts, 3));
  return g;
}

export function DiagramRings() {
  const ringRadii = useMemo(() => {
    const step = 2.5 * UNITS_PER_KPC;
    const out: number[] = [];
    for (let r = step; r <= GALAXY_RADIUS + 1; r += step) out.push(r);
    return out;
  }, []);
  const rings = useMemo(() => ringRadii.map((r) => circle(r)), [ringRadii]);
  const spokeGeo = useMemo(() => spokes(12, 2.5 * UNITS_PER_KPC, GALAXY_RADIUS), []);

  return (
    <group position={[0, -0.5, 0]}>
      {rings.map((g, i) => (
        <lineLoop key={i} geometry={g}>
          <lineBasicMaterial
            color={palette.brass}
            transparent
            opacity={i === rings.length - 1 ? 0.28 : 0.12}
            depthWrite={false}
          />
        </lineLoop>
      ))}
      <lineSegments geometry={spokeGeo}>
        <lineBasicMaterial color={palette.brass} transparent opacity={0.07} depthWrite={false} />
      </lineSegments>
      {ringRadii.map((r) => (
        <Text
          key={r}
          font={jostFont}
          position={[Math.cos(LABEL_ANGLE) * r, 0, Math.sin(LABEL_ANGLE) * r]}
          rotation={[-Math.PI / 2, 0, -LABEL_ANGLE]}
          fontSize={2}
          color={palette.brassLight}
          fillOpacity={0.45}
          anchorX="left"
          anchorY="middle"
        >
          {`${(r / UNITS_PER_KPC).toFixed(1)} KPC`}
        </Text>
      ))}
    </group>
  );
}
