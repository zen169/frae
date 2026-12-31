import { useRef } from 'react';
import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { BATHROOM_CONFIG } from '../../config/bathroomConfig';
import type { ToiletPhase } from '../../types/game';
import type { FurnitureItemDef } from '../../utils/catalogLoaders';
import { OptionalGlbSlot } from './OptionalGlbSlot';
import { SmoothHoverGroup } from './SmoothHoverGroup';

interface ToiletBooth3DProps {
  interactive: boolean;
  phase: ToiletPhase;
  decor?: FurnitureItemDef | null;
  onClick: () => void;
}

/**
 * Clean standalone Talking-Tom-style 3D Toilet placed directly against the bathroom back wall.
 * Zero extra booth cabin walls, roof, swinging door, or wobble/shaking.
 * ONLY the toilet seat/bowl (or custom `.glb`) is clickable via `SmoothHoverGroup`.
 */
export function ToiletBooth3D({ interactive, phase, decor = null, onClick }: ToiletBooth3DProps) {
  const handleRef = useRef<Group>(null);
  const b = BATHROOM_CONFIG.props.toiletBooth;
  const ceramicCol = decor?.color ?? '#FFFFFF';
  const accentCol = decor?.accentColor ?? '#E8F4F8';
  const trimCol = decor?.trimColor ?? '#F5C451';

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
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
    <group name="ToiletBooth3D" position={b.position}>
      {!decor?.glbPath && (
        <>
          {/* Glossy rounded ceramic back cistern / tank against the wallpaper */}
          <RoundedBox args={[0.62, 0.56, 0.28]} radius={0.065} smoothness={4} position={[0, 0.72, -0.34]}>
            <meshStandardMaterial color={ceramicCol} roughness={0.18} metalness={0.04} />
          </RoundedBox>
          <RoundedBox args={[0.66, 0.075, 0.32]} radius={0.03} smoothness={3} position={[0, 1.02, -0.34]}>
            <meshStandardMaterial color={accentCol} roughness={0.2} metalness={0.04} />
          </RoundedBox>
          {/* Ceramic base connector joining tank to bowl pedestal */}
          <RoundedBox args={[0.42, 0.28, 0.26]} radius={0.04} smoothness={2} position={[0, 0.38, -0.24]}>
            <meshStandardMaterial color={ceramicCol} roughness={0.2} metalness={0.03} />
          </RoundedBox>
          {/* Decorative dual-flush button on tank lid */}
          <mesh position={[0, 1.064, -0.34]}>
            <cylinderGeometry args={[0.042, 0.042, 0.018, 16]} />
            <meshStandardMaterial color={trimCol} metalness={0.78} roughness={0.2} />
          </mesh>
          {/* Raised glossy toilet lid resting cleanly against the tank front */}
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
          {/* Flush lever handle on right side of tank */}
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

      {/* ONLY the toilet seat/bowl (or custom .glb) stays clickable inside ToiletSeatHit */}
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
          <cylinderGeometry args={[0.34, 0.3, 0.54, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </SmoothHoverGroup>
    </group>
  );
}
