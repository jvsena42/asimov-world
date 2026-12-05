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

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;

    // Cheap per-star twinkle derived from position.
    float phase = fract(sin(dot(position.xz, vec2(12.9898, 78.233))) * 43758.5453) * 6.2831;
    float tw = 1.0 + uTwinkle * 0.18 * sin(uTime * 1.6 + phase);

    float dist = -mv.z;
    gl_PointSize = clamp(size * tw * uPixelRatio * (220.0 / dist), 1.0, 12.0 * uPixelRatio);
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

  void main() {
    // Soft round dot with a hard-ish core: reads like a printed halftone dot under glow.
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float core = smoothstep(0.22, 0.0, d);
    float halo = smoothstep(0.5, 0.0, d) * 0.35;
    float a = (core + halo) * vFade;
    gl_FragColor = vec4(vColor * a, a);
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
