import { RoundedBox } from '@react-three/drei';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import type { FurnitureItemDef } from '../../utils/catalogLoaders';
import { OptionalGlbSlot } from './OptionalGlbSlot';
import { SmoothHoverGroup } from './SmoothHoverGroup';

interface Fridge3DProps {
  interactive: boolean;
  decor?: FurnitureItemDef | null;
  onClick: () => void;
}

/**
 * Retro stylized 3D Kitchen Refrigerator scaled proportionally from `kitchenProps.fridge`
 * (~2.15m tall so Freya stands realistically below the freezer door seam).
 * Custom `.glb` swaps stay wrapped inside `SmoothHoverGroup` so Food Store click/hover always works!
 */
export function Fridge3D({ interactive, decor = null, onClick }: Fridge3DProps) {
  const f = PET_LAYOUT_CONFIG.kitchenProps.fridge;
  const bodyColor = decor?.color ?? '#BFE3DA';
  const doorColor = decor?.accentColor ?? '#D6EFE9';
  const trimColor = decor?.trimColor ?? '#8FBDB2';

  const footH = 0.09;
  const bodyH = f.height - footH;
  const bodyCenterY = footH + bodyH / 2;
  const fridgeDoorH = Math.round(bodyH * 0.6 * 100) / 100;
  const fridgeDoorY = footH + 0.04 + fridgeDoorH / 2;
  const seamY = footH + 0.04 + fridgeDoorH + 0.02;
  const freezerDoorH = f.height - 0.04 - (seamY + 0.02);
  const freezerDoorY = seamY + 0.02 + freezerDoorH / 2;
  const frontZ = f.depth / 2 + 0.015;
  const handleX = f.width / 2 - 0.14;
  const footX = f.width / 2 - 0.14;
  const footZ = f.depth / 2 - 0.11;

  const builtInFridge = (
    <>
      {[[-footX, footH / 2, footZ], [footX, footH / 2, footZ], [-footX, footH / 2, -footZ], [footX, footH / 2, -footZ]].map(([fx, fy, fz], i) => (
        <mesh key={i} position={[fx, fy, fz]}>
          <cylinderGeometry args={[0.056, 0.046, footH, 12]} />
          <meshStandardMaterial color={trimColor} roughness={0.55} />
        </mesh>
      ))}
      <RoundedBox args={[f.width, bodyH, f.depth]} radius={0.085} smoothness={4} position={[0, bodyCenterY, 0]}>
        <meshStandardMaterial color={bodyColor} roughness={0.34} metalness={0.08} />
      </RoundedBox>
      <RoundedBox args={[f.width - 0.06, freezerDoorH, 0.055]} radius={0.026} smoothness={3} position={[0, freezerDoorY, frontZ]}>
        <meshStandardMaterial color={doorColor} roughness={0.28} metalness={0.08} />
      </RoundedBox>
      <mesh position={[0, seamY, f.depth / 2 + 0.008]}>
        <boxGeometry args={[f.width - 0.02, 0.026, 0.022]} />
        <meshStandardMaterial color="#588078" roughness={0.7} />
      </mesh>
      <RoundedBox args={[f.width - 0.06, fridgeDoorH, 0.055]} radius={0.026} smoothness={3} position={[0, fridgeDoorY, frontZ]}>
        <meshStandardMaterial color={doorColor} roughness={0.28} metalness={0.08} />
      </RoundedBox>
      {[{ y: freezerDoorY - 0.04, h: 0.28 }, { y: seamY - 0.28, h: 0.42 }].map((hdl, idx) => (
        <group key={idx} position={[handleX, hdl.y, frontZ + 0.052]}>
          <mesh><cylinderGeometry args={[0.024, 0.024, hdl.h, 12]} /><meshStandardMaterial color="#F7DFAC" roughness={0.26} metalness={0.45} /></mesh>
          <mesh position={[0, hdl.h / 2, 0]}><sphereGeometry args={[0.025, 10, 8]} /><meshStandardMaterial color="#F7DFAC" roughness={0.26} metalness={0.45} /></mesh>
          <mesh position={[0, -hdl.h / 2, 0]}><sphereGeometry args={[0.025, 10, 8]} /><meshStandardMaterial color="#F7DFAC" roughness={0.26} metalness={0.45} /></mesh>
          {[-hdl.h / 2 + 0.035, hdl.h / 2 - 0.035].map((oy, j) => (
            <mesh key={j} position={[0, oy, -0.024]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.017, 0.017, 0.048, 8]} />
              <meshStandardMaterial color="#D9B675" roughness={0.3} metalness={0.5} />
            </mesh>
          ))}
        </group>
      ))}
      <group position={[-f.width * 0.18, freezerDoorY + 0.02, frontZ + 0.032]} scale={1.05}>
        <mesh position={[-0.032, 0.02, 0]}><sphereGeometry args={[0.038, 10, 8]} /><meshStandardMaterial color="#F08CA2" roughness={0.38} /></mesh>
        <mesh position={[0.032, 0.02, 0]}><sphereGeometry args={[0.038, 10, 8]} /><meshStandardMaterial color="#F08CA2" roughness={0.38} /></mesh>
        <mesh position={[0, -0.025, 0]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.06, 0.06, 0.03]} /><meshStandardMaterial color="#F08CA2" roughness={0.38} /></mesh>
      </group>
      <group position={[-f.width * 0.14, fridgeDoorY + 0.22, frontZ + 0.032]} scale={1.1}>
        <mesh scale={[1, 0.9, 0.35]}><sphereGeometry args={[0.045, 10, 8]} /><meshStandardMaterial color="#F5C451" roughness={0.38} /></mesh>
        {[[-0.042, 0.048], [-0.014, 0.068], [0.018, 0.066], [0.044, 0.044]].map(([tx, ty], i) => (
          <mesh key={i} position={[tx, ty, 0]} scale={[1, 1, 0.35]}><sphereGeometry args={[0.018, 8, 6]} /><meshStandardMaterial color="#F5C451" roughness={0.38} /></mesh>
        ))}
      </group>
      <mesh position={[-f.width * 0.19, fridgeDoorY - 0.06, frontZ + 0.03]} rotation={[0, 0, -0.08]}>
        <boxGeometry args={[0.19, 0.16, 0.012]} />
        <meshStandardMaterial color="#FFF3C8" roughness={0.85} />
      </mesh>
      <mesh position={[-f.width * 0.19, fridgeDoorY + 0.004, frontZ + 0.038]}>
        <sphereGeometry args={[0.021, 8, 8]} />
        <meshStandardMaterial color="#DF7A68" roughness={0.38} />
      </mesh>
      <RoundedBox args={[0.2, 0.044, 0.022]} radius={0.016} smoothness={2} position={[0, freezerDoorY + freezerDoorH * 0.34, frontZ + 0.032]}>
        <meshStandardMaterial color="#FFF6E5" roughness={0.3} metalness={0.35} />
      </RoundedBox>
    </>
  );

  return (
    <SmoothHoverGroup
      name="Fridge3D"
      position={f.position}
      interactive={interactive}
      onClick={onClick}
      scaleLift={1.016}
      emissiveIntensity={0.11}
    >
      <OptionalGlbSlot
        glbPath={decor?.glbPath}
        label="CustomFridge"
        scale={decor?.glbScale}
        offset={decor?.glbOffset}
        rotationY={decor?.glbRotationY}
        fallback={builtInFridge}
      />
    </SmoothHoverGroup>
  );
}
