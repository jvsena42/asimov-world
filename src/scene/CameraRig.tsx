import { useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { CameraControls, type CameraControlsImpl } from '@react-three/drei';
import { Raycaster, Vector2 } from 'three';
import { useAtlas } from '../state/store';
import { atlas } from '../model/atlas';
import { FOCUS_OFFSET, getPreset } from './cameraPresets';
import { panTarget } from './panTarget';

/** Same breakpoint as the mobile layout in global.css. */
const NARROW = '(max-width: 720px)';
/** A mouse or trackpad: double-click panning is for desktop browsers (a double tap zooms on phones). */
const FINE_POINTER = '(pointer: fine)';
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

  // Desktop: double-click a spot on the map to glide the view there, keeping zoom and angle.
  const camera = useThree((s) => s.camera);
  const canvas = useThree((s) => s.gl.domElement);
  useEffect(() => {
    if (!window.matchMedia(FINE_POINTER).matches) return;
    const raycaster = new Raycaster();
    const ndc = new Vector2();
    const onDoubleClick = (e: MouseEvent) => {
      const c = controls.current;
      if (!c) return;
      const rect = canvas.getBoundingClientRect();
      ndc.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(ndc, camera);
      const { origin, direction } = raycaster.ray;
      const p = panTarget([origin.x, origin.y, origin.z], [direction.x, direction.y, direction.z]);
      if (!p) return;
      clearPreset();
      void c.moveTo(p[0], p[1], p[2], animate);
    };
    canvas.addEventListener('dblclick', onDoubleClick);
    return () => canvas.removeEventListener('dblclick', onDoubleClick);
  }, [canvas, camera, animate, clearPreset]);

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
