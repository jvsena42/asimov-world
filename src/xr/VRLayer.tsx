import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { useXR, useXRInputSourceState, XROrigin } from '@react-three/xr';
import { Vector3, type Group } from 'three';
import crtFont from '@fontsource/vt323/files/vt323-latin-400-normal.woff?url';
import { palette } from '../theme/tokens';
import { useAtlas } from '../state/store';
import { useGate } from '../state/useGate';
import { atlas } from '../model/atlas';
import { formatDate, fromT } from '../model/chronology';
import { facetsAt } from '../model/entries';
import { worldVisible } from '../model/spoilers';
import { scale } from '../model/scale';
import { tToU, uToT } from '../model/timeline';

/** Where the viewer stands: just above the plane, outside the Sol neighbourhood, facing the core. */
const ORIGIN: [number, number, number] = [104, 6, 30];
/** Slider travel per second at full thumbstick deflection. */
const STICK_SPEED = 0.06;
const DEAD_ZONE = 0.15;

const forward = new Vector3();
const target = new Vector3();

/** The right thumbstick scrubs time, like the chronometer's slider. */
function TimeStick() {
  const right = useXRInputSourceState('controller', 'right');
  useFrame((_, delta) => {
    const x = right?.gamepad['xr-standard-thumbstick']?.xAxis ?? 0;
    if (Math.abs(x) < DEAD_ZONE) return;
    const { t, setT } = useAtlas.getState();
    setT(uToT(scale, tToU(scale, t) + x * STICK_SPEED * delta));
  });
  return null;
}

/**
 * A plate that floats in front of the viewer with the date and the selected world's
 * entry: the DOM panels are not visible inside a headset.
 */
function Plate() {
  const group = useRef<Group>(null);
  const t = useAtlas((s) => s.t);
  const selectedId = useAtlas((s) => s.selectedId);
  const gate = useGate();
  const w = selectedId ? atlas.worldById.get(selectedId) : undefined;
  const world = w && worldVisible(atlas, gate, w) ? w : undefined;
  const text = world
    ? facetsAt(atlas, gate, world.facets, t)
        .current.slice(0, 2)
        .map((f) => f.text)
        .join('\n\n')
    : 'Point at a world and pull the trigger.\nRight stick: travel in time.';

  // Follow the head lazily, a little below eye level.
  useFrame(({ camera }) => {
    const g = group.current;
    if (!g) return;
    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    camera.getWorldPosition(target);
    target.addScaledVector(forward, 2.2);
    target.y -= 0.55;
    g.position.lerp(target, 0.05);
    g.lookAt(camera.getWorldPosition(new Vector3()));
  });

  return (
    <group ref={group}>
      <mesh position={[0, 0, -0.01]}>
        <planeGeometry args={[1.3, 0.62]} />
        <meshBasicMaterial color={palette.navy} transparent opacity={0.85} />
      </mesh>
      <Text
        font={crtFont}
        position={[-0.6, 0.27, 0]}
        fontSize={0.07}
        anchorX="left"
        anchorY="top"
        color={palette.amber}
      >
        {formatDate(fromT(t, atlas.epochs))}
        {world ? `  ·  ${world.name}` : ''}
      </Text>
      <Text
        font={crtFont}
        position={[-0.6, 0.17, 0]}
        fontSize={0.045}
        maxWidth={1.2}
        lineHeight={1.25}
        anchorX="left"
        anchorY="top"
        color={palette.paper}
      >
        {text}
      </Text>
    </group>
  );
}

/** Everything that only exists inside a headset session. */
export function VRLayer() {
  const inSession = useXR((s) => !!s.session);
  return (
    <>
      <XROrigin position={ORIGIN} rotation={[0, Math.atan2(ORIGIN[0], ORIGIN[2]), 0]} />
      {inSession && (
        <>
          <TimeStick />
          <Plate />
        </>
      )}
    </>
  );
}
