import { describe, expect, it } from 'vitest';
import { cameraPresets, DEFAULT_PRESET, getPreset } from './cameraPresets';
import { landmarks } from './landmarks';

describe('camera presets', () => {
  it('have unique ids and include the default', () => {
    const ids = cameraPresets.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain(DEFAULT_PRESET);
  });

  it('never put the camera on its target', () => {
    for (const p of cameraPresets) {
      const d = Math.hypot(...p.position.map((v, i) => v - p.target[i]));
      expect(d, p.id).toBeGreaterThan(3);
    }
  });

  it('falls back to the first preset for unknown ids', () => {
    expect(getPreset('nowhere')).toBe(cameraPresets[0]);
  });
});

describe('landmarks', () => {
  it('have unique ids and non-empty entries', () => {
    const ids = landmarks.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const l of landmarks) expect(l.entry.length, l.id).toBeGreaterThan(20);
  });
});
