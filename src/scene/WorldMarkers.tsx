import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard, Text } from '@react-three/drei';
import type { Group, Object3D } from 'three';
import crtFont from '@fontsource/vt323/files/vt323-latin-400-normal.woff?url';
import { palette } from '../theme/tokens';
import { useAtlas } from '../state/store';
import { atlas } from '../model/atlas';
import type { World } from '../model/schemas';
import { worldExistsAt } from '../model/timeline';
import { worldVisible } from '../model/spoilers';
import { useGate } from '../state/useGate';
import { useThread } from '../state/useThread';

/**
 * Markers are drawn inside the 3D scene (not as DOM overlays) so they also work in VR.
 * Each marker is rescaled every frame to keep a constant size on screen.
 */
const SCREEN_SCALE = 0.015;
const MIN_SCALE = 0.35;
/** Minor worlds crowd each other at galaxy scale; their labels show only up close. */
const MINOR_LABEL_DISTANCE = 90;

/**
 * Only worlds that exist at the chosen time are drawn (a selected one stays), and only
 * once the reader knows them when the spoiler horizon is on.
 */
function TimedMarker({ world, animate }: { world: World; animate: boolean }) {
  const gate = useGate();
  const known = worldVisible(atlas, gate, world);
  const shown = useAtlas((s) => s.selectedId === world.id || worldExistsAt(atlas, world, s.t));
  const { thread, stops } = useThread();
  const dim = !!thread && !stops.some((s) => s.world === world.id);
  return known && shown ? <Marker world={world} animate={animate} dim={dim} /> : null;
}

/** `dim`: a tour is running and this world is not on it. */
function Marker({ world, animate, dim }: { world: World; animate: boolean; dim: boolean }) {
  const selected = useAtlas((s) => s.selectedId === world.id);
  const inPart = useAtlas((s) => {
    const p = s.partId ? atlas.partById.get(s.partId) : undefined;
    return !!p && (p.worlds.includes(world.id) || !!p.route?.includes(world.id));
  });
  const hovered = useAtlas((s) => s.hoveredId === world.id);
  const select = useAtlas((s) => s.select);
  const hover = useAtlas((s) => s.hover);
  const ring = useRef<Group>(null);
  const root = useRef<Group>(null);
  const label = useRef<Object3D>(null);

  const active = selected || hovered || inPart;
  const major = world.prominence === 'major';
  /** Landmarks have their own visual (the black hole); the marker adds only a label. */
  const landmark = world.kind === 'landmark';

  useFrame(({ camera }, delta) => {
    if (animate && ring.current) ring.current.rotation.z += delta * 0.6;
    if (!root.current) return;
    const d = camera.position.distanceTo(root.current.position);
    root.current.scale.setScalar(Math.max(d * SCREEN_SCALE, MIN_SCALE) * (major ? 1 : 0.75));
    if (label.current) label.current.visible = active || (!dim && (major || d < MINOR_LABEL_DISTANCE));
  });

  const color = world.positionConfidence === 'speculative' ? palette.teal : palette.amber;

  return (
    <group ref={root} position={world.position}>
      <Billboard>
        {/* Hit area, larger than the visible dot. */}
        <mesh
          onClick={(e) => {
            e.stopPropagation();
            select(world.id);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            hover(world.id);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            hover(null);
            document.body.style.cursor = '';
          }}
        >
          <circleGeometry args={[1.8, 24]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        {!landmark && (
          <mesh>
            <circleGeometry args={[0.45, 24]} />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={dim && !active ? 0.3 : 1}
              toneMapped={false}
            />
          </mesh>
        )}
        <group ref={ring} visible={!landmark}>
          <mesh>
            <ringGeometry args={[active ? 1.3 : 1.0, active ? 1.45 : 1.1, 40, 1, 0, Math.PI * 1.6]} />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={active ? 0.95 : dim ? 0.15 : 0.6}
              toneMapped={false}
            />
          </mesh>
        </group>
        <Text
          ref={label}
          font={crtFont}
          position={[0, 2.4, 0]}
          fontSize={1.6}
          letterSpacing={0.08}
          anchorX="center"
          anchorY="bottom"
          color={active ? palette.filament : color}
          fillOpacity={active ? 1 : 0.85}
          outlineWidth={0.08}
          outlineBlur={0.35}
          outlineColor={palette.amberGlow}
          outlineOpacity={active ? 0.45 : 0.2}
        >
          {world.name}
        </Text>
      </Billboard>
    </group>
  );
}

export function WorldMarkers({ animate }: { animate: boolean }) {
  return (
    <>
      {atlas.worlds.map((w) => (
        <TimedMarker key={w.id} world={w} animate={animate} />
      ))}
    </>
  );
}
