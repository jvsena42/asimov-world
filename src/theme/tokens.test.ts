import { describe, expect, it } from 'vitest';
import { palette, themeVars } from './tokens';

describe('themeVars', () => {
  it('exposes every palette color as a kebab-case CSS variable', () => {
    const vars = themeVars();
    expect(vars['--color-amber-dim']).toBe(palette.amberDim);
    expect(Object.keys(vars).every((k) => /^--[a-z]+(-[a-z0-9]+)*$/.test(k))).toBe(true);
  });
});
