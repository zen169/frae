import { useMemo, useRef, useEffect } from 'react';
import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Color, type Group } from 'three';
import { BATHROOM_CONFIG } from '../../config/bathroomConfig';
import type { ToiletPhase } from '../../types/game';
import type { FurnitureItemDef, SurfaceItemDef } from '../../utils/catalogLoaders';
import { createGlassSheenTexture, type ManilaSkyState } from '../../utils/manilaSky';
import { ExteriorParallaxSky } from './ExteriorParallaxSky';
import { OptionalGlbSlot } from './OptionalGlbSlot';
import { SmoothHoverGroup } from './SmoothHoverGroup';

interface ToiletBooth3DProps {
  interactive: boolean;
  phase: ToiletPhase;
  decor?: FurnitureItemDef | null;
  wallDef?: SurfaceItemDef | null;
  sky?: ManilaSkyState;
  onClick: () => void;
}

function shadeHex(hex: string | undefined, factor: number): string {
  const c = new Color(hex ?? '#E6F5F8');
  c.multiplyScalar(factor);
  return `#${c.getHexString()}`;
}

const SLAT_COUNT = 5;

/**
 * Deep, wide, tall recessed Bathroom Toilet alcove (`1.88m W × 2.88m H × 2.05m D`
 * behind `1.65m × 2.80m` doorway cutout) with:
 * - Talking-Tom-style half privacy door (`doorBottomY: 0.38`, `doorHeight: 1.22` — clear space
 *   BELOW showing the floor/pedestal AND clear space ABOVE so Freya's ears/crown peek over!)
 * - Outer (`+Z`) hinged cream/aqua planked paw door with chunky right hinges
 * - Small high alcove window synced to real-time `Asia/Manila` sky + wall-mounted TP holder (non-clickable)
 * - ENTIRE toilet set (bowl, seat, tank, lid, button, lever, or custom `.glb`) clickable!
 */
