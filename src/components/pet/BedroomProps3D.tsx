import { useEffect, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import type { Group } from 'three';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import { WARDROBE_CONFIG } from '../../config/wardrobeConfig';

interface BedroomProps3DProps {
  isSleeping: boolean;
  isWardrobe: boolean;
  isDecorate: boolean;
  upgradedBed: boolean;
  velvetBed: boolean;
  onClickBed: () => void;
  onClickLamp: () => void;
  onClickCabinet: () => void;
}

function useHoverCursor(enabled = true) {
  const [hovered, setHovered] = useState(false);
  useEffect(() => {
    if (!enabled) { setHovered(false); return; }
    document.body.style.cursor = hovered ? 'pointer' : 'auto';
    return () => { document.body.style.cursor = 'auto'; };
  }, [hovered, enabled]);
  const bind = (onAction: () => void) => ({
    onPointerOver: (e: ThreeEvent<PointerEvent>) => { if (!enabled) return; e.stopPropagation(); setHovered(true); },
    onPointerOut: () => setHovered(false),
    onPointerDown: (e: ThreeEvent<PointerEvent>) => { if (enabled) e.stopPropagation(); },
    onClick: (e: ThreeEvent<MouseEvent>) => { if (!enabled || e.delta > 10) return; e.stopPropagation(); onAction(); }
  });
  return { hovered: enabled && hovered, bind };
}

function Cabinet3D({ isSleeping, isWardrobe, interactive, onClick }: { isSleeping: boolean; isWardrobe: boolean; interactive: boolean; onClick: () => void }) {
  const leftDoorRef = useRef<Group>(null);
  const rightDoorRef = useRef<Group>(null);
  const { hovered, bind } = useHoverCursor(interactive);
  const c = PET_LAYOUT_CONFIG.bedroomProps.cabinet;
  const wood = isSleeping ? '#7A5E52' : '#C99A6C';
  const trim = isSleeping ? '#604942' : '#AE7E52';
  const panel = isSleeping ? '#917468' : '#E8C9A4';
  const em = hovered ? '#FFE3A3' : '#000000';
  const ei = hovered ? 0.22 : 0;

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const k = 1 - Math.exp(-WARDROBE_CONFIG.doorLerpSpeed * dt);
    const target = isWardrobe ? WARDROBE_CONFIG.doorOpenAngleRad : 0;
    if (leftDoorRef.current) leftDoorRef.current.rotation.y += (-target - leftDoorRef.current.rotation.y) * k;
    if (rightDoorRef.current) rightDoorRef.current.rotation.y += (target - rightDoorRef.current.rotation.y) * k;
  });

  const hw = c.width / 2;
  const doorW = hw - 0.045;
  const doorH = c.height - 0.32;
  const doorCenterY = 0.16 + doorH / 2;
  const frontZ = c.depth / 2 + 0.022;

  return (
    <group name="Cabinet3D" position={c.position} scale={hovered ? 1.028 : 1} {...bind(onClick)}>
      {[[-hw + 0.11, 0.065, 0.14], [hw - 0.11, 0.065, 0.14], [-hw + 0.11, 0.065, -0.14], [hw - 0.11, 0.065, -0.14]].map(([fx, fy, fz], i) => (
        <mesh key={i} position={[fx, fy, fz]}><sphereGeometry args={[0.068, 10, 8]} /><meshStandardMaterial color={trim} roughness={0.75} /></mesh>
      ))}
      <mesh position={[0, 0.1 + (c.height - 0.1) / 2, -0.02]}>
        <boxGeometry args={[c.width, c.height - 0.1, c.depth]} />
        <meshStandardMaterial color={wood} roughness={0.72} emissive={em} emissiveIntensity={ei} />
      </mesh>
      {/* Cream closet interior + warm top shelf + hanging rod & colorful mini garments */}
      <mesh position={[0, doorCenterY, c.depth / 2 - 0.018]}>
        <planeGeometry args={[c.width - 0.12, doorH - 0.04]} />
        <meshStandardMaterial color={isWardrobe ? '#FFF5E8' : '#E7D5C2'} roughness={0.85} />
      </mesh>
      <mesh position={[0, doorCenterY + 0.6, c.depth / 2 - 0.008]}>
        <boxGeometry args={[c.width - 0.14, 0.032, 0.14]} />
        <meshStandardMaterial color={trim} roughness={0.72} />
      </mesh>
      <mesh position={[0, doorCenterY + 0.44, c.depth / 2 - 0.004]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.015, 0.015, c.width - 0.16, 8]} />
        <meshStandardMaterial color="#D9A84E" metalness={0.68} roughness={0.28} />
      </mesh>
      {[[-0.26, '#E07A6A'], [-0.08, '#F5C451'], [0.09, '#5C9E7D'], [0.26, '#7C83D1']].map(([ox, col], i) => (
        <mesh key={i} position={[ox as number, doorCenterY + 0.24, c.depth / 2 + 0.002]}>
          <boxGeometry args={[0.13, 0.34, 0.024]} />
          <meshStandardMaterial color={col as string} roughness={0.82} />
        </mesh>
      ))}
      <mesh position={[0, c.height + 0.035, 0.01]}><boxGeometry args={[c.width + 0.1, 0.085, c.depth + 0.09]} /><meshStandardMaterial color={trim} roughness={0.68} emissive={em} emissiveIntensity={ei} /></mesh>
      <mesh position={[0, 0.135, 0.01]}><boxGeometry args={[c.width + 0.05, 0.065, c.depth + 0.05]} /><meshStandardMaterial color={trim} roughness={0.7} /></mesh>

      {/* Hinged Double Doors — swing ~110° outward toward camera when in Wardrobe Mode */}
      <group ref={leftDoorRef} position={[-hw + 0.04, doorCenterY, frontZ]}>
        <mesh position={[doorW / 2, 0, 0]}><boxGeometry args={[doorW, doorH, 0.036]} /><meshStandardMaterial color={wood} roughness={0.68} emissive={em} emissiveIntensity={ei} /></mesh>
        <mesh position={[doorW / 2, 0, 0.02]}><boxGeometry args={[doorW - 0.1, doorH - 0.16, 0.012]} /><meshStandardMaterial color={panel} roughness={0.76} emissive={em} emissiveIntensity={ei} /></mesh>
        <mesh position={[doorW - 0.065, -0.04, 0.042]}><sphereGeometry args={[0.032, 12, 10]} /><meshStandardMaterial color="#F5C451" metalness={0.68} roughness={0.25} /></mesh>
      </group>
      <group ref={rightDoorRef} position={[hw - 0.04, doorCenterY, frontZ]}>
        <mesh position={[-doorW / 2, 0, 0]}><boxGeometry args={[doorW, doorH, 0.036]} /><meshStandardMaterial color={wood} roughness={0.68} emissive={em} emissiveIntensity={ei} /></mesh>
        <mesh position={[-doorW / 2, 0, 0.02]}><boxGeometry args={[doorW - 0.1, doorH - 0.16, 0.012]} /><meshStandardMaterial color={panel} roughness={0.76} emissive={em} emissiveIntensity={ei} /></mesh>
        <mesh position={[-doorW + 0.065, -0.04, 0.042]}><sphereGeometry args={[0.032, 12, 10]} /><meshStandardMaterial color="#F5C451" metalness={0.68} roughness={0.25} /></mesh>
      </group>
    </group>
  );
}

