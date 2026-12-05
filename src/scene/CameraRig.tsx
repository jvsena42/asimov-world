import { useEffect, useRef } from 'react';
import { CameraControls, type CameraControlsImpl } from '@react-three/drei';
import { useAtlas } from '../state/store';
import { getPreset } from './cameraPresets';

/** Orbit controls that fly to a preset whenever one is requested. */
export function CameraRig({ animate }: { animate: boolean }) {
  const controls = useRef<CameraControlsImpl>(null);
  const presetId = useAtlas((s) => s.presetId);
  const nonce = useAtlas((s) => s.presetNonce);
  const clearPreset = useAtlas((s) => s.clearPreset);
  const flying = useRef(false);

  useEffect(() => {
    const c = controls.current;
    if (!c || presetId === null) return;
    const p = getPreset(presetId);
    flying.current = true;
    void c.setLookAt(...p.position, ...p.target, animate).then(() => {
      flying.current = false;
    });
    // `nonce` re-runs this when the same preset is chosen again.
  }, [presetId, nonce, animate]);

  return (
    <CameraControls
      ref={controls}
      makeDefault
      minDistance={3}
      maxDistance={520}
      smoothTime={0.6}
      dollySpeed={0.6}
      // The galaxy should never be seen from below the plane by accident.
      maxPolarAngle={Math.PI * 0.49}
      onStart={() => {
        // Any manual drag releases the preset indicator.
        if (!flying.current) clearPreset();
      }}
    />
  );
}
