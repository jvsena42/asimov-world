import { lazy, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { palette } from '../theme/tokens';
import { useAtlas } from '../state/store';
import { useReducedMotion } from '../state/useReducedMotion';
import { CameraRig } from './CameraRig';
import { DiagramRings } from './DiagramRings';
import { Galaxy } from './Galaxy';
import { GalaxyGlow } from './GalaxyGlow';
import { Starfield } from './Starfield';
import { Landmarks } from './Landmarks';
import { WorldMarkers } from './WorldMarkers';
import { PartRoute } from './PartRoute';
import { ThreadPath } from './ThreadPath';
import { Polities } from './Polities';
import { getPreset, DEFAULT_PRESET } from './cameraPresets';
import { useXR, XR } from '@react-three/xr';
import { xrStore } from '../xr/xrStore';
import { VRButton } from '../xr/VRButton';
import { VRLayer } from '../xr/VRLayer';

const Effects = lazy(() => import('./Effects'));

/** Orbit camera and screen effects only outside a headset: in VR the head is the camera. */
function ScreenOnly({ animate }: { animate: boolean }) {
  const effects = useAtlas((s) => s.effects);
  const inSession = useXR((s) => !!s.session);
  if (inSession) return null;
  return (
    <>
      <CameraRig animate={animate} />
      {effects && (
        <Suspense fallback={null}>
          <Effects />
        </Suspense>
      )}
    </>
  );
}

export default function GalaxyScene() {
  const select = useAtlas((s) => s.select);
  const reduced = useReducedMotion();
  const animate = !reduced;
  const start = getPreset(DEFAULT_PRESET);

  return (
    <>
      <Canvas
        dpr={[1, 2]}
        camera={{ position: start.position, fov: 45, near: 0.1, far: 4000 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onPointerMissed={() => select(null)}
        role="img"
        aria-label="3D map of the galaxy. Use the Worlds menu to reach any world with the keyboard."
      >
        <XR store={xrStore}>
          <color attach="background" args={[palette.ink]} />
          <fog attach="fog" args={[palette.ink, 500, 1400]} />
          <Starfield animate={animate} />
          <GalaxyGlow />
          <Galaxy animate={animate} />
          <Landmarks animate={animate} />
          <Suspense fallback={null}>
            <DiagramRings />
            <WorldMarkers animate={animate} />
            <PartRoute />
            <ThreadPath />
            <Polities />
          </Suspense>
          <ScreenOnly animate={animate} />
          <VRLayer />
        </XR>
      </Canvas>
      <VRButton />
    </>
  );
}
