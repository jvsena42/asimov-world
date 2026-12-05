/**
 * Design tokens for the retrofuturistic look (see docs/DESIGN.md §7).
 *
 * This file is the single source of truth: the same values are used by the
 * 3D scene (three.js colors) and exposed to CSS as custom properties by
 * `applyThemeVars()`.
 */

export const palette = {
  /** Space and panels */
  ink: '#07090f',
  navy: '#0d1526',
  navyLight: '#16223a',
  /** Phosphor readouts */
  amber: '#ffb347',
  amberDim: '#a8651c',
  amberGlow: '#ff9a1f',
  /** Hot filament: active labels and lamps */
  filament: '#fff1c9',
  /** Encyclopedia paper */
  paper: '#efe6cf',
  paperShade: '#d9ccab',
  paperInk: '#2a2420',
  /** Pulp-cover accents */
  teal: '#3fb8af',
  pulpRed: '#d6452f',
  /** Brass trim */
  brass: '#c9a45c',
  brassLight: '#f0d590',
  brassDark: '#6e5424',
  /** Galaxy light */
  coreWarm: '#ffcf8a',
  armCool: '#b9d4ff',
  armWhite: '#fff4e0',
  nebulaTeal: '#5fd6c8',
  nebulaRed: '#ff6a55',
  /** Star colours, for a world's sun */
  starRed: '#ff7a5c',
  starOrange: '#ffad66',
  starYellow: '#ffe7a3',
  starWhite: '#f3f5ff',
  starBlue: '#a8c6ff',
  /** Book bands on the chronometer, by series */
  seriesRobots: '#e0a43a',
  seriesEmpire: '#3fb8af',
  seriesFoundation: '#d6452f',
  seriesBridge: '#8f7cc9',
} as const;

export const fonts = {
  /** Geometric sans in the Futura tradition, for titles */
  display: "'Jost', 'Futura', 'Century Gothic', sans-serif",
  /** Typewriter / terminal text */
  mono: "'IBM Plex Mono', 'Courier New', monospace",
  /** Phosphor-screen readouts */
  crt: "'VT323', 'IBM Plex Mono', monospace",
} as const;

export const space = {
  xs: '4px',
  sm: '8px',
  md: '12px',
  lg: '20px',
  xl: '32px',
} as const;

export const radius = {
  panel: '14px',
  viewport: '28px',
  button: '6px',
} as const;

function kebab(name: string): string {
  return name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
}

/** Map of CSS custom property name → value, e.g. `--color-amber-dim`. */
export function themeVars(): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [k, v] of Object.entries(palette)) vars[`--color-${kebab(k)}`] = v;
  for (const [k, v] of Object.entries(fonts)) vars[`--font-${kebab(k)}`] = v;
  for (const [k, v] of Object.entries(space)) vars[`--space-${kebab(k)}`] = v;
  for (const [k, v] of Object.entries(radius)) vars[`--radius-${kebab(k)}`] = v;
  return vars;
}

export function applyThemeVars(root: HTMLElement = document.documentElement): void {
  for (const [k, v] of Object.entries(themeVars())) root.style.setProperty(k, v);
}
