import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard, Text } from '@react-three/drei';
import { AdditiveBlending, type Group, type MeshBasicMaterial } from 'three';
import displayFont from '@fontsource/jost/files/jost-latin-500-normal.woff?url';
import { palette } from '../theme/tokens';
import { useAtlas } from '../state/store';
import { useGate } from '../state/useGate';
import { atlas } from '../model/atlas';
import { polityTrack, radiusAt } from '../model/polities';
import type { Polity } from '../model/schemas';

const LABEL_SCREEN_SCALE = 0.012;
/** Fill opacity for a small realm; big ones fade so the Empire does not wash out the Galaxy. */
const FILL = 0.08;
/** Same breakpoint as the mobile layout in global.css. */
const NARROW_WIDTH = 720;
const FILL_FALLOFF_RADIUS = 12;

function Realm({ polity }: { polity: Polity }) {
  const track = useMemo(() => polityTrack(atlas, polity), [polity]);
  const center = atlas.worldById.get(polity.center)?.position ?? [0, 0, 0];
  const disc = useRef<Group>(null);
  const fill = useRef<MeshBasicMaterial>(null);
  const label = useRef<Group>(null);
  const color = palette[polity.color];

  useFrame(({ camera, size }) => {
    const r = radiusAt(track, useAtlas.getState().t);
    const on = r > 0.2;
    if (disc.current) {
      disc.current.visible = on;
      if (on) disc.current.scale.set(r, r, 1);
    }
    if (fill.current && on) {
      fill.current.opacity = FILL * Math.min(1, FILL_FALLOFF_RADIUS / r);
    }
    if (label.current) {
      // On a phone the name lands under the panels at the screen's edge: the disc is enough.
      label.current.visible = on && size.width > NARROW_WIDTH;
      if (on) {
        label.current.position.set(center[0], center[1] + 0.5, center[2] - r);
        const d = camera.position.distanceTo(label.current.position);
        label.current.scale.setScalar(d * LABEL_SCREEN_SCALE);
      }
    }
  });

  return (
    <>
      {/* A flat disc in the galactic plane: rotated so its local z is "up". */}
      <group ref={disc} position={center} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <mesh>
          <circleGeometry args={[1, 96]} />
          <meshBasicMaterial
            ref={fill}
            color={color}
            transparent
            opacity={FILL}
            depthWrite={false}
            blending={AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
        <mesh>
          <ringGeometry args={[0.993, 1, 128]} />
          <meshBasicMaterial color={color} transparent opacity={0.4} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
      <group ref={label} visible={false}>
        <Billboard>
          <Text
            font={displayFont}
            fontSize={1}
            letterSpacing={0.15}
            anchorX="center"
            anchorY="bottom"
            color={color}
            fillOpacity={0.8}
          >
            {polity.name.toUpperCase()}
          </Text>
        </Billboard>
      </group>
    </>
  );
}

/** Translucent realms that grow and shrink with the chronometer. */
export function Polities() {
  const on = useAtlas((s) => s.realms);
  const gate = useGate();
  if (!on) return null;
  return (
    <>
      {atlas.polities
        .filter((p) => p.revealedBy.some(gate))
        .map((p) => (
          <Realm key={p.id} polity={p} />
        ))}
    </>
  );
}