function Lamp3D({ isSleeping, interactive, onClick }: { isSleeping: boolean; interactive: boolean; onClick: () => void }) {
  const { hovered, bind } = useHoverCursor(interactive);
  const standCol = isSleeping ? '#6D5042' : '#BE926B';
  const em = hovered ? '#FFE599' : '#000000';
  const ei = hovered ? 0.34 : 0;

  return (
    <group name="Lamp3D" position={PET_LAYOUT_CONFIG.bedroomProps.lamp.position} scale={hovered ? 1.07 : 1} {...bind(onClick)}>
      <mesh position={[0, 0.31, 0]}><boxGeometry args={[0.36, 0.62, 0.36]} /><meshStandardMaterial color={standCol} roughness={0.72} emissive={em} emissiveIntensity={ei * 0.5} /></mesh>
      <mesh position={[0, 0.31, 0.195]}><sphereGeometry args={[0.028, 10, 8]} /><meshStandardMaterial color="#F5C451" metalness={0.65} roughness={0.28} /></mesh>
      <mesh position={[0, 0.72, 0]}><cylinderGeometry args={[0.038, 0.068, 0.2, 12]} /><meshStandardMaterial color={isSleeping ? '#9F8A7C' : '#EAD1B2'} roughness={0.48} /></mesh>
      <mesh position={[0, 0.92, 0]}>
        <cylinderGeometry args={[0.12, 0.21, 0.23, 18]} />
        <meshBasicMaterial color={isSleeping ? (hovered ? '#FBE399' : '#C9B886') : '#FFF6C8'} />
      </mesh>
      {/* Cute brass pull-chain signaling clickable lamp switch */}
      <mesh position={[0.075, 0.77, 0.075]}><cylinderGeometry args={[0.006, 0.006, 0.11, 6]} /><meshStandardMaterial color="#F5C451" metalness={0.7} roughness={0.25} /></mesh>
      <mesh position={[0.075, 0.705, 0.075]}><sphereGeometry args={[0.018, 8, 8]} /><meshStandardMaterial color="#F5C451" metalness={0.7} roughness={0.22} /></mesh>
      <mesh position={[0, 0.92, 0]}>
        <sphereGeometry args={[hovered ? 0.3 : 0.26, 14, 12]} />
        <meshBasicMaterial color={isSleeping ? '#B8C6FF' : '#FFE394'} transparent opacity={hovered ? 0.34 : isSleeping ? 0.1 : 0.18} depthWrite={false} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 1.0, 0.26]} color={isSleeping ? '#9BAEFF' : '#FFD88A'} intensity={isSleeping ? 0.9 : 2.8} distance={5.0} decay={2} />
    </group>
  );
}

