import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';
import type { ShaderMaterial } from 'three';
import { AdditiveBlending, Color } from 'three';
import { palette } from '../theme/tokens';

/**
 * A dark nebula (the Horsehead): a glowing red cloud of gas with a dark column of dust
 * rising in front of it, its top bent over like a horse's head. Drawn as two camera-facing
 * planes: an additive glow behind and a dark silhouette in front. Larger than scale.
 */
const SIZE = 2.4;

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv * 2.0 - 1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** Value noise and fbm, shared by both layers. */
const noise = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * vnoise(p); p *= 2.03; a *= 0.5; }
    return v;
  }
`;

const glowFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  varying vec2 vUv;
  ${noise}
  void main() {
    float r = length(vUv);
    float n = fbm(vUv * 2.2 + vec2(uTime * 0.02, 0.0));
    float glow = 1.3 * smoothstep(1.0, 0.1, r) * (0.35 + 0.9 * n);
    gl_FragColor = vec4(uColor * glow, glow);
  }
`;

const dustFragment = /* glsl */ `
  uniform vec3 uInk;
  varying vec2 vUv;
  ${noise}
  void main() {
    vec2 p = vUv;
    // The top edge of the dust: a low ridge, a neck rising from it and a head leaning right.
    float ridge = -0.45 + 0.08 * sin(p.x * 3.0);
    float neck = 0.55 * exp(-pow((p.x + 0.05) / 0.17, 2.0));
    float head = 0.22 * exp(-pow((p.x - 0.16) / 0.13, 2.0)) * step(-0.05, p.x);
    float edge = ridge + neck + head + 0.12 * (fbm(p * 5.0) - 0.5);
    float dust = smoothstep(0.04, -0.04, p.y - edge);
    // Fade the cloud out towards the sides and bottom so it has no hard frame.
    dust *= smoothstep(1.0, 0.55, length(p * vec2(1.0, 0.9)));
    gl_FragColor = vec4(uInk, dust * 0.92);
  }
`;

/**
 * Pelot's Nebula: a dark cloud over a faint field of stars, split by a narrow rift (the
 * Mouth) with one bright star, Tazenda, at its far end.
 */
const riftFragment = /* glsl */ `
  uniform vec3 uInk;
  uniform vec3 uStar;
  varying vec2 vUv;
  ${noise}
  void main() {
    vec2 p = vUv;
    // Smaller than the glow behind it, so the cloud shows as a silhouette against starlight.
    float cloud = smoothstep(0.72, 0.5, length(p * vec2(0.9, 1.1)) + 0.25 * (fbm(p * 3.0) - 0.5));
    // The Mouth: a crooked gap that narrows as it runs up from the lower edge.
    float centre = 0.08 * sin(p.y * 4.0) + 0.05 * (fbm(p * vec2(2.0, 6.0)) - 0.5);
    float width = mix(0.08, 0.015, smoothstep(-0.7, 0.45, p.y));
    float gap = smoothstep(width, width * 0.4, abs(p.x - centre)) * step(p.y, 0.45);
    float dust = cloud * (1.0 - gap);
    // Star's End: one bright star where the rift closes.
    vec2 d = p - vec2(centre, 0.47);
    float star = exp(-dot(d, d) / 0.0012);
    vec3 color = mix(uInk, uStar, star);
    gl_FragColor = vec4(color, max(dust * 0.97, star));
  }
`;

export function Nebula({
  animate,
  position,
  rift = false,
}: {
  animate: boolean;
  position: [number, number, number];
  /** Draw Pelot's Nebula, a dark cloud with a rift, instead of the Horsehead. */
  rift?: boolean;
}) {
  const glow = useRef<ShaderMaterial>(null);
  const glowUniforms = useMemo(
    () => ({
      // Behind Pelot's Nebula there is only a faint field of stars, not glowing gas.
      uColor: {
        value: rift ? new Color(palette.coreWarm).multiplyScalar(0.7) : new Color(palette.nebulaRed),
      },
      uTime: { value: 0 },
    }),
    [rift],
  );
  const dustUniforms = useMemo(
    () => ({
      uInk: { value: new Color(palette.ink) },
      uStar: { value: new Color(palette.filament) },
    }),
    [],
  );

  useFrame((_, delta) => {
    if (animate && glow.current) glow.current.uniforms.uTime.value += delta;
  });

  return (
    <Billboard position={position}>
      <mesh renderOrder={1}>
        <planeGeometry args={[SIZE * 2, SIZE * 2]} />
        <shaderMaterial
          ref={glow}
          vertexShader={vertex}
          fragmentShader={glowFragment}
          uniforms={glowUniforms}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <mesh renderOrder={2}>
        <planeGeometry args={[SIZE * 2, SIZE * 2]} />
        <shaderMaterial
          vertexShader={vertex}
          fragmentShader={rift ? riftFragment : dustFragment}
          uniforms={dustUniforms}
          transparent
          depthWrite={false}
        />
      </mesh>
    </Billboard>
  );
}
