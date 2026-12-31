import { useRef } from 'react';
import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Color, type Group } from 'three';
import { BATHROOM_CONFIG } from '../../config/bathroomConfig';
import type { ToiletPhase } from '../../types/game';
import type { FurnitureItemDef, SurfaceItemDef } from '../../utils/catalogLoaders';
import { OptionalGlbSlot } from './OptionalGlbSlot';
import { SmoothHoverGroup } from './SmoothHoverGroup';

interface ToiletBooth3DProps {
  interactive: boolean;
  phase: ToiletPhase;
  decor?: FurnitureItemDef | null;
  wallDef?: SurfaceItemDef | null;
  onClick: () => void;
}

function shadeHex(hex: string | undefined, factor: number): string {
  const c = new Color(hex ?? '#E6F5F8');
  c.multiplyScalar(factor);
  return `#${c.getHexString()}`;
}

/**
 * Recessed-in-wall Bathroom Toilet alcove housed behind the UV-continuous doorway opening:
 * - Clean recessed inner walls, floor slab & ceiling behind `z = -2.15`
 * - Flush privacy door hinged on the right jamb: swings inward when idle so the toilet seat
 *   is clearly visible & clickable, swings smoothly closed during `privacy` (ZERO shaking!)
 * - ONLY the toilet seat/bowl (or custom `.glb`) is clickable via `SmoothHoverGroup`.
 */
