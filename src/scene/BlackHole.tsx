import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';
import type { Group, ShaderMaterial } from 'three';
import { AdditiveBlending, Color, DoubleSide } from 'three';
import { palette } from '../theme/tokens';

/**
 * The black hole at the galactic centre (the "Galactic Core" landmark). Sizes are not to
 * scale, which would make it far too small to see. It stays well inside Trantor's orbit
 * (about 8.6 units out):
 * - a dark shadow that cuts a hole in the glow of the core stars;
 * - a thin photon ring that always faces the camera;
 * - a slowly turning accretion disc, hottest at its inner edge.
 */
const HORIZON = 0.7;
const DISC_INNER = 1.0;
const DISC_OUTER = 2.6;
const SHADOW = HORIZON * 1.9;

const discVertex = /* glsl */ `
  varying vec2 vPos;
  void main() {
    vPos = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const discFragment = /* glsl */ `
  uniform float uTime;
  uniform float uInner;
  uniform float uOuter;
  uniform vec3 uHot;
  uniform vec3 uWarm;
  varying vec2 vPos;

  void main() {
    float r = length(vPos);
    float u = clamp((r - uInner) / (uOuter - uInner), 0.0, 1.0);
    float a = atan(vPos.y, vPos.x);
    // Inner gas orbits faster: twist the streaks by radius.
    float swirl = a * 3.0 + uTime * (1.6 - u) + 9.0 * log(r);
    float streaks = 0.65 + 0.35 * sin(swirl) * sin(swirl * 0.37 + 1.3);
    float glow = 1.6 * pow(1.0 - u, 1.6) * streaks;
    // Soft inner edge so it does not end in a hard line.
    glow *= smoothstep(0.0, 0.08, u);
    vec3 color = mix(uWarm, uHot, pow(1.0 - u, 3.0));
    gl_FragColor = vec4(color * glow, glow);
  }
`;

const shadowFragment = /* glsl */ `
  uniform vec3 uInk;
  uniform float uRadius;
  varying vec2 vPos;
  void main() {
    float r = length(vPos) / uRadius;
    // Fully dark over the horizon, fading out to nothing around it.
    float alpha = 1.0 - smoothstep(0.55, 1.0, r);
    gl_FragColor = vec4(uInk, alpha);
  }
`;

export function BlackHole({ animate, position }: { animate: boolean; position: [number, number, number] }) {
  const disc = useRef<Group>(null);
  const discMat = useRef<ShaderMaterial>(null);

  const discUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uInner: { value: DISC_INNER },
      uOuter: { value: DISC_OUTER },
      uHot: { value: new Color(palette.filament) },
      uWarm: { value: new Color(palette.amberGlow) },
    }),
    [],
  );
  const shadowUniforms = useMemo(
    () => ({ uInk: { value: new Color('#000000') }, uRadius: { value: SHADOW } }),
    [],
  );

  useFrame((_, delta) => {
    if (!animate) return;
    if (discMat.current) discMat.current.uniforms.uTime.value += delta;
    if (disc.current) disc.current.rotation.z += delta * 0.05;
  });

  return (
    <group name="black-hole" position={position}>
      {/* Tilted a little from the galactic plane, as real ones are. */}
      <group rotation={[-Math.PI / 2 + 0.35, 0, 0.2]}>
        <group ref={disc}>
          <mesh renderOrder={2}>
            <ringGeometry args={[DISC_INNER, DISC_OUTER, 96, 4]} />
            <shaderMaterial
              ref={discMat}
              vertexShader={discVertex}
              fragmentShader={discFragment}
              uniforms={discUniforms}
              transparent
              depthWrite={false}
              blending={AdditiveBlending}
              side={DoubleSide}
              toneMapped={false}
            />
          </mesh>
        </group>
      </group>
      <Billboard>
        {/* Drawn after the stars, so it darkens the glow of the core behind it. */}
        <mesh renderOrder={1}>
          <circleGeometry args={[SHADOW, 48]} />
          <shaderMaterial
            vertexShader={discVertex}
            fragmentShader={shadowFragment}
            uniforms={shadowUniforms}
            transparent
            depthWrite={false}
          />
        </mesh>
        <mesh renderOrder={3}>
          <ringGeometry args={[HORIZON * 1.05, HORIZON * 1.2, 64]} />
          <meshBasicMaterial
            color={palette.filament}
            transparent
            opacity={0.9}
            blending={AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </Billboard>
    </group>
  );
}
