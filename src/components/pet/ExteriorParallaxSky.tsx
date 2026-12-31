import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { PlaneGeometry, type Mesh, type MeshBasicMaterial } from 'three';
import {
  createCloudTexture,
  createCrescentMoonTexture,
  createSkyGradientTexture,
  createStarTexture,
  createSunHaloTexture,
  type ManilaSkyState
} from '../../utils/manilaSky';

interface ExteriorParallaxSkyProps {
  sky: ManilaSkyState;
  centerX: number;
  centerY: number;
  backdropZ: number;
  starsZ: number;
  celestialZ: number;
  cloudZRange: readonly [number, number];
  backdropWidth: number;
  backdropHeight: number;
  curveRadius?: number;
  celestialBaseY: number;
  celestialXOffset?: number;
  celestialScale?: number;
  cloudScale?: number;
  cloudSpanX?: number;
  cloudBandY: readonly [number, number];
}

interface CloudSeed {
  x0: number;
  yFrac: number;
  zFrac: number;
  w: number;
  h: number;
  speed: number;
  baseOpacity: number;
  order: number;
}

const CLOUD_SEEDS: readonly CloudSeed[] = [
  { x0: -0.78, yFrac: 0.72, zFrac: 0.0, w: 1.55, h: 0.78, speed: 0.085, baseOpacity: 0.78, order: -5 },
  { x0: 0.34, yFrac: 0.34, zFrac: 0.14, w: 1.35, h: 0.68, speed: 0.068, baseOpacity: 0.72, order: -5 },
  { x0: -0.18, yFrac: 0.56, zFrac: 0.45, w: 1.72, h: 0.86, speed: 0.115, baseOpacity: 0.9, order: -4 },
  { x0: 0.72, yFrac: 0.78, zFrac: 0.55, w: 1.48, h: 0.74, speed: 0.1, baseOpacity: 0.86, order: -4 },
  { x0: -0.52, yFrac: 0.16, zFrac: 0.82, w: 1.3, h: 0.65, speed: 0.145, baseOpacity: 0.84, order: -3 },
  { x0: 0.14, yFrac: 0.08, zFrac: 0.96, w: 1.62, h: 0.81, speed: 0.132, baseOpacity: 0.8, order: -3 }
];

const STAR_SEEDS: readonly { x: number; y: number; s: number; p: number; spd: number }[] = [
  { x: -0.44, y: 0.32, s: 0.14, p: 0.1, spd: 1.9 },
  { x: -0.14, y: 0.44, s: 0.11, p: 1.4, spd: 2.3 },
  { x: 0.12, y: 0.36, s: 0.09, p: 2.5, spd: 1.7 },
  { x: 0.39, y: 0.28, s: 0.13, p: 3.7, spd: 2.1 },
  { x: -0.31, y: 0.14, s: 0.095, p: 4.8, spd: 2.6 },
  { x: -0.02, y: 0.22, s: 0.08, p: 0.7, spd: 2.0 },
  { x: 0.28, y: 0.11, s: 0.1, p: 2.1, spd: 2.4 },
  { x: -0.62, y: 0.25, s: 0.12, p: 3.1, spd: 1.8 },
  { x: 0.62, y: 0.33, s: 0.125, p: 5.2, spd: 2.2 },
  { x: -0.78, y: 0.12, s: 0.1, p: 1.9, spd: 2.5 },
  { x: 0.78, y: 0.18, s: 0.095, p: 4.1, spd: 1.6 },
  { x: -0.22, y: -0.04, s: 0.085, p: 2.9, spd: 2.2 },
  { x: 0.48, y: -0.02, s: 0.085, p: 0.4, spd: 1.9 },
  { x: -0.5, y: 0.0, s: 0.075, p: 5.5, spd: 2.7 }
];

