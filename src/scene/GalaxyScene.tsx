import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import { palette } from '../theme/tokens';
import { useAtlas } from '../state/store';
import { useReducedMotion } from '../state/useReducedMotion';
import { CameraRig } from './CameraRig';
import { DiagramRings } from './DiagramRings';
import { Galaxy } from './Galaxy';
import { WorldMarkers } from './WorldMarkers';
import { PartRoute } from './PartRoute';
import { ThreadPath } from './ThreadPath';
import { getPreset, DEFAULT_PRESET } from './cameraPresets';

export function GalaxyScene() {
  const effects = useAtlas((s) => s.effects);
  const select = useAtlas((s) => s.select);
  const reduced = useReducedMotion();
  const animate = !reduced;
  const start = getPreset(DEFAULT_PRESET);

  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: start.position, fov: 45, near: 0.1, far: 4000 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onPointerMissed={() => select(null)}
      aria-label="3D map of the galaxy"
    >
      <color attach="background" args={[palette.ink]} />
      <fog attach="fog" args={[palette.ink, 500, 1400]} />
      <Galaxy animate={animate} />
      <Suspense fallback={null}>
        <DiagramRings />
        <WorldMarkers animate={animate} />
        <PartRoute />
        <ThreadPath />
      </Suspense>
      <CameraRig animate={animate} />
      {effects && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur intensity={1.1} luminanceThreshold={0.18} luminanceSmoothing={0.3} />
          <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.35} />
          <Vignette offset={0.25} darkness={0.75} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
