import { describe, expect, it } from 'vitest';
import { GALAXY_RADIUS, SPUR, defaultGalaxyOptions, generateGalaxy, spiralAngle } from './galaxyModel';

describe('generateGalaxy', () => {
  it('is deterministic for the same seed', () => {
    const a = generateGalaxy({ density: 0.05 });
    const b = generateGalaxy({ density: 0.05 });
    expect(a.count).toBe(b.count);
    expect(a.positions).toEqual(b.positions);
  });

  it('changes with the seed', () => {
    const a = generateGalaxy({ density: 0.05, seed: 1 });
    const b = generateGalaxy({ density: 0.05, seed: 2 });
    expect(a.positions).not.toEqual(b.positions);
  });

  it('produces consistent buffers with finite values', () => {
    const g = generateGalaxy({ density: 0.05 });
    expect(g.count).toBeGreaterThan(0);
    expect(g.positions.length).toBe(g.count * 3);
    expect(g.colors.length).toBe(g.count * 3);
    expect(g.sizes.length).toBe(g.count);
    expect(g.positions.every(Number.isFinite)).toBe(true);
    expect(g.sizes.every((s) => s > 0)).toBe(true);
  });

  it('keeps the disc thin and within bounds', () => {
    const g = generateGalaxy({ density: 0.05 });
    let inDisc = 0;
    for (let i = 0; i < g.count; i++) {
      const x = g.positions[i * 3];
      const y = g.positions[i * 3 + 1];
      const z = g.positions[i * 3 + 2];
      expect(Math.hypot(x, y, z)).toBeLessThan(GALAXY_RADIUS * 1.6);
      if (Math.abs(y) < 5) inDisc++;
    }
    expect(inDisc / g.count).toBeGreaterThan(0.85);
  });
});

describe('spiralAngle', () => {
  it('winds outward monotonically', () => {
    expect(spiralAngle(100, 0, 13)).toBeGreaterThan(spiralAngle(50, 0, 13));
  });
});

describe('SPUR', () => {
  it('runs through Sol at angle 0', () => {
    expect(spiralAngle(82, SPUR.offset, defaultGalaxyOptions.pitchDeg)).toBeCloseTo(0, 6);
  });
});
