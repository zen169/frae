import { useCallback, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Mesh, MeshBasicMaterial } from 'three';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import { WARDROBE_CONFIG } from '../../config/wardrobeConfig';
import { SmoothHoverGroup } from './SmoothHoverGroup';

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

function Cabinet3D({ isSleeping, isWardrobe, interactive, onClick }: { isSleeping: boolean; isWardrobe: boolean; interactive: boolean; onClick: () => void }) {
  const leftDoorRef = useRef<Group>(null);
  const rightDoorRef = useRef<Group>(null);
  const c = PET_LAYOUT_CONFIG.bedroomProps.cabinet;
  const wood = isSleeping ? '#7A5E52' : '#C99A6C';
  const trim = isSleeping ? '#604942' : '#AE7E52';
  const panel = isSleeping ? '#917468' : '#E8C9A4';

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
    <SmoothHoverGroup name="Cabinet3D" position={c.position} interactive={interactive} onClick={onClick} scaleLift={1.016} emissiveIntensity={0.11}>
      {[[-hw + 0.11, 0.065, 0.14], [hw - 0.11, 0.065, 0.14], [-hw + 0.11, 0.065, -0.14], [hw - 0.11, 0.065, -0.14]].map(([fx, fy, fz], i) => (
        <mesh key={i} position={[fx, fy, fz]}><sphereGeometry args={[0.068, 10, 8]} /><meshStandardMaterial color={trim} roughness={0.75} /></mesh>
      ))}
      <mesh position={[0, 0.1 + (c.height - 0.1) / 2, -0.02]}>
        <boxGeometry args={[c.width, c.height - 0.1, c.depth]} />
        <meshStandardMaterial color={wood} roughness={0.72} />
      </mesh>
      {/* Cream closet interior + warm top shelf + hanging rod & colorful mini garments */}
      <mesh position={[0, doorCenterY, c.depth / 2 - 0.018]}>
        <planeGeometry args={[c.width - 0.12, doorH - 0.04]} />
        <meshStandardMaterial color={isWardrobe ? '#FFF5E8' : '#E7D5C2'} roughness={0.85} userData={{ noHoverGlow: true }} />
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
      <mesh position={[0, c.height + 0.035, 0.01]}><boxGeometry args={[c.width + 0.1, 0.085, c.depth + 0.09]} /><meshStandardMaterial color={trim} roughness={0.68} /></mesh>
      <mesh position={[0, 0.135, 0.01]}><boxGeometry args={[c.width + 0.05, 0.065, c.depth + 0.05]} /><meshStandardMaterial color={trim} roughness={0.7} /></mesh>

      {/* Hinged Double Doors — swing ~110° outward toward camera when in Wardrobe Mode */}
      <group ref={leftDoorRef} position={[-hw + 0.04, doorCenterY, frontZ]}>
        <mesh position={[doorW / 2, 0, 0]}><boxGeometry args={[doorW, doorH, 0.036]} /><meshStandardMaterial color={wood} roughness={0.68} /></mesh>
        <mesh position={[doorW / 2, 0, 0.02]}><boxGeometry args={[doorW - 0.1, doorH - 0.16, 0.012]} /><meshStandardMaterial color={panel} roughness={0.76} /></mesh>
        <mesh position={[doorW - 0.065, -0.04, 0.042]}><sphereGeometry args={[0.032, 12, 10]} /><meshStandardMaterial color="#F5C451" metalness={0.68} roughness={0.25} /></mesh>
      </group>
      <group ref={rightDoorRef} position={[hw - 0.04, doorCenterY, frontZ]}>
        <mesh position={[-doorW / 2, 0, 0]}><boxGeometry args={[doorW, doorH, 0.036]} /><meshStandardMaterial color={wood} roughness={0.68} /></mesh>
        <mesh position={[-doorW / 2, 0, 0.02]}><boxGeometry args={[doorW - 0.1, doorH - 0.16, 0.012]} /><meshStandardMaterial color={panel} roughness={0.76} /></mesh>
        <mesh position={[-doorW + 0.065, -0.04, 0.042]}><sphereGeometry args={[0.032, 12, 10]} /><meshStandardMaterial color="#F5C451" metalness={0.68} roughness={0.25} /></mesh>
      </group>
    </SmoothHoverGroup>
  );
}

