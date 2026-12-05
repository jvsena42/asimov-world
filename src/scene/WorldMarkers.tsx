import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard, Text } from '@react-three/drei';
import type { Group } from 'three';
import crtFont from '@fontsource/vt323/files/vt323-latin-400-normal.woff?url';
import { palette } from '../theme/tokens';
import { useAtlas } from '../state/store';
import { landmarks, type Landmark } from './landmarks';

/**
 * Markers are drawn inside the 3D scene (not as DOM overlays) so they also work in VR.
 * Each marker is rescaled every frame to keep a constant size on screen.
 */
const SCREEN_SCALE = 0.015;
const MIN_SCALE = 0.35;

function Marker({ landmark, animate }: { landmark: Landmark; animate: boolean }) {
  const selected = useAtlas((s) => s.selectedId === landmark.id);
  const hovered = useAtlas((s) => s.hoveredId === landmark.id);
  const select = useAtlas((s) => s.select);
  const hover = useAtlas((s) => s.hover);
  const ring = useRef<Group>(null);
  const root = useRef<Group>(null);

  useFrame(({ camera }, delta) => {
    if (animate && ring.current) ring.current.rotation.z += delta * 0.6;
    if (root.current) {
      const d = camera.position.distanceTo(root.current.position);
      root.current.scale.setScalar(Math.max(d * SCREEN_SCALE, MIN_SCALE));
    }
  });

  const active = selected || hovered;
  const color = landmark.positionConfidence === 'speculative' ? palette.teal : palette.amber;

  return (
    <group ref={root} position={landmark.position}>
      <Billboard>
        {/* Hit area, larger than the visible dot. */}
        <mesh
          onClick={(e) => {
            e.stopPropagation();
            select(landmark.id);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            hover(landmark.id);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            hover(null);
            document.body.style.cursor = '';
          }}
        >
          <circleGeometry args={[2.2, 24]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        <mesh>
          <circleGeometry args={[0.45, 24]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
        <group ref={ring}>
          <mesh>
            <ringGeometry args={[active ? 1.3 : 1.0, active ? 1.45 : 1.1, 40, 1, 0, Math.PI * 1.6]} />
            <meshBasicMaterial color={color} transparent opacity={active ? 0.95 : 0.6} toneMapped={false} />
          </mesh>
        </group>
        <Text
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
          {landmark.name}
        </Text>
      </Billboard>
    </group>
  );
}

export function LandmarkMarkers({ animate }: { animate: boolean }) {
  return (
    <>
      {landmarks.map((l) => (
        <Marker key={l.id} landmark={l} animate={animate} />
      ))}
    </>
  );
}
