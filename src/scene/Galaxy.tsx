import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { ShaderMaterial } from 'three';
import { AdditiveBlending, BufferAttribute, BufferGeometry } from 'three';
import { generateGalaxy } from './galaxyModel';

const vertexShader = /* glsl */ `
  attribute float size;
  attribute vec3 color;
  uniform float uPixelRatio;
  uniform float uTime;
  uniform float uTwinkle;
  varying vec3 vColor;
  varying float vFade;
  varying float vBlink;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;

    // Cheap per-star twinkle derived from position.
    float phase = hash(position.xz) * 6.2831;
    float tw = 1.0 + uTwinkle * 0.18 * sin(uTime * 1.6 + phase);

    // A few stars blink: now and then a short, sharp flare, each on its own slow beat.
    float pick = hash(position.zx + 3.7);
    float blink = 0.0;
    if (pick > 0.985) {
      float rate = 0.35 + 0.6 * fract(pick * 97.3);
      blink = uTwinkle * pow(max(sin(uTime * rate + phase * 5.0), 0.0), 60.0);
    }
    vBlink = blink;

    float dist = -mv.z;
    float maxSize = (12.0 + 16.0 * blink) * uPixelRatio;
    gl_PointSize = clamp(size * tw * (1.0 + 2.2 * blink) * uPixelRatio * (220.0 / dist), 1.0, maxSize);
    // Very distant points fade a little so the disc reads as a disc.
    vFade = clamp(1.25 - dist / 900.0, 0.35, 1.0);
    // Dim points the closer the camera gets: up close each point covers more pixels and
    // the dense core would otherwise overflow the (half-float) color buffer.
    vFade *= clamp(dist / 200.0, 0.6, 1.0);
    vColor = color;
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vFade;
  varying float vBlink;

  void main() {
    // Soft round dot with a hard-ish core: reads like a printed halftone dot under glow.
    vec2 p = gl_PointCoord - 0.5;
    float d = length(p);
    if (d > 0.5) discard;
    float core = smoothstep(0.22, 0.0, d);
    float halo = smoothstep(0.5, 0.0, d) * 0.35;
    // While a star flares it grows four thin rays, like a lens catching it.
    float rays = (smoothstep(0.05, 0.0, abs(p.x)) + smoothstep(0.05, 0.0, abs(p.y))) * smoothstep(0.5, 0.05, d);
    // Capped: past 1 the half-float buffer and the bloom pass turn the centre dark.
    float a = min(((core + halo) * (1.0 + 0.8 * vBlink) + rays * vBlink) * vFade, 1.0);
    vec3 color = mix(vColor, vec3(1.0, 0.96, 0.88), 0.5 * vBlink);
    gl_FragColor = vec4(color * a, a);
  }
`;

interface GalaxyProps {
  /** Turn the twinkle off for reduced motion. */
  animate: boolean;
}

export function Galaxy({ animate }: GalaxyProps) {
  const dpr = useThree((s) => s.viewport.dpr);
  const material = useRef<ShaderMaterial>(null);

  const geometry = useMemo(() => {
    const pts = generateGalaxy();
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pts.positions, 3));
    g.setAttribute('color', new BufferAttribute(pts.colors, 3));
    g.setAttribute('size', new BufferAttribute(pts.sizes, 1));
    return g;
  }, []);

  const uniforms = useMemo(
    () => ({
      uPixelRatio: { value: dpr },
      uTime: { value: 0 },
      uTwinkle: { value: animate ? 1 : 0 },
    }),
    // Uniform objects are created once; values are updated below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useFrame((_, delta) => {
    if (!material.current) return;
    const u = material.current.uniforms;
    u.uPixelRatio.value = dpr;
    u.uTwinkle.value = animate ? 1 : 0;
    if (animate) u.uTime.value += delta;
  });

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={material}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </points>
  );
}
