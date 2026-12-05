import { GALAXY_RADIUS } from './galaxyModel';

type Vec3 = readonly [number, number, number];

/**
 * Where a ray from the camera meets the galactic plane (y = 0), for double-click panning.
 * Returns null when the ray runs parallel to the plane or points away from it (a click on the
 * sky above the horizon). Points beyond the Galaxy's edge are pulled back to it, so a click
 * near the horizon cannot send the view out into empty space.
 */
export function panTarget(origin: Vec3, dir: Vec3, maxRadius = GALAXY_RADIUS * 1.1): Vec3 | null {
  if (Math.abs(dir[1]) < 1e-6) return null;
  const t = -origin[1] / dir[1];
  if (t <= 0) return null;
  const x = origin[0] + dir[0] * t;
  const z = origin[2] + dir[2] * t;
  const r = Math.hypot(x, z);
  const k = r > maxRadius ? maxRadius / r : 1;
  return [x * k, 0, z * k];
}
