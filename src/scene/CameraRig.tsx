import { useEffect, useRef } from 'react';
import { CameraControls, type CameraControlsImpl } from '@react-three/drei';
import { useAtlas } from '../state/store';
import { atlas } from '../model/atlas';
import { FOCUS_OFFSET, getPreset } from './cameraPresets';

/** Same breakpoint as the mobile layout in global.css. */
const NARROW = '(max-width: 720px)';
/** How far to lift the view, as a share of the camera's distance (about a quarter screen). */
const LIFT = 0.2;

/** Orbit controls that fly to a preset whenever one is requested. */
export function CameraRig({ animate }: { animate: boolean }) {
  const controls = useRef<CameraControlsImpl>(null);
  const presetId = useAtlas((s) => s.presetId);
  const nonce = useAtlas((s) => s.presetNonce);
  const clearPreset = useAtlas((s) => s.clearPreset);
  const focusWorldId = useAtlas((s) => s.focusWorldId);
  const focusNonce = useAtlas((s) => s.focusNonce);
  const flying = useRef(false);
  const entryOpen = useAtlas((s) => !!s.selectedId && !s.threadId && !s.partId);

  useEffect(() => {
    const c = controls.current;
    const w = focusWorldId ? atlas.worldById.get(focusWorldId) : undefined;
    if (!c || !w) return;
    const [x, y, z] = w.position;
    const [dx, dy, dz] = FOCUS_OFFSET;
    flying.current = true;
    void c.setLookAt(x + dx, y + dy, z + dz, x, y, z, animate).then(() => {
      flying.current = false;
    });
  }, [focusWorldId, focusNonce, animate]);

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

  // On phones the encyclopedia covers the lower half of the screen: lift the view so the
  // world it describes stays visible above it.
  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    const narrow = window.matchMedia(NARROW).matches;
    // Mid-flight to a world, use the distance the flight ends at.
    const distance = flying.current ? Math.hypot(...FOCUS_OFFSET) : c.distance;
    const lift = narrow && entryOpen ? distance * LIFT : 0;
    void c.setFocalOffset(0, lift, 0, animate);
  }, [entryOpen, focusNonce, animate]);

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