function Bed3D({ upgraded, velvet, interactive, onClick }: { upgraded: boolean; velvet: boolean; interactive: boolean; onClick: () => void }) {
  const { hovered, bind } = useHoverCursor(interactive);
  const rimCol = velvet ? '#C97B9A' : upgraded ? '#E79A84' : '#9B89C7';
  const cushionCol = velvet ? '#FCE8F0' : upgraded ? '#FFF5EB' : '#EFE9FC';
  const em = hovered ? '#FFE3A3' : '#000000';
  const ei = hovered ? 0.22 : 0;

  return (
    <group name="Bed3D" position={PET_LAYOUT_CONFIG.bedroomProps.bed.position} scale={hovered ? [1.08, 1.05, 0.98] : [1.05, 1.0, 0.95]} {...bind(onClick)}>
      <mesh position={[0, 0.125, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.38, 0.1, 14, 28]} />
        <meshStandardMaterial color={rimCol} roughness={0.9} emissive={em} emissiveIntensity={ei} />
      </mesh>
      <mesh position={[0, 0.095, 0]}>
        <cylinderGeometry args={[0.355, 0.375, 0.17, 24]} />
        <meshStandardMaterial color={cushionCol} roughness={0.94} emissive={em} emissiveIntensity={ei * 0.7} />
      </mesh>
      <mesh position={[0.12, 0.195, -0.12]} rotation={[0.2, 0.32, 0.18]} scale={[0.145, 0.085, 0.1]}>
        <sphereGeometry args={[1, 12, 10]} />
        <meshStandardMaterial color="#F4A9B8" roughness={0.88} emissive={em} emissiveIntensity={ei} />
      </mesh>
    </group>
  );
}

/** Interactive Bedroom 3D furniture: Cabinet3D (left), Bed3D (right), Lamp3D (right beside bed). */
export function BedroomProps3D({
  isSleeping, isWardrobe, isDecorate, upgradedBed, velvetBed, onClickBed, onClickLamp, onClickCabinet
}: BedroomProps3DProps) {
  const interactive = !isWardrobe && !isDecorate;
  return (
    <>
      <Cabinet3D isSleeping={isSleeping} isWardrobe={isWardrobe} interactive={interactive} onClick={onClickCabinet} />
      <Bed3D upgraded={upgradedBed} velvet={velvetBed} interactive={interactive} onClick={onClickBed} />
      <Lamp3D isSleeping={isSleeping} interactive={interactive} onClick={onClickLamp} />
    </>
  );
}
