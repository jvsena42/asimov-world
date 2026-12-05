import { atlas } from '../model/atlas';

export type Vec3 = [number, number, number];

export interface CameraPreset {
  id: string;
  label: string;
  /** Short caption shown on the control panel. */
  caption: string;
  position: Vec3;
  target: Vec3;
}

/** Camera placed at `offset` from a world, looking at it. */
function around(worldId: string, offset: Vec3): { position: Vec3; target: Vec3 } {
  const w = atlas.worldById.get(worldId);
  if (!w) throw new Error(`Unknown world: ${worldId}`);
  const [x, y, z] = w.position;
  return {
    target: [x, y, z],
    position: [x + offset[0], y + offset[1], z + offset[2]],
  };
}

export const cameraPresets: CameraPreset[] = [
  {
    id: 'galaxy',
    label: 'Galaxy',
    caption: 'Full disc',
    position: [0, 250, 150],
    target: [0, 0, 0],
  },
  {
    id: 'sol',
    label: 'Sol',
    caption: 'Robot & Spacer worlds',
    ...around('earth', [14, 16, 26]),
  },
  {
    id: 'core',
    label: 'Core',
    caption: 'Trantor',
    ...around('trantor', [-26, 30, 48]),
  },
  {
    id: 'periphery',
    label: 'Periphery',
    caption: 'Terminus',
    // Outside the rim, looking back: the galaxy fills the sky behind Terminus.
    ...around('terminus', [-34, 16, -21]),
  },
];

export const DEFAULT_PRESET = 'galaxy';

/** Where the camera sits relative to a world it flies to. */
export const FOCUS_OFFSET: Vec3 = [10, 12, 20];

export function getPreset(id: string): CameraPreset {
  return cameraPresets.find((p) => p.id === id) ?? cameraPresets[0];
}
