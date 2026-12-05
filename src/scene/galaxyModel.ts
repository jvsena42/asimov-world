import { Color } from 'three';
import { palette } from '../theme/tokens';
import { createRandom, type Random } from './random';

/**
 * Scale: 1 scene unit = 100 parsecs. The disc radius is about 150 units (15 kpc)
 * and Sol sits about 82 units (8.2 kpc) from the core.
 */
export const GALAXY_RADIUS = 150;

export const UNITS_PER_KPC = 10;

export interface GalaxyOptions {
  seed: number;
  /** Multiplies every population count. Lower it on weak devices. */
  density: number;
  arms: number;
  /** Pitch angle of the logarithmic spiral, in degrees. */
  pitchDeg: number;
}

export const defaultGalaxyOptions: GalaxyOptions = {
  seed: 1951, // the year Foundation first appeared as a book
  density: 1,
  arms: 4,
  // Wider than the real Milky Way (~12°) so the arms read clearly at a glance.
  pitchDeg: 19,
};

/** Sol's distance from the core, in units. */
const SOL_R = 82;

/**
 * The Orion Spur (the Local Arm): a short arm segment between two major arms that the Sun
 * lies in. `offset` puts its spine through Sol, at angle 0.
 */
export const SPUR = {
  offset: -Math.log(SOL_R / 12) / Math.tan((defaultGalaxyOptions.pitchDeg * Math.PI) / 180),
  rMin: 62,
  rMax: 104,
};

export interface GalaxyPoints {
  count: number;
  positions: Float32Array; // xyz
  colors: Float32Array; // rgb
  sizes: Float32Array;
}

interface Writer {
  push(x: number, y: number, z: number, c: Color, size: number): void;
  finish(): GalaxyPoints;
}

function createWriter(capacity: number): Writer {
  const positions = new Float32Array(capacity * 3);
  const colors = new Float32Array(capacity * 3);
  const sizes = new Float32Array(capacity);
  let n = 0;
  return {
    push(x, y, z, c, size) {
      positions.set([x, y, z], n * 3);
      colors.set([c.r, c.g, c.b], n * 3);
      sizes[n] = size;
      n++;
    },
    finish() {
      return {
        count: n,
        positions: positions.subarray(0, n * 3),
        colors: colors.subarray(0, n * 3),
        sizes: sizes.subarray(0, n),
      };
    },
  };
}

/** Angle on a logarithmic spiral arm at radius r. */
export function spiralAngle(r: number, armOffset: number, pitchDeg: number): number {
  const k = 1 / Math.tan((pitchDeg * Math.PI) / 180);
  return armOffset + k * Math.log(Math.max(r, 1) / 12);
}

function jitterColor(base: Color, rand: Random, amount: number): Color {
  const c = base.clone();
  c.offsetHSL(rand.range(-amount, amount) * 0.05, 0, rand.range(-amount, amount) * 0.1);
  return c;
}

/**
 * Builds the galaxy point cloud: a warm central bulge, four spiral arms (two major,
 * two minor), a faint disc of field stars, a sparse halo, and a few bright
 * "nebula" knots in the arms in pulp-cover teal and red.
 */
