import { useEffect, useMemo, useRef } from 'react';
import { RoundedBox } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import type { Group } from 'three';
import { BATHROOM_CONFIG } from '../../config/bathroomConfig';
import type { ToiletPhase } from '../../types/game';
import { createPlumStallTexture } from '../../utils/roomTextures';

interface ToiletBooth3DProps {
  hovered: boolean;
  phase: ToiletPhase;
  bind: (onClick: () => void) => {
    onPointerOver: (e: ThreeEvent<PointerEvent>) => void;
    onPointerOut: () => void;
    onPointerDown: (e: ThreeEvent<PointerEvent>) => void;
    onClick: (e: ThreeEvent<MouseEvent>) => void;
  };
  onClick: () => void;
}

function SeashellToilet3D({ hovered, bind, onClick }: Pick<ToiletBooth3DProps, 'hovered' | 'bind' | 'onClick'>) {
  const lobes = [-0.54, -0.36, -0.18, 0, 0.18, 0.36, 0.54];
  const em = hovered ? '#FFE3A3' : '#000000';
  const ei = hovered ? 0.3 : 0;

  return (
    <group position={[0, 0.04, -0.2]}>
      {/* Sculpted scalloped seashell backrest (decorative, non-clickable) */}
      <group position={[0, 0.54, -0.18]}>
        {lobes.map((ang, i) => {
          const h = 0.88 - Math.abs(i - 3) * 0.09;
          return (
            <mesh key={i} position={[Math.sin(ang) * 0.3, Math.cos(ang) * (h * 0.48), -0.02 + (3 - Math.abs(i - 3)) * 0.008]} rotation={[0, 0, -ang * 0.72]} scale={[0.135, h * 0.56, 0.07]}>
              <sphereGeometry args={[1, 14, 12]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#FFFFFF' : '#EEF6F8'} roughness={0.2} metalness={0.04} />
            </mesh>
          );
        })}
        <mesh position={[0, 0.04, 0.03]} scale={[0.24, 0.12, 0.09]}><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color="#F2FAFC" roughness={0.22} /></mesh>
      </group>
      <mesh position={[0.28, 0.62, -0.08]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.022, 0.022, 0.1, 8]} /><meshStandardMaterial color="#F5C451" metalness={0.74} roughness={0.22} /></mesh>

      {/* ONLY the toilet seat/bowl mesh group is clickable w/ warm hover highlight */}
      <group name="ToiletSeatHit" position={[0, 0, 0.16]} scale={hovered ? 1.045 : 1} {...bind(onClick)}>
        <mesh position={[0, 0.24, -0.02]}><cylinderGeometry args={[0.28, 0.2, 0.46, 22]} /><meshStandardMaterial color="#FFFFFF" roughness={0.18} emissive={em} emissiveIntensity={ei * 0.6} /></mesh>
        <mesh position={[0, 0.46, 0]} scale={[1.06, 0.55, 1.15]}><sphereGeometry args={[0.29, 20, 14]} /><meshStandardMaterial color="#F7FCFD" roughness={0.18} emissive={em} emissiveIntensity={ei * 0.85} /></mesh>
        <mesh position={[0, 0.52, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.02, 1.14, 1]}><torusGeometry args={[0.24, 0.045, 10, 22]} /><meshStandardMaterial color="#FFFFFF" roughness={0.22} emissive={em} emissiveIntensity={ei} /></mesh>
        {/* Subtle inner water hint inside bowl */}
        <mesh position={[0, 0.505, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.92, 1.04, 1]}><circleGeometry args={[0.2, 18]} /><meshStandardMaterial color="#9BE3F7" roughness={0.12} metalness={0.08} /></mesh>
        {/* Tight invisible collider strictly around the seat/bowl for comfy mobile taps */}
        <mesh position={[0, 0.36, 0]}><cylinderGeometry args={[0.35, 0.31, 0.5, 12]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
      </group>
    </group>
  );
}

/** Tall toilet stall w/ collision-free wall bounds, plum patterned wall, & seat-only clickable seashell toilet. */
export function ToiletBooth3D({ hovered, phase, bind, onClick }: ToiletBooth3DProps) {
  const boothRef = useRef<Group>(null), doorRef = useRef<Group>(null), wobbleT = useRef(0);
  const plumTex = useMemo(() => createPlumStallTexture(), []);
  useEffect(() => () => plumTex.dispose(), [plumTex]);
  const b = BATHROOM_CONFIG.props.toiletBooth;

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05), ts = BATHROOM_CONFIG.toiletSequence;
    if (doorRef.current) doorRef.current.rotation.y += ((phase === 'privacy' ? 0 : ts.doorOpenAngleRad) - doorRef.current.rotation.y) * (1 - Math.exp(-ts.doorLerpSpeed * dt));
    if (boothRef.current) {
      if (phase === 'privacy') { wobbleT.current += dt; boothRef.current.rotation.z = Math.sin(wobbleT.current * ts.wobbleSpeed) * ts.wobbleAmpRad * Math.min(1, wobbleT.current * 4); }
      else { wobbleT.current = 0; boothRef.current.rotation.z *= 1 - Math.exp(-10 * dt); }
    }
  });

  const hw = b.width / 2, doorW = b.width - 0.18, doorH = b.height - 0.28;
  return (
    <group ref={boothRef} name="ToiletBooth3D" position={b.position}>
      {/* Back wall fitted cleanly between side walls (no side/alcove overlap) */}
      <mesh position={[0, b.height / 2, -b.depth / 2 + 0.03]}><boxGeometry args={[b.width - 0.08, b.height, 0.06]} /><meshStandardMaterial map={plumTex} roughness={0.72} /></mesh>
      <mesh position={[-hw, b.height / 2, 0]}><boxGeometry args={[0.08, b.height, b.depth]} /><meshStandardMaterial color="#F8FCFD" roughness={0.48} /></mesh>
      <mesh position={[hw, b.height / 2, 0]}><boxGeometry args={[0.08, b.height, b.depth]} /><meshStandardMaterial color="#F8FCFD" roughness={0.48} /></mesh>
      {/* Roof sits flush on top of walls (bottom = b.height) */}
      <RoundedBox args={[b.width + 0.08, 0.12, b.depth + 0.08]} radius={0.04} smoothness={3} position={[0, b.height + 0.06, 0]}><meshStandardMaterial color="#8BD4E0" roughness={0.42} /></RoundedBox>
      {/* Floor slab fitted cleanly inside walls */}
      <mesh position={[0, 0.02, 0]}><boxGeometry args={[b.width - 0.09, 0.04, b.depth - 0.08]} /><meshStandardMaterial color="#CBEBF4" roughness={0.55} /></mesh>
      <SeashellToilet3D hovered={hovered} bind={bind} onClick={onClick} />
      <group ref={doorRef} position={[hw - 0.06, 0.12 + doorH / 2, b.depth / 2 + 0.015]}>
        <RoundedBox args={[doorW, doorH, 0.055]} radius={0.025} smoothness={2} position={[-doorW / 2, 0, 0]}><meshStandardMaterial color="#E6F5F8" roughness={0.44} /></RoundedBox>
        <group position={[-doorW / 2, 0.25, 0.036]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.2, 0.2, 0.016, 22]} /><meshStandardMaterial color="#FFFDF7" roughness={0.45} /></mesh>
          <mesh position={[0, -0.024, 0.014]} scale={[1, 0.9, 0.3]}><sphereGeometry args={[0.064, 10, 8]} /><meshStandardMaterial color="#7BC5D6" roughness={0.42} /></mesh>
          {[[-0.06, 0.042], [-0.02, 0.07], [0.024, 0.07], [0.062, 0.04]].map(([tx, ty], i) => (
            <mesh key={i} position={[tx, ty, 0.014]} scale={[1, 1, 0.3]}><sphereGeometry args={[0.025, 8, 6]} /><meshStandardMaterial color="#7BC5D6" roughness={0.42} /></mesh>
          ))}
        </group>
        <mesh position={[-doorW + 0.12, -0.08, 0.052]}><sphereGeometry args={[0.048, 12, 10]} /><meshStandardMaterial color="#F5C451" metalness={0.72} roughness={0.2} /></mesh>
      </group>
    </group>
  );
}