function Lamp3D({ isSleeping, interactive, onClick }: { isSleeping: boolean; interactive: boolean; onClick: () => void }) {
  const haloRef = useRef<Mesh>(null);
  const haloMatRef = useRef<MeshBasicMaterial>(null);
  const sleepRef = useRef(isSleeping);
  sleepRef.current = isSleeping;
  const standCol = isSleeping ? '#6D5042' : '#BE926B';

  const handleProgress = useCallback((t: number) => {
    if (haloRef.current) haloRef.current.scale.setScalar(1 + t * 0.04);
    if (haloMatRef.current) haloMatRef.current.opacity = (sleepRef.current ? 0.1 : 0.18) + t * 0.07;
  }, []);

  return (
    <SmoothHoverGroup
      name="Lamp3D"
      position={PET_LAYOUT_CONFIG.bedroomProps.lamp.position}
      interactive={interactive}
      onClick={onClick}
      onProgress={handleProgress}
      scaleLift={1.018}
      emissiveIntensity={0.13}
    >
      <mesh position={[0, 0.31, 0]}><boxGeometry args={[0.36, 0.62, 0.36]} /><meshStandardMaterial color={standCol} roughness={0.72} /></mesh>
      <mesh position={[0, 0.31, 0.195]}><sphereGeometry args={[0.028, 10, 8]} /><meshStandardMaterial color="#F5C451" metalness={0.65} roughness={0.28} /></mesh>
      <mesh position={[0, 0.72, 0]}><cylinderGeometry args={[0.038, 0.068, 0.2, 12]} /><meshStandardMaterial color={isSleeping ? '#9F8A7C' : '#EAD1B2'} roughness={0.48} /></mesh>
      <mesh position={[0, 0.92, 0]}>
        <cylinderGeometry args={[0.12, 0.21, 0.23, 18]} />
        <meshBasicMaterial color={isSleeping ? '#C9B886' : '#FFF6C8'} />
      </mesh>
      {/* Cute brass pull-chain signaling clickable lamp switch */}
      <mesh position={[0.075, 0.77, 0.075]}><cylinderGeometry args={[0.006, 0.006, 0.11, 6]} /><meshStandardMaterial color="#F5C451" metalness={0.7} roughness={0.25} /></mesh>
      <mesh position={[0.075, 0.705, 0.075]}><sphereGeometry args={[0.018, 8, 8]} /><meshStandardMaterial color="#F5C451" metalness={0.7} roughness={0.22} /></mesh>
      <mesh ref={haloRef} position={[0, 0.92, 0]}>
        <sphereGeometry args={[0.26, 14, 12]} />
        <meshBasicMaterial ref={haloMatRef} color={isSleeping ? '#B8C6FF' : '#FFE394'} transparent opacity={isSleeping ? 0.1 : 0.18} depthWrite={false} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 1.0, 0.26]} color={isSleeping ? '#9BAEFF' : '#FFD88A'} intensity={isSleeping ? 0.9 : 2.8} distance={5.0} decay={2} />
    </SmoothHoverGroup>
  );
}

function Bed3D({ upgraded, velvet, interactive, onClick }: { upgraded: boolean; velvet: boolean; interactive: boolean; onClick: () => void }) {
  const rimCol = velvet ? '#C97B9A' : upgraded ? '#E79A84' : '#9B89C7';
  const cushionCol = velvet ? '#FCE8F0' : upgraded ? '#FFF5EB' : '#EFE9FC';

  return (
    <SmoothHoverGroup name="Bed3D" position={PET_LAYOUT_CONFIG.bedroomProps.bed.position} baseScale={[1.05, 1.0, 0.95]} interactive={interactive} onClick={onClick} scaleLift={1.018} emissiveIntensity={0.12}>
      <mesh position={[0, 0.125, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.38, 0.1, 14, 28]} />
        <meshStandardMaterial color={rimCol} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.095, 0]}>
        <cylinderGeometry args={[0.355, 0.375, 0.17, 24]} />
        <meshStandardMaterial color={cushionCol} roughness={0.94} />
      </mesh>
      <mesh position={[0.12, 0.195, -0.12]} rotation={[0.2, 0.32, 0.18]} scale={[0.145, 0.085, 0.1]}>
        <sphereGeometry args={[1, 12, 10]} />
        <meshStandardMaterial color="#F4A9B8" roughness={0.88} />
      </mesh>
    </SmoothHoverGroup>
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
