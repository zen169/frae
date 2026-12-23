import { BATHROOM_CONFIG } from '../../config/bathroomConfig';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import type { ActiveRoom, RoomDecorMap } from '../../types/game';
import { SmoothHoverGroup } from './SmoothHoverGroup';

interface RoomDecorExtras3DProps {
  activeRoom: ActiveRoom;
  roomDecor: RoomDecorMap;
  interactive: boolean;
  onClickKitchenStand: () => void;
}

/**
 * Room-specific purchasable 3D decorations for Kitchen, Toilet, and Bedroom.
 */
export function RoomDecorExtras3D({ activeRoom, roomDecor, interactive, onClickKitchenStand }: RoomDecorExtras3DProps) {
  if (activeRoom === 'kitchen') {
    return (
      <>
        {roomDecor.accent === 'kitchen_plant_herbs' && (
          <group position={PET_LAYOUT_CONFIG.kitchenProps.herbPlanter.position}>
            <mesh position={[0, 0.16, 0]}>
              <cylinderGeometry args={[0.2, 0.16, 0.32, 16]} />
              <meshStandardMaterial color="#D98B66" roughness={0.76} />
            </mesh>
            {[[-0.08, 0.39, 0.04, 0.25], [0.09, 0.42, -0.02, -0.22], [0, 0.46, 0.03, 0.05]].map(([x, y, z, rz], i) => (
              <mesh key={i} position={[x, y, z]} rotation={[0.1, i * 1.3, rz]} scale={[0.11, 0.19, 0.07]}>
                <sphereGeometry args={[1, 10, 8]} />
                <meshStandardMaterial color={i % 2 === 0 ? '#5C966E' : '#7BC089'} roughness={0.75} />
              </mesh>
            ))}
          </group>
        )}
        {roomDecor.counter === 'kitchen_cake_stand' && (
          <SmoothHoverGroup name="KitchenCakeStand3D" position={[1.0, 0.895, -1.34]} interactive={interactive} onClick={onClickKitchenStand} scaleLift={1.018} emissiveIntensity={0.12}>
            <mesh position={[0, 0.05, 0]}>
              <cylinderGeometry args={[0.045, 0.09, 0.1, 14]} />
              <meshStandardMaterial color="#F7C7D4" roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.105, 0]}>
              <cylinderGeometry args={[0.22, 0.2, 0.025, 20]} />
              <meshStandardMaterial color="#FFF7FA" roughness={0.28} />
            </mesh>
            <mesh position={[0, 0.17, 0]}>
              <cylinderGeometry args={[0.032, 0.045, 0.12, 12]} />
              <meshStandardMaterial color="#F7C7D4" roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.23, 0]}>
              <cylinderGeometry args={[0.13, 0.12, 0.022, 18]} />
              <meshStandardMaterial color="#FFF7FA" roughness={0.28} />
            </mesh>
            {[[-0.1, 0.145, 0.04, '#F08CA2'], [0.09, 0.145, 0.02, '#FFE599'], [0, 0.275, 0, '#E8738E']].map(([cx, cy, cz, col], i) => (
              <mesh key={i} position={[cx as number, cy as number, cz as number]}>
                <sphereGeometry args={[0.048, 10, 8]} />
                <meshStandardMaterial color={col as string} roughness={0.55} />
              </mesh>
            ))}
          </SmoothHoverGroup>
        )}
      </>
    );
  }

  if (activeRoom === 'toilet') {
    return (
      <>
        {roomDecor.accent === 'toilet_plant_fern' && (
          <group position={BATHROOM_CONFIG.props.spaFern.position}>
            <mesh position={[0, 0.18, 0]}>
              <cylinderGeometry args={[0.17, 0.14, 0.36, 16]} />
              <meshStandardMaterial color="#E6F3F5" roughness={0.45} />
            </mesh>
            {[[-0.12, 0.44, 0.05, 0.55], [0.12, 0.46, -0.02, -0.52], [0, 0.52, -0.05, 0.08], [-0.02, 0.42, 0.1, 0.25]].map(([x, y, z, rz], i) => (
              <mesh key={i} position={[x, y, z]} rotation={[0.2, i * 1.1, rz]} scale={[0.12, 0.24, 0.06]}>
                <sphereGeometry args={[1, 10, 8]} />
                <meshStandardMaterial color={i % 2 === 0 ? '#55967E' : '#7BC4A7'} roughness={0.78} />
              </mesh>
            ))}
          </group>
        )}
        {roomDecor.shelf === 'toilet_candles' && (
          <group position={BATHROOM_CONFIG.props.candles.position}>
            <mesh position={[0, 0.22, 0]}>
              <cylinderGeometry args={[0.17, 0.15, 0.045, 18]} />
              <meshStandardMaterial color="#FFFDF9" roughness={0.4} />
            </mesh>
            {[[-0.09, 0.11, -0.06], [0.09, 0.11, -0.06], [0, 0.11, 0.09]].map(([lx, ly, lz], i) => (
              <mesh key={i} position={[lx, ly, lz]}>
                <cylinderGeometry args={[0.02, 0.016, 0.22, 8]} />
                <meshStandardMaterial color="#CFE3E6" roughness={0.55} />
              </mesh>
            ))}
            {[[-0.06, 0.065, 0.13, '#FFF3DF'], [0.01, 0.095, 0.19, '#F7D6C4'], [0.08, 0.055, 0.11, '#FFE9B8']].map(([x, y, h, col], i) => (
              <group key={i} position={[x as number, 0.242, 0]}>
                <mesh position={[0, y as number, 0]}>
                  <cylinderGeometry args={[0.036, 0.038, h as number, 12]} />
                  <meshStandardMaterial color={col as string} roughness={0.55} />
                </mesh>
                <mesh position={[0, (h as number) + 0.028, 0]}>
                  <sphereGeometry args={[0.017, 8, 6]} />
                  <meshBasicMaterial color="#FFE17D" toneMapped={false} />
                </mesh>
              </group>
            ))}
            <pointLight position={[0, 0.56, 0.08]} color="#FFD68A" intensity={1.15} distance={2.8} decay={2} />
          </group>
        )}
      </>
    );
  }

  if (activeRoom === 'bedroom' && roomDecor.lamp === 'bedroom_lamp_moon') {
    return (
      <group position={[1.12, 1.34, -1.26]}>
        <mesh>
          <sphereGeometry args={[0.145, 18, 14]} />
          <meshBasicMaterial color="#FFF3BF" toneMapped={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.24, 14, 12]} />
          <meshBasicMaterial color="#FFE599" transparent opacity={0.22} depthWrite={false} toneMapped={false} />
        </mesh>
        <pointLight position={[0, 0, 0.2]} color="#FFE5A3" intensity={2.2} distance={4.4} decay={2} />
      </group>
    );
  }

  return null;
}