function createCurvedBackdropGeo(width: number, height: number, radius: number): PlaneGeometry {
  const geo = new PlaneGeometry(width, height, 28, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const clamped = Math.min(radius - 0.1, Math.abs(x));
    const dz = radius - Math.sqrt(radius * radius - clamped * clamped);
    pos.setZ(i, dz);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Reusable deep 3D parallax exterior sky placed far outside a real window cutout.
 * Curved multi-stop gradient backdrop + twinkling stars + glowing sun / clean crescent moon
 * + layered gently drifting fluffy clouds (all `fog={false}` so sky stays crisp and luminous!).
 */
export function ExteriorParallaxSky({
  sky, centerX, centerY, backdropZ, starsZ, celestialZ, cloudZRange,
  backdropWidth, backdropHeight, curveRadius = 18, celestialBaseY,
  celestialXOffset = 0, celestialScale = 1, cloudScale = 1, cloudSpanX = 5.4, cloudBandY
}: ExteriorParallaxSkyProps) {
  const cloudRefs = useRef<(Mesh | null)[]>([]);
  const starMatRefs = useRef<(MeshBasicMaterial | null)[]>([]);
  const clockRef = useRef(0);

  const backdropGeo = useMemo(
    () => createCurvedBackdropGeo(backdropWidth, backdropHeight, curveRadius),
    [backdropHeight, backdropWidth, curveRadius]
  );
  useEffect(() => () => backdropGeo.dispose(), [backdropGeo]);

  const skyKey = sky.skyStops.join('|');
  const skyTex = useMemo(() => createSkyGradientTexture(sky.skyStops), [skyKey]);
  useEffect(() => () => skyTex.dispose(), [skyTex]);

  const sunTex = useMemo(() => createSunHaloTexture(sky.sunColor, sky.sunHaloColor), [sky.sunColor, sky.sunHaloColor]);
  useEffect(() => () => sunTex.dispose(), [sunTex]);

  const moonTex = useMemo(() => createCrescentMoonTexture(sky.moonColor, sky.moonHaloColor), [sky.moonColor, sky.moonHaloColor]);
  useEffect(() => () => moonTex.dispose(), [moonTex]);

  const cloudTex = useMemo(() => createCloudTexture(sky.cloudColor, sky.cloudShadowColor), [sky.cloudColor, sky.cloudShadowColor]);
  useEffect(() => () => cloudTex.dispose(), [cloudTex]);

  const starTex = useMemo(() => createStarTexture(), []);
  useEffect(() => () => starTex.dispose(), [starTex]);

  const celestialX = centerX + celestialXOffset + (sky.phase === 'dawn' ? -0.34 * celestialScale : sky.phase === 'sunset' ? 0.34 * celestialScale : 0.34 * celestialScale);
  const celestialY = celestialBaseY + (sky.sunY * 1.32 - 0.14) * celestialScale;
  const moonX = centerX + celestialXOffset + 0.34 * celestialScale;
  const moonY = celestialBaseY + 0.28 * celestialScale;
  const starSpanX = cloudSpanX * 0.92;
  const cloudOpacityScale = sky.phase === 'night' ? 0.34 : 1;

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = (clockRef.current += dt);

    for (let i = 0; i < CLOUD_SEEDS.length; i++) {
      const m = cloudRefs.current[i];
      if (!m) continue;
      const c = CLOUD_SEEDS[i];
      const wrapped = ((((c.x0 * cloudSpanX) + t * c.speed) + cloudSpanX) % (cloudSpanX * 2)) - cloudSpanX;
      m.position.x = centerX + wrapped;
    }

    if (sky.starOpacity > 0.01) {
      for (let i = 0; i < STAR_SEEDS.length; i++) {
        const mat = starMatRefs.current[i];
        if (!mat) continue;
        const st = STAR_SEEDS[i];
        mat.opacity = sky.starOpacity * (0.48 + 0.52 * (0.5 + 0.5 * Math.sin(t * st.spd + st.p)));
      }
    }
  });

  return (
    <group name="ExteriorParallaxSky">
      {/* Curved smooth multi-stop gradient sky backdrop */}
      <mesh geometry={backdropGeo} position={[centerX, centerY, backdropZ]} renderOrder={-10}>
        <meshBasicMaterial map={skyTex} depthWrite={false} fog={false} toneMapped={false} />
      </mesh>

      {/* Twinkling stars (visible at night & soft dawn/dusk transitions) */}
      {sky.starOpacity > 0.01 && STAR_SEEDS.map((st, i) => (
        <mesh
          key={i}
          position={[centerX + st.x * starSpanX, celestialBaseY + st.y * 2.0 * celestialScale, starsZ]}
          renderOrder={-8}
        >
          <planeGeometry args={[st.s * celestialScale, st.s * celestialScale]} />
          <meshBasicMaterial
            ref={(el) => { starMatRefs.current[i] = el; }}
            map={starTex}
            transparent
            opacity={sky.starOpacity}
            depthWrite={false}
            fog={false}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* Glowing Sun with concentric radial glow */}
      {sky.sunOpacity > 0.02 && (
        <mesh position={[celestialX, celestialY, celestialZ]} renderOrder={-6}>
          <planeGeometry args={[1.45 * celestialScale, 1.45 * celestialScale]} />
          <meshBasicMaterial
            map={sunTex}
            transparent
            opacity={sky.sunOpacity}
            depthWrite={false}
            fog={false}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Clean transparent-cutout glowing Crescent Moon (zero grey circle!) */}
      {sky.moonOpacity > 0.02 && (
        <mesh position={[moonX, moonY, celestialZ]} renderOrder={-6}>
          <planeGeometry args={[1.1 * celestialScale, 1.1 * celestialScale]} />
          <meshBasicMaterial
            map={moonTex}
            transparent
            opacity={sky.moonOpacity}
            depthWrite={false}
            fog={false}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Layered softly drifting 3D fluffy clouds at intermediate depths for true parallax */}
      {CLOUD_SEEDS.map((c, i) => {
        const z = cloudZRange[0] + (cloudZRange[1] - cloudZRange[0]) * c.zFrac;
        const y = cloudBandY[0] + (cloudBandY[1] - cloudBandY[0]) * c.yFrac;
        return (
          <mesh
            key={i}
            ref={(el) => { cloudRefs.current[i] = el; }}
            position={[centerX + c.x0 * cloudSpanX, y, z]}
            renderOrder={c.order}
          >
            <planeGeometry args={[c.w * cloudScale, c.h * cloudScale]} />
            <meshBasicMaterial
              map={cloudTex}
              transparent
              opacity={c.baseOpacity * cloudOpacityScale}
              depthWrite={false}
              fog={false}
              toneMapped={false}
            />
          </mesh>
        );
      })}
    </group>
  );
}