export function generateGalaxy(opts: Partial<GalaxyOptions> = {}): GalaxyPoints {
  const o = { ...defaultGalaxyOptions, ...opts };
  const rand = createRandom(o.seed);

  const counts = {
    bulge: Math.round(14000 * o.density),
    arms: Math.round(52000 * o.density),
    disc: Math.round(7000 * o.density),
    halo: Math.round(2500 * o.density),
    nebulae: Math.round(600 * o.density),
    spur: Math.round(4000 * o.density),
  };
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const w = createWriter(total);

  const warm = new Color(palette.coreWarm);
  const cool = new Color(palette.armCool);
  const white = new Color(palette.armWhite);
  const teal = new Color(palette.nebulaTeal);
  const red = new Color(palette.nebulaRed);
  const mix = new Color();

  // Bulge: a flattened, slightly barred ellipsoid.
  for (let i = 0; i < counts.bulge; i++) {
    const r = Math.abs(rand.normal()) * 11;
    const theta = rand.range(0, Math.PI * 2);
    const bar = 1 + 0.6 * Math.cos(2 * theta);
    const x = Math.cos(theta) * r * bar;
    const z = Math.sin(theta) * r * 0.75;
    const y = rand.normal() * (3.2 - Math.min(r, 20) * 0.08);
    // Bulge stars are dimmed: there are so many of them that, added together, they would
    // overflow the color buffer when the camera is close to the core.
    w.push(x, y, z, jitterColor(warm, rand, 1).multiplyScalar(0.45), rand.range(0.6, 1.6));
  }

  // Spiral arms.
  for (let i = 0; i < counts.arms; i++) {
    const arm = i % o.arms;
    const major = arm % 2 === 0;
    if (!major && rand.next() < 0.45) continue; // minor arms are fainter
    const r = 12 + Math.pow(rand.next(), 0.85) * (GALAXY_RADIUS - 12);
    const offset = (arm / o.arms) * Math.PI * 2;
    const theta = spiralAngle(r, offset, o.pitchDeg);
    const spread = 1.5 + r * 0.05;
    const along = rand.normal() * spread * 0.6;
    const across = rand.normal() * spread;
    const x = Math.cos(theta) * (r + across) - Math.sin(theta) * along;
    const z = Math.sin(theta) * (r + across) + Math.cos(theta) * along;
    const y = rand.normal() * (0.8 + r * 0.006);
    const t = Math.min(r / GALAXY_RADIUS, 1);
    mix.copy(warm).lerp(t < 0.5 ? white : cool, t < 0.5 ? t * 2 : (t - 0.5) * 2);
    // Young, hot blue-white stars crowd the spines of the arms.
    const young = Math.abs(across) < spread * 0.6 && rand.next() < 0.3;
    if (young) mix.lerp(cool, 0.7);
    w.push(x, y, z, jitterColor(mix, rand, 1), young ? rand.range(1.4, 2.6) : rand.range(0.8, 2.2));
  }

  // Disc of field stars between the arms.
  for (let i = 0; i < counts.disc; i++) {
    const r = -Math.log(1 - rand.next() * 0.99) * 38;
    if (r > GALAXY_RADIUS * 1.05) continue;
    const theta = rand.range(0, Math.PI * 2);
    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;
    const y = rand.normal() * 1.4;
    mix.copy(warm).lerp(cool, Math.min(r / GALAXY_RADIUS, 1));
    w.push(x, y, z, jitterColor(mix, rand, 1), rand.range(0.4, 1.1));
  }

  // Sparse halo.
  for (let i = 0; i < counts.halo; i++) {
    const r = rand.range(20, GALAXY_RADIUS * 1.3);
    const u = rand.range(-1, 1);
    const phi = rand.range(0, Math.PI * 2);
    const s = Math.sqrt(1 - u * u);
    w.push(r * s * Math.cos(phi), r * u * 0.55, r * s * Math.sin(phi), white, rand.range(0.3, 0.8));
  }

  // The Orion Spur, thinner than an arm and fading at both ends.
  for (let i = 0; i < counts.spur; i++) {
    const r = rand.range(SPUR.rMin, SPUR.rMax);
    const fade = Math.sin(((r - SPUR.rMin) / (SPUR.rMax - SPUR.rMin)) * Math.PI);
    if (rand.next() > fade) continue;
    const theta = spiralAngle(r, SPUR.offset, o.pitchDeg);
    const spread = 1.2 + r * 0.03;
    const across = rand.normal() * spread;
    const along = rand.normal() * spread * 0.6;
    const x = Math.cos(theta) * (r + across) - Math.sin(theta) * along;
    const z = Math.sin(theta) * (r + across) + Math.cos(theta) * along;
    const y = rand.normal() * 0.9;
    mix.copy(white).lerp(cool, rand.range(0.2, 0.8));
    w.push(x, y, z, jitterColor(mix, rand, 1), rand.range(0.7, 2));
  }

  // Nebula knots: small bright clusters along the major arms.
  for (let i = 0; i < counts.nebulae; i++) {
    const arm = (Math.floor(rand.next() * (o.arms / 2)) * 2) % o.arms;
    const r = rand.range(25, GALAXY_RADIUS * 0.95);
    const theta = spiralAngle(r, (arm / o.arms) * Math.PI * 2, o.pitchDeg);
    const x = Math.cos(theta) * r + rand.normal() * 2.5;
    const z = Math.sin(theta) * r + rand.normal() * 2.5;
    const y = rand.normal() * 0.6;
    // Mostly glowing pink-red star-forming clouds; some teal, the pulp-cover accent.
    w.push(x, y, z, rand.next() < 0.35 ? teal : red, rand.range(2, 4.5));
  }

  return w.finish();
}
