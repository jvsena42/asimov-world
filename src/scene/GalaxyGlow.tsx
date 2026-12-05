import { useMemo } from 'react';
import { Billboard } from '@react-three/drei';
import { AdditiveBlending, Color, DoubleSide } from 'three';
import { palette } from '../theme/tokens';
import { GALAXY_RADIUS, SPUR, defaultGalaxyOptions } from './galaxyModel';

/**
 * The diffuse light of the Milky Way, under the star points:
 * - a glow of unresolved stars and gas that follows the same spiral arms as the points,
 *   with a central bar the major arms start from;
 * - dark dust lanes along the inner edge of the major arms;
 * - a soft bulge that looks round from any angle.
 * The arms are computed in the shader from the same formula as `spiralAngle`.
 */
const EXTENT = GALAXY_RADIUS * 1.15;

const vertex = /* glsl */ `
  varying vec2 vP;
  void main() {
    // The plane is laid flat, so its local xy is the galaxy's xz.
    vP = vec2(position.x, -position.y);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const common = /* glsl */ `
  #define PI 3.14159265
  uniform float uArms;
  uniform float uK;
  uniform float uRadius;
  uniform float uSpurOffset;
  varying vec2 vP;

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
    for (int i = 0; i < 5; i++) { v += a * vnoise(p); p *= 2.07; a *= 0.5; }
    return v;
  }

  /**
   * How close (r, phi) is to the arm with this offset, 1 on its spine. \`shift\` moves the
   * spine across the arm, in arm widths.
   */
  float arm(float r, float phi, float offset, float shift) {
    float spine = offset + uK * log(max(r, 1.0) / 12.0);
    // Angular width that matches the radial spread of the star points.
    float width = uK * (1.5 + r * 0.05) / max(r, 1.0);
    float d = mod(phi - spine - shift * width + PI, 2.0 * PI) - PI;
    return exp(-d * d / (width * width));
  }
`;

const glowFragment = /* glsl */ `
  uniform vec3 uWarm;
  uniform vec3 uWhite;
  uniform vec3 uCool;
  ${common}
  void main() {
    float r = length(vP);
    float phi = atan(vP.y, vP.x);
    float edge = smoothstep(uRadius * 1.1, uRadius * 0.75, r);
    float arms = 0.0;
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      float strength = mod(fi, 2.0) < 0.5 ? 1.0 : 0.5;
      arms += strength * arm(r, phi, fi / uArms * 2.0 * PI, 0.0);
    }
    // Arms start at the ends of the bar.
    arms *= smoothstep(8.0, 16.0, r);
    // The Orion Spur: a short, faint arm segment that the Sun lies in.
    arms += 0.55 * arm(r, phi, uSpurOffset, 0.0) * smoothstep(58.0, 70.0, r) * smoothstep(108.0, 94.0, r);
    float clumps = 0.45 + 0.9 * fbm(vP * 0.06);
    float disc = exp(-r / 70.0);
    // The bar lies along x, as in the bulge of the point cloud.
    vec2 b = vP / vec2(15.0, 6.0);
    float bar = exp(-dot(b, b));
    float core = exp(-r * r / 60.0);

    float light = (0.34 * arms * clumps + 0.06) * disc * edge + 0.22 * bar + 0.25 * core;
    vec3 armColor = mix(uWhite, uCool, smoothstep(30.0, 110.0, r));
    vec3 color = mix(armColor, uWarm, clamp(bar + core + exp(-r / 18.0), 0.0, 1.0));
    gl_FragColor = vec4(color * light, light);
  }
`;

const dustFragment = /* glsl */ `
  uniform vec3 uInk;
  ${common}
  void main() {
    float r = length(vP);
    float phi = atan(vP.y, vP.x);
    float lanes = 0.0;
    // Dust lies along the inner edge of the two major arms, where gas piles up.
    for (int i = 0; i < 4; i += 2) {
      float lane = arm(r, phi, float(i) / uArms * 2.0 * PI, -0.4);
      lanes += lane * lane;
    }
    float patchy = smoothstep(0.3, 0.62, fbm(vP * 0.09 + 7.0));
    float window = smoothstep(10.0, 20.0, r) * smoothstep(uRadius * 0.85, uRadius * 0.4, r);
    float alpha = 0.85 * clamp(lanes, 0.0, 1.0) * patchy * window;
    gl_FragColor = vec4(uInk, alpha);
  }
`;

const bulgeFragment = /* glsl */ `
  uniform vec3 uWarm;
  varying vec2 vP;
  void main() {
    float r = length(vP);
    float light = 0.28 * exp(-r * r / 70.0) + 0.08 * exp(-r / 9.0);
    gl_FragColor = vec4(uWarm * light, light);
  }
`;

export function GalaxyGlow() {
  const shared = useMemo(
    () => ({
      uArms: { value: defaultGalaxyOptions.arms },
      uK: { value: 1 / Math.tan((defaultGalaxyOptions.pitchDeg * Math.PI) / 180) },
      uRadius: { value: GALAXY_RADIUS },
      uSpurOffset: { value: SPUR.offset },
    }),
    [],
  );
  const glowUniforms = useMemo(
    () => ({
      ...shared,
      uWarm: { value: new Color(palette.coreWarm) },
      uWhite: { value: new Color(palette.armWhite) },
      uCool: { value: new Color(palette.armCool) },
    }),
    [shared],
  );
  const dustUniforms = useMemo(() => ({ ...shared, uInk: { value: new Color(palette.ink) } }), [shared]);
  const bulgeUniforms = useMemo(() => ({ uWarm: { value: new Color(palette.coreWarm) } }), []);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={-3}>
        <planeGeometry args={[EXTENT * 2, EXTENT * 2]} />
        <shaderMaterial
          vertexShader={vertex}
          fragmentShader={glowFragment}
          uniforms={glowUniforms}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          side={DoubleSide}
          toneMapped={false}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={-2}>
        <planeGeometry args={[EXTENT * 2, EXTENT * 2]} />
        <shaderMaterial
          vertexShader={vertex}
          fragmentShader={dustFragment}
          uniforms={dustUniforms}
          transparent
          depthWrite={false}
          side={DoubleSide}
        />
      </mesh>
      {/* Seen at a slant, the flat glow alone would make the bulge look like a sticker. */}
      <Billboard renderOrder={-1}>
        <mesh renderOrder={-1}>
          <planeGeometry args={[60, 60]} />
          <shaderMaterial
            vertexShader={
              /* glsl */ `
              varying vec2 vP;
              void main() {
                vP = position.xy;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
              }
            `
            }
            fragmentShader={bulgeFragment}
            uniforms={bulgeUniforms}
            transparent
            depthWrite={false}
            blending={AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
      </Billboard>
    </group>
  );
}