export function ToiletBooth3D({ interactive, phase, decor = null, wallDef = null, onClick }: ToiletBooth3DProps) {
  const doorRef = useRef<Group>(null);
  const handleRef = useRef<Group>(null);
  const dw = BATHROOM_CONFIG.props.toiletDoorway;
  const ts = BATHROOM_CONFIG.toiletSequence;

  const ceramicCol = decor?.color ?? '#FFFFFF';
  const accentCol = decor?.accentColor ?? '#E8F4F8';
  const trimCol = decor?.trimColor ?? '#F5C451';
  const nookWallCol = shadeHex(wallDef?.tint ?? '#DDF2F7', 0.9);
  const nookSideCol = shadeHex(wallDef?.tint ?? '#DDF2F7', 0.84);
  const doorFaceCol = decor?.accentColor ?? '#F2F8FA';
  const doorFrameCol = '#FFFDF9';

  const doorW = dw.width - 0.08;
  const doorH = dw.height - 0.05;
  const localToiletZ = BATHROOM_CONFIG.props.toiletBooth.position[2] - dw.wallZ;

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

  const builtInSeat = (
    <>
      <mesh position={[0, 0.035, -0.02]}>
        <cylinderGeometry args={[0.24, 0.27, 0.07, 24]} />
        <meshStandardMaterial color={ceramicCol} roughness={0.18} metalness={0.04} />
      </mesh>
      <mesh position={[0, 0.23, -0.03]}>
        <cylinderGeometry args={[0.26, 0.19, 0.36, 24]} />
        <meshStandardMaterial color={ceramicCol} roughness={0.18} metalness={0.04} />
      </mesh>
      <mesh position={[0, 0.43, 0]} scale={[1.06, 0.56, 1.18]}>
        <sphereGeometry args={[0.285, 22, 14]} />
        <meshStandardMaterial color={ceramicCol} roughness={0.16} metalness={0.04} />
      </mesh>
      <mesh position={[0, 0.505, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.02, 1.16, 1]}>
        <torusGeometry args={[0.238, 0.046, 12, 26]} />
        <meshStandardMaterial color={accentCol} roughness={0.2} metalness={0.03} />
      </mesh>
      <mesh position={[0, 0.488, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.92, 1.05, 1]}>
        <circleGeometry args={[0.198, 20]} />
        <meshStandardMaterial color="#8FE0F7" roughness={0.12} metalness={0.08} userData={{ noHoverGlow: true }} />
      </mesh>
    </>
  );

  return (
    <group name="ToiletBooth3D" position={[dw.centerX, 0, dw.wallZ]}>
      {/* Recessed inner alcove enclosure behind main back wall (z = 0 .. -recessDepth) */}
      <mesh position={[0, dw.height / 2, -dw.recessDepth]}>
        <planeGeometry args={[dw.width + 0.04, dw.height + 0.04]} />
        <meshStandardMaterial color={nookWallCol} roughness={wallDef?.roughness ?? 0.42} />
      </mesh>
      <mesh position={[-dw.width / 2, dw.height / 2, -dw.recessDepth / 2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[dw.recessDepth, dw.height + 0.04]} />
        <meshStandardMaterial color={nookSideCol} roughness={0.5} />
      </mesh>
      <mesh position={[dw.width / 2, dw.height / 2, -dw.recessDepth / 2]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[dw.recessDepth, dw.height + 0.04]} />
        <meshStandardMaterial color={nookSideCol} roughness={0.5} />
      </mesh>
      <mesh position={[0, dw.height, -dw.recessDepth / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[dw.width + 0.04, dw.recessDepth]} />
        <meshStandardMaterial color="#F6FBFC" roughness={0.62} />
      </mesh>
      {/* Soft glowing ceiling dome inside the recessed nook (no heavy extra pointLight) */}
      <mesh position={[0, dw.height - 0.015, -dw.recessDepth * 0.52]}>
        <cylinderGeometry args={[0.17, 0.19, 0.03, 18]} />
        <meshBasicMaterial color="#FFF9E6" />
      </mesh>
      <mesh position={[0, 0.01, -dw.recessDepth / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[dw.width, dw.recessDepth]} />
        <meshStandardMaterial color="#D9ECEF" roughness={0.28} metalness={0.04} />
      </mesh>

      {/* Clean flush doorway casing trim */}
      <mesh position={[-dw.width / 2 - 0.035, dw.height / 2, 0.015]}>
        <boxGeometry args={[0.07, dw.height + 0.06, 0.09]} />
        <meshStandardMaterial color={doorFrameCol} roughness={0.5} />
      </mesh>
      <mesh position={[dw.width / 2 + 0.035, dw.height / 2, 0.015]}>
        <boxGeometry args={[0.07, dw.height + 0.06, 0.09]} />
        <meshStandardMaterial color={doorFrameCol} roughness={0.5} />
      </mesh>
      <mesh position={[0, dw.height + 0.04, 0.015]}>
        <boxGeometry args={[dw.width + 0.14, 0.08, 0.09]} />
        <meshStandardMaterial color={doorFrameCol} roughness={0.5} />
      </mesh>

      {/* Standalone 3D Toilet housed neatly inside the recessed alcove */}
      <group position={[0, 0, localToiletZ]}>
        {!decor?.glbPath && (
          <>
            <RoundedBox args={[0.62, 0.56, 0.28]} radius={0.065} smoothness={4} position={[0, 0.72, -0.34]}>
              <meshStandardMaterial color={ceramicCol} roughness={0.18} metalness={0.04} />
            </RoundedBox>
            <RoundedBox args={[0.66, 0.075, 0.32]} radius={0.03} smoothness={3} position={[0, 1.02, -0.34]}>
              <meshStandardMaterial color={accentCol} roughness={0.2} metalness={0.04} />
            </RoundedBox>
            <RoundedBox args={[0.42, 0.28, 0.26]} radius={0.04} smoothness={2} position={[0, 0.38, -0.24]}>
              <meshStandardMaterial color={ceramicCol} roughness={0.2} metalness={0.03} />
            </RoundedBox>
            <mesh position={[0, 1.064, -0.34]}>
              <cylinderGeometry args={[0.042, 0.042, 0.018, 16]} />
              <meshStandardMaterial color={trimCol} metalness={0.78} roughness={0.2} />
            </mesh>
            <group position={[0, 0.54, -0.14]} rotation={[-0.14, 0, 0]}>
              <mesh position={[0, 0.24, 0]} scale={[1.0, 1.12, 0.16]}>
                <sphereGeometry args={[0.25, 22, 16]} />
                <meshStandardMaterial color={accentCol} roughness={0.2} metalness={0.04} />
              </mesh>
              {[-0.12, 0.12].map((hx) => (
                <mesh key={hx} position={[hx, -0.02, -0.01]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.018, 0.018, 0.06, 10]} />
                  <meshStandardMaterial color={trimCol} metalness={0.74} roughness={0.22} />
                </mesh>
              ))}
            </group>
            <group ref={handleRef} position={[0.32, 0.88, -0.28]}>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.02, 0.02, 0.06, 10]} />
                <meshStandardMaterial color={trimCol} metalness={0.78} roughness={0.2} />
              </mesh>
              <mesh position={[0.03, 0, 0.055]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.015, 0.015, 0.11, 10]} />
                <meshStandardMaterial color={trimCol} metalness={0.78} roughness={0.2} />
              </mesh>
              <mesh position={[0.03, 0, 0.115]}>
                <sphereGeometry args={[0.026, 10, 8]} />
                <meshStandardMaterial color={trimCol} metalness={0.78} roughness={0.2} />
              </mesh>
            </group>
          </>
        )}

        {/* ONLY the toilet seat/bowl (or custom .glb) is clickable! */}
        <SmoothHoverGroup name="ToiletSeatHit" position={[0, 0, 0.16]} interactive={interactive} onClick={onClick} scaleLift={1.018} emissiveIntensity={0.14}>
          <OptionalGlbSlot
            glbPath={decor?.glbPath}
            label="CustomToilet"
            scale={decor?.glbScale}
            offset={decor?.glbOffset}
            rotationY={decor?.glbRotationY}
            fallback={builtInSeat}
          />
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.35, 0.31, 0.54, 12]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </SmoothHoverGroup>
      </group>

      {/* Flush privacy door hinged on the right jamb — swings cleanly inward when idle */}
      <group ref={doorRef} position={[dw.width / 2 - 0.03, doorH / 2 + 0.02, -0.02]} rotation={[0, ts.doorOpenAngleRad, 0]}>
        <RoundedBox args={[doorW, doorH, 0.05]} radius={0.02} smoothness={2} position={[-doorW / 2, 0, 0]}>
          <meshStandardMaterial color={doorFaceCol} roughness={0.46} />
        </RoundedBox>
        <mesh position={[-doorW / 2, 0.28, 0.028]}>
          <boxGeometry args={[doorW - 0.22, doorH * 0.38, 0.014]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.4} />
        </mesh>
        <mesh position={[-doorW / 2, -0.44, 0.028]}>
          <boxGeometry args={[doorW - 0.22, doorH * 0.3, 0.014]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.4} />
        </mesh>
        {/* Tiny decorative paw badge on upper door panel */}
        <group position={[-doorW / 2, 0.3, 0.042]} scale={0.78}>
          <mesh scale={[1, 0.9, 0.3]}><sphereGeometry args={[0.068, 10, 8]} /><meshStandardMaterial color={decor?.color ?? '#8BD4E0'} roughness={0.45} /></mesh>
          {[[-0.062, 0.05], [-0.022, 0.076], [0.024, 0.076], [0.062, 0.05]].map(([tx, ty], i) => (
            <mesh key={i} position={[tx, ty, 0]} scale={[1, 1, 0.3]}><sphereGeometry args={[0.026, 8, 6]} /><meshStandardMaterial color={decor?.color ?? '#8BD4E0'} roughness={0.45} /></mesh>
          ))}
        </group>
        {/* Round brass doorknob on outer face */}
        <mesh position={[-doorW + 0.13, -0.06, 0.048]}>
          <sphereGeometry args={[0.042, 12, 10]} />
          <meshStandardMaterial color={trimCol} metalness={0.76} roughness={0.22} />
        </mesh>
      </group>
    </group>
  );
}