export function ToiletBooth3D({ interactive, phase, decor = null, wallDef = null, sky, onClick }: ToiletBooth3DProps) {
  const doorRef = useRef<Group>(null);
  const handleRef = useRef<Group>(null);
  const dw = BATHROOM_CONFIG.props.toiletDoorway;
  const ts = BATHROOM_CONFIG.toiletSequence;

  const ceramicCol = decor?.color ?? '#FFFFFF';
  const accentCol = decor?.accentColor ?? '#E8F4F8';
  const trimCol = decor?.trimColor ?? '#F5C451';
  const nookWallCol = shadeHex(wallDef?.tint ?? '#D6EFF4', 0.88);
  const nookSideCol = shadeHex(wallDef?.tint ?? '#D6EFF4', 0.82);

  // Talking-Tom-inspired warm cream planked privacy door with cozy aqua/mint border & paw emblem.
  const doorFrameCol = '#FFF8E7';
  const doorPlankA = '#FAF0D4';
  const doorPlankB = '#F1E4C1';
  const doorAccent = decor?.color && decor.color !== '#E6F5F8' ? decor.color : '#6CC2B0';
  const casingCol = '#FFFDF9';

  const doorW = dw.width - 0.04;
  const doorH = ts.doorHeight;
  const doorCenterY = ts.doorBottomY + doorH / 2;
  const innerW = doorW - 0.24;
  const innerH = doorH - 0.22;
  const slatW = innerW / SLAT_COUNT;
  const pocketW = (dw.alcoveWidth - dw.width) / 2;
  const localToiletZ = BATHROOM_CONFIG.props.toiletBooth.position[2] - dw.wallZ;
  const glassTex = useMemo(() => createGlassSheenTexture(), []);
  useEffect(() => () => glassTex.dispose(), [glassTex]);

  // High alcove window cutout dimensions
  const wY = 2.34, wW = 0.66, wH = 0.5;
  const wTop = wY + wH / 2, wBot = wY - wH / 2;
  const halfBackW = dw.alcoveWidth / 2 + 0.02;
  const sideSegW = halfBackW - wW / 2;
  const topSegH = dw.alcoveHeight + 0.02 - wTop;

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const k = 1 - Math.exp(-ts.doorLerpSpeed * dt);
    if (doorRef.current) {
      const targetRotY = phase === 'privacy' ? 0 : ts.doorOpenAngleRad;
      doorRef.current.rotation.y += (targetRotY - doorRef.current.rotation.y) * k;
    }
    if (handleRef.current) {
      const targetRotX = phase === 'privacy' ? 0.58 : 0;
      handleRef.current.rotation.x += (targetRotX - handleRef.current.rotation.x) * (1 - Math.exp(-10 * dt));
    }
  });

  const builtInToilet = (
    <>
      {/* Glossy ceramic back tank, lid & dual-flush button */}
      <RoundedBox args={[0.64, 0.58, 0.3]} radius={0.065} smoothness={4} position={[0, 0.72, -0.34]}><meshStandardMaterial color={ceramicCol} roughness={0.18} metalness={0.04} /></RoundedBox>
      <RoundedBox args={[0.68, 0.075, 0.34]} radius={0.03} smoothness={3} position={[0, 1.03, -0.34]}><meshStandardMaterial color={accentCol} roughness={0.2} metalness={0.04} /></RoundedBox>
      <RoundedBox args={[0.42, 0.28, 0.26]} radius={0.04} smoothness={2} position={[0, 0.38, -0.24]}><meshStandardMaterial color={ceramicCol} roughness={0.2} metalness={0.03} /></RoundedBox>
      <mesh position={[0, 1.075, -0.34]}><cylinderGeometry args={[0.044, 0.044, 0.02, 16]} /><meshStandardMaterial color={trimCol} metalness={0.78} roughness={0.2} /></mesh>
      {/* Raised glossy toilet lid */}
      <group position={[0, 0.54, -0.14]} rotation={[-0.14, 0, 0]}>
        <mesh position={[0, 0.24, 0]} scale={[1.0, 1.12, 0.16]}><sphereGeometry args={[0.25, 22, 16]} /><meshStandardMaterial color={accentCol} roughness={0.2} metalness={0.04} /></mesh>
        {[-0.12, 0.12].map((hx) => (
          <mesh key={hx} position={[hx, -0.02, -0.01]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.018, 0.018, 0.06, 10]} /><meshStandardMaterial color={trimCol} metalness={0.74} roughness={0.22} /></mesh>
        ))}
      </group>
      {/* Flush lever handle on right side of tank */}
      <group ref={handleRef} position={[0.33, 0.88, -0.28]}>
        <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.02, 0.02, 0.06, 10]} /><meshStandardMaterial color={trimCol} metalness={0.78} roughness={0.2} /></mesh>
        <mesh position={[0.03, 0, 0.055]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.015, 0.015, 0.11, 10]} /><meshStandardMaterial color={trimCol} metalness={0.78} roughness={0.2} /></mesh>
        <mesh position={[0.03, 0, 0.115]}><sphereGeometry args={[0.026, 10, 8]} /><meshStandardMaterial color={trimCol} metalness={0.78} roughness={0.2} /></mesh>
      </group>
      {/* Pedestal, bowl, seat & clear blue water */}
      <group position={[0, 0, 0.16]}>
        <mesh position={[0, 0.035, -0.02]}><cylinderGeometry args={[0.24, 0.27, 0.07, 24]} /><meshStandardMaterial color={ceramicCol} roughness={0.18} metalness={0.04} /></mesh>
        <mesh position={[0, 0.23, -0.03]}><cylinderGeometry args={[0.26, 0.19, 0.36, 24]} /><meshStandardMaterial color={ceramicCol} roughness={0.18} metalness={0.04} /></mesh>
        <mesh position={[0, 0.43, 0]} scale={[1.06, 0.56, 1.18]}><sphereGeometry args={[0.285, 22, 14]} /><meshStandardMaterial color={ceramicCol} roughness={0.16} metalness={0.04} /></mesh>
        <mesh position={[0, 0.505, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.02, 1.16, 1]}><torusGeometry args={[0.238, 0.046, 12, 26]} /><meshStandardMaterial color={accentCol} roughness={0.2} metalness={0.03} /></mesh>
        <mesh position={[0, 0.488, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.92, 1.05, 1]}><circleGeometry args={[0.198, 20]} /><meshStandardMaterial color="#8FE0F7" roughness={0.12} metalness={0.08} userData={{ noHoverGlow: true }} /></mesh>
      </group>
    </>
  );

  return (
    <group name="ToiletBooth3D" position={[dw.centerX, 0, dw.wallZ]}>
      {/* Deep, wide, tall recessed alcove behind the main back wall (z = 0 .. -2.05m) with real high window cutout */}
      <mesh position={[-(wW / 2 + sideSegW / 2), dw.alcoveHeight / 2, -dw.recessDepth]}>
        <planeGeometry args={[sideSegW, dw.alcoveHeight + 0.04]} />
        <meshStandardMaterial color={nookWallCol} roughness={wallDef?.roughness ?? 0.44} />
      </mesh>
      <mesh position={[wW / 2 + sideSegW / 2, dw.alcoveHeight / 2, -dw.recessDepth]}>
        <planeGeometry args={[sideSegW, dw.alcoveHeight + 0.04]} />
        <meshStandardMaterial color={nookWallCol} roughness={wallDef?.roughness ?? 0.44} />
      </mesh>
      <mesh position={[0, wBot / 2, -dw.recessDepth]}>
        <planeGeometry args={[wW, wBot]} />
        <meshStandardMaterial color={nookWallCol} roughness={wallDef?.roughness ?? 0.44} />
      </mesh>
      <mesh position={[0, wTop + topSegH / 2, -dw.recessDepth]}>
        <planeGeometry args={[wW, topSegH]} />
        <meshStandardMaterial color={nookWallCol} roughness={wallDef?.roughness ?? 0.44} />
      </mesh>
      {sky && (
        <ExteriorParallaxSky
          sky={sky}
          centerX={0}
          centerY={2.45}
          backdropZ={-dw.recessDepth - 2.4}
          starsZ={-dw.recessDepth - 1.9}
          celestialZ={-dw.recessDepth - 1.4}
          cloudZRange={[-dw.recessDepth - 1.1, -dw.recessDepth - 0.72]}
          backdropWidth={8.4}
          backdropHeight={4.6}
          curveRadius={15}
          celestialBaseY={2.48}
          celestialXOffset={0.24}
          celestialScale={0.48}
          cloudScale={0.56}
          cloudSpanX={3.2}
          cloudBandY={[2.18, 2.7]}
        />
      )}
      <mesh position={[-dw.alcoveWidth / 2, dw.alcoveHeight / 2, -dw.recessDepth / 2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[dw.recessDepth, dw.alcoveHeight + 0.04]} />
        <meshStandardMaterial color={nookSideCol} roughness={0.5} />
      </mesh>
      <mesh position={[dw.alcoveWidth / 2, dw.alcoveHeight / 2, -dw.recessDepth / 2]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[dw.recessDepth, dw.alcoveHeight + 0.04]} />
        <meshStandardMaterial color={nookSideCol} roughness={0.5} />
      </mesh>
      <mesh position={[-dw.width / 2 - pocketW / 2, dw.alcoveHeight / 2, -0.005]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[pocketW + 0.02, dw.alcoveHeight]} />
        <meshStandardMaterial color={nookSideCol} roughness={0.5} />
      </mesh>
      <mesh position={[dw.width / 2 + pocketW / 2, dw.alcoveHeight / 2, -0.005]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[pocketW + 0.02, dw.alcoveHeight]} />
        <meshStandardMaterial color={nookSideCol} roughness={0.5} />
      </mesh>
      <mesh position={[0, dw.alcoveHeight, -dw.recessDepth / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[dw.alcoveWidth + 0.04, dw.recessDepth]} />
        <meshStandardMaterial color="#F6FBFC" roughness={0.62} />
      </mesh>
      <mesh position={[0, dw.alcoveHeight - 0.02, -dw.recessDepth * 0.55]}>
        <cylinderGeometry args={[0.2, 0.23, 0.035, 18]} />
        <meshBasicMaterial color="#FFF9E6" />
      </mesh>
      <mesh position={[0, 0.01, -dw.recessDepth / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[dw.alcoveWidth, dw.recessDepth]} />
        <meshStandardMaterial color="#CDE9F5" roughness={0.26} metalness={0.05} />
      </mesh>

      {/* Clean molded doorway casing frame flush on the main wall face */}
      <mesh position={[-dw.width / 2 - 0.045, dw.height / 2, 0.015]}><boxGeometry args={[0.09, dw.height + 0.08, 0.1]} /><meshStandardMaterial color={casingCol} roughness={0.48} /></mesh>
      <mesh position={[dw.width / 2 + 0.045, dw.height / 2, 0.015]}><boxGeometry args={[0.09, dw.height + 0.08, 0.1]} /><meshStandardMaterial color={casingCol} roughness={0.48} /></mesh>
      <mesh position={[0, dw.height + 0.045, 0.015]}><boxGeometry args={[dw.width + 0.18, 0.09, 0.1]} /><meshStandardMaterial color={casingCol} roughness={0.48} /></mesh>

      {/* Clean high wood-framed bathroom window fitted around the real alcove cutout (zero floating brass ring!) */}
      <group position={[0, wY, -dw.recessDepth]}>
        {/* Recessed window jamb reveals (flush corners) */}
        <mesh position={[-wW / 2 - 0.008, 0, -0.055]}><boxGeometry args={[0.016, wH, 0.11]} /><meshStandardMaterial color="#B57B4C" roughness={0.68} /></mesh>
        <mesh position={[wW / 2 + 0.008, 0, -0.055]}><boxGeometry args={[0.016, wH, 0.11]} /><meshStandardMaterial color="#B57B4C" roughness={0.68} /></mesh>
        <mesh position={[0, wH / 2 + 0.008, -0.055]}><boxGeometry args={[wW + 0.032, 0.016, 0.11]} /><meshStandardMaterial color="#B57B4C" roughness={0.68} /></mesh>
        <mesh position={[0, -wH / 2 - 0.008, -0.055]}><boxGeometry args={[wW + 0.032, 0.016, 0.11]} /><meshStandardMaterial color="#B57B4C" roughness={0.68} /></mesh>
        {/* Outer wood casing (zero corner overlap) */}
        <mesh position={[-wW / 2 - 0.03, 0, 0.018]}><boxGeometry args={[0.06, wH, 0.038]} /><meshStandardMaterial color="#C88A56" roughness={0.62} /></mesh>
        <mesh position={[wW / 2 + 0.03, 0, 0.018]}><boxGeometry args={[0.06, wH, 0.038]} /><meshStandardMaterial color="#C88A56" roughness={0.62} /></mesh>
        <mesh position={[0, wH / 2 + 0.03, 0.018]}><boxGeometry args={[wW + 0.12, 0.06, 0.038]} /><meshStandardMaterial color="#C88A56" roughness={0.62} /></mesh>
        {/* Subtle flush inner `+` mullions & faint glass reflection */}
        <mesh position={[0, 0, -0.035]}><boxGeometry args={[0.022, wH, 0.02]} /><meshStandardMaterial color="#D6A070" roughness={0.6} /></mesh>
        <mesh position={[0, 0, -0.035]}><boxGeometry args={[wW, 0.022, 0.02]} /><meshStandardMaterial color="#D6A070" roughness={0.6} /></mesh>
        <mesh position={[0, 0, -0.048]} renderOrder={0}>
          <planeGeometry args={[wW - 0.02, wH - 0.02]} />
          <meshBasicMaterial map={glassTex} transparent opacity={0.14} depthWrite={false} fog={false} />
        </mesh>
        {/* Sill ledge */}
        <mesh position={[0, -wH / 2 - 0.028, 0.028]}><boxGeometry args={[wW + 0.18, 0.055, 0.15]} /><meshStandardMaterial color="#D6F0D8" roughness={0.55} /></mesh>
      </group>

      {/* Wall-mounted chrome toilet paper holder attached flush to the alcove back wall (NOT clickable with toilet!) */}
      <group position={[-0.56, 0.72, -dw.recessDepth]}>
        <mesh position={[0, 0, 0.012]}><boxGeometry args={[0.11, 0.11, 0.024]} /><meshStandardMaterial color="#DCE6EC" metalness={0.82} roughness={0.2} /></mesh>
        <mesh position={[0, 0, 0.08]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.016, 0.018, 0.14, 10]} /><meshStandardMaterial color="#DCE6EC" metalness={0.82} roughness={0.18} /></mesh>
        <mesh position={[0, 0, 0.145]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.015, 0.015, 0.21, 10]} /><meshStandardMaterial color="#DCE6EC" metalness={0.82} roughness={0.18} /></mesh>
        <group position={[0, 0, 0.145]}>
          <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.088, 0.088, 0.15, 20]} /><meshStandardMaterial color="#FCFDFD" roughness={0.82} /></mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.03, 0.03, 0.155, 12]} /><meshStandardMaterial color="#C89F74" roughness={0.88} /></mesh>
          <mesh position={[0, -0.105, 0.085]} rotation={[0.06, 0, 0]}><boxGeometry args={[0.145, 0.17, 0.01]} /><meshStandardMaterial color="#FCFDFD" roughness={0.84} /></mesh>
        </group>
      </group>

      {/* ENTIRE toilet set wrapped in ONE SmoothHoverGroup (TP holder excluded!) */}
      <SmoothHoverGroup name="ToiletSeatHit" position={[0, 0, localToiletZ]} interactive={interactive} onClick={onClick} scaleLift={1.015} emissiveIntensity={0.12}>
        <OptionalGlbSlot glbPath={decor?.glbPath} label="CustomToilet" scale={decor?.glbScale} offset={decor?.glbOffset} rotationY={decor?.glbRotationY} fallback={builtInToilet} />
        <mesh position={[0, 0.56, -0.02]}>
          <boxGeometry args={[0.78, 1.14, 0.94]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </SmoothHoverGroup>

      {/* Talking-Tom-style privacy door with CLEAR space below (`0.26m`) AND above (`1.34m`), hinged on outer (+Z) right jamb */}
      <group ref={doorRef} position={[dw.width / 2 - 0.01, doorCenterY, 0.05]} rotation={[0, ts.doorOpenAngleRad, 0]}>
        <RoundedBox args={[doorW, doorH, 0.056]} radius={0.024} smoothness={2} position={[-doorW / 2, 0, 0]}>
          <meshStandardMaterial color={doorFrameCol} roughness={0.44} />
        </RoundedBox>
        <mesh position={[-doorW / 2, 0, 0.03]}><boxGeometry args={[innerW + 0.08, innerH + 0.08, 0.012]} /><meshStandardMaterial color={doorAccent} roughness={0.4} /></mesh>
        {Array.from({ length: SLAT_COUNT }, (_, i) => {
          const sx = -doorW / 2 - innerW / 2 + slatW * (i + 0.5);
          return (
            <mesh key={i} position={[sx, 0, 0.037]}>
              <boxGeometry args={[slatW - 0.014, innerH, 0.012]} />
              <meshStandardMaterial color={i % 2 === 0 ? doorPlankA : doorPlankB} roughness={0.5} />
            </mesh>
          );
        })}
        {/* Cute slightly-tilted centered paw emblem matching the reference */}
        <group position={[-doorW / 2, -0.03, 0.048]} rotation={[0, 0, -0.22]} scale={1.95}>
          <mesh position={[0, -0.02, 0]} scale={[1.15, 0.96, 0.2]}><sphereGeometry args={[0.072, 12, 10]} /><meshStandardMaterial color={doorAccent} roughness={0.42} /></mesh>
          {[[-0.078, 0.068], [-0.026, 0.105], [0.034, 0.102], [0.082, 0.06]].map(([tx, ty], i) => (
            <mesh key={i} position={[tx, ty, 0]} scale={[1, 1.05, 0.2]}><sphereGeometry args={[0.029, 10, 8]} /><meshStandardMaterial color={doorAccent} roughness={0.42} /></mesh>
          ))}
        </group>
        {/* Two chunky molded outer hinges matching the reference */}
        {[-doorH * 0.31, doorH * 0.31].map((hy) => (
          <RoundedBox key={hy} args={[0.065, 0.19, 0.08]} radius={0.016} smoothness={2} position={[0.01, hy, 0.02]}>
            <meshStandardMaterial color={doorFrameCol} roughness={0.42} />
          </RoundedBox>
        ))}
      </group>
    </group>
  );
}
