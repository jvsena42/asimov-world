import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { ShaderMaterial } from 'three';
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color } from 'three';
import { palette } from '../theme/tokens';
import { createRandom } from './random';

/**
 * Distant stars far beyond the Galaxy's disc, on a shell around the whole scene, so the
 * space around the Milky Way is not an empty black. They keep the same pixel size at
 * any zoom, twinkle softly, and a few blink with a short flare and four thin rays.
 */
const COUNT = 2600;
const RADIUS = 1800;

const vertexShader = /* glsl */ `
  attribute float size;
  attribute float seed;
  attribute vec3 color;
  uniform float uPixelRatio;
  uniform float uTime;
  uniform float uMotion;
  varying vec3 vColor;
  varying float vBlink;
  varying float vCore;
  varying float vLight;

  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    float phase = seed * 6.2831;
    vLight = 0.75 + uMotion * 0.25 * sin(uTime * (0.8 + seed * 1.7) + phase);
    float blink = 0.0;
    if (fract(seed * 13.7) > 0.95) {
      blink = uMotion * pow(max(sin(uTime * (0.25 + seed * 0.5) + phase * 3.0), 0.0), 50.0);
    }
    vBlink = blink;
    // The sprite grows while a star flares, to make room for its rays; the dot stays put.
    float sprite = size + 14.0 * blink;
    vCore = size / sprite;
    gl_PointSize = sprite * uPixelRatio;
    vColor = color;
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vBlink;
  varying float vCore;
  varying float vLight;

  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float d = length(p);
    if (d > 0.5) discard;
    float glow = smoothstep(0.5 * vCore, 0.0, d) * vLight;
    float rays = (smoothstep(0.04, 0.0, abs(p.x)) + smoothstep(0.04, 0.0, abs(p.y))) * smoothstep(0.5, 0.0, d);
    float a = min(glow * (1.0 + 1.5 * vBlink) + rays * vBlink, 1.0);
    gl_FragColor = vec4(vColor * a, a);
  }
`;

export function Starfield({ animate }: { animate: boolean }) {
  const dpr = useThree((s) => s.viewport.dpr);
  const material = useRef<ShaderMaterial>(null);

  const geometry = useMemo(() => {
    const rnd = createRandom(7331);
    const positions = new Float32Array(COUNT * 3);
    const colors = new Float32Array(COUNT * 3);
    const sizes = new Float32Array(COUNT);
    const seeds = new Float32Array(COUNT);
    const tints = [
      palette.starWhite,
      palette.starBlue,
      palette.starYellow,
      palette.starOrange,
      palette.starRed,
    ].map((c) => new Color(c));
    for (let i = 0; i < COUNT; i++) {
      // Uniform on a sphere.
      const z = rnd.range(-1, 1);
      const t = rnd.range(0, Math.PI * 2);
      const r = Math.sqrt(1 - z * z);
      positions.set([RADIUS * r * Math.cos(t), RADIUS * z, RADIUS * r * Math.sin(t)], i * 3);
      // Mostly white and blue-white, a few warm ones.
      const roll = rnd.next();
      const tint = tints[roll < 0.45 ? 0 : roll < 0.7 ? 1 : roll < 0.85 ? 2 : roll < 0.95 ? 3 : 4];
      const dim = rnd.range(0.35, 0.8);
      colors.set([tint.r * dim, tint.g * dim, tint.b * dim], i * 3);
      // Most are faint pinpricks; one in twenty is a brighter star.
      sizes[i] = rnd.next() < 0.05 ? rnd.range(2.6, 3.6) : rnd.range(1.2, 2.2);
      seeds[i] = rnd.next();
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(positions, 3));
    g.setAttribute('color', new BufferAttribute(colors, 3));
    g.setAttribute('size', new BufferAttribute(sizes, 1));
    g.setAttribute('seed', new BufferAttribute(seeds, 1));
    return g;
  }, []);

  const uniforms = useMemo(
    () => ({ uPixelRatio: { value: dpr }, uTime: { value: 0 }, uMotion: { value: animate ? 1 : 0 } }),
    // Uniform objects are created once; values are updated below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useFrame((_, delta) => {
    if (!material.current) return;
    const u = material.current.uniforms;
    u.uPixelRatio.value = dpr;
    u.uMotion.value = animate ? 1 : 0;
    if (animate) u.uTime.value += delta;
  });

  return (
    <points geometry={geometry} frustumCulled={false} renderOrder={-4}>
      <shaderMaterial
        ref={material}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
}
