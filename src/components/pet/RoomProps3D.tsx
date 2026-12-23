import { useEffect, useMemo } from 'react';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import type { ActiveRoom, EquippedDecorByRoom } from '../../types/game';
import { createBacksplashTexture } from '../../utils/roomTextures';
import { BedroomProps3D } from './BedroomProps3D';
import { Fridge3D } from './Fridge3D';
import { RoomDecorExtras3D } from './RoomDecorExtras3D';

interface RoomProps3DProps {
  activeRoom: ActiveRoom;
  isSleeping: boolean;
  isWardrobe: boolean;
  isDecorate: boolean;
  isFoodStore: boolean;
  equippedDecorByRoom: EquippedDecorByRoom;
  onClickKitchenFridge: () => void;
  onClickBedroomBed: () => void;
  onClickBedroomLamp: () => void;
  onClickBedroomCabinet: () => void;
}

function PottedPlant({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.22, 0]}><cylinderGeometry args={[0.2, 0.15, 0.44, 16]} /><meshStandardMaterial color="#D47B56" roughness={0.78} /></mesh>
      <mesh position={[0, 0.44, 0]}><cylinderGeometry args={[0.225, 0.215, 0.08, 16]} /><meshStandardMaterial color="#BE6844" roughness={0.74} /></mesh>
      {[[-0.12, 0.66, 0.06, 0.38], [0.13, 0.72, -0.04, -0.35], [0, 0.78, 0.02, 0.05], [-0.04, 0.62, -0.13, 0.5]].map(([x, y, z, rz], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[0.15, i * 1.1, rz]} scale={[0.15, 0.28, 0.09]}>
          <sphereGeometry args={[1, 12, 10]} />
          <meshStandardMaterial color={i % 2 === 0 ? '#5C966E' : '#78B584'} roughness={0.76} />
        </mesh>
      ))}
    </group>
  );
}

function CozyPetBed({ position, upgraded, velvet }: { position: [number, number, number]; upgraded: boolean; velvet?: boolean }) {
  const rimCol = velvet ? '#C97B9A' : upgraded ? '#E79A84' : '#9B89C7';
  const cushionCol = velvet ? '#FCE8F0' : upgraded ? '#FFF5EB' : '#EFE9FC';
  return (
    <group position={position} scale={upgraded ? [1.08, 1.05, 0.94] : [1, 1, 0.88]}>
      <mesh position={[0, 0.11, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.42, 0.11, 12, 28]} />
        <meshStandardMaterial color={rimCol} roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.065, 0]}><cylinderGeometry args={[0.38, 0.4, 0.11, 24]} /><meshStandardMaterial color={cushionCol} roughness={0.95} /></mesh>
      <mesh position={[0.12, 0.15, -0.12]} rotation={[0.2, 0.3, 0.2]} scale={[0.14, 0.09, 0.1]}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshStandardMaterial color="#F4A9B8" roughness={0.88} />
      </mesh>
    </group>
  );
}

/**
 * Room-specific stylized 3D prop clusters (`house`, `kitchen`, `toilet`, `bedroom`)
 * plus owned Shop Room Decor (`plant_bed`, room props).
 */
export function RoomProps3D({
  activeRoom, isSleeping, isWardrobe, isDecorate, isFoodStore, equippedDecorByRoom,
  onClickKitchenFridge, onClickBedroomBed, onClickBedroomLamp, onClickBedroomCabinet
}: RoomProps3DProps) {
  const canInteractProps = !isDecorate && !isWardrobe && !isFoodStore;
  const roomDecor = equippedDecorByRoom[activeRoom] ?? {};
  const hasBed = equippedDecorByRoom.house?.plant === 'plant_bed';
  const hasRoyalBed = equippedDecorByRoom.bedroom?.bed === 'bedroom_bed_royal';
  const backTex = useMemo(
    () =>
      activeRoom === 'kitchen'
        ? createBacksplashTexture('#FFF4E2', '#F3DEC0', '#D7B994')
        : activeRoom === 'toilet'
          ? createBacksplashTexture('#DFF3F5', '#C2E5E9', '#99C8CD')
          : null,
    [activeRoom]
  );
  useEffect(() => () => backTex?.dispose(), [backTex]);

  return (
    <group name="RoomProps3D">
      {/* Shared Backsplash / Pastel Tile Strip for Kitchen & Toilet */}
      {backTex && (
        <mesh position={[0, activeRoom === 'toilet' ? 0.56 : 1.06, -2.11]}>
          <planeGeometry args={[5.4, activeRoom === 'toilet' ? 1.0 : 0.62]} />
          <meshStandardMaterial map={backTex} roughness={activeRoom === 'toilet' ? 0.45 : 0.6} />
        </mesh>
      )}

      {activeRoom === 'house' && (
        <>
          <PottedPlant position={[-1.06, 0, -1.36]} />
          {hasBed ? (
            <CozyPetBed position={[1.04, 0, -1.24]} upgraded />
          ) : (
            /* Cozy side stool + mini gamepad toy prop */
            <group position={[1.02, 0, -1.28]}>
              <mesh position={[0, 0.34, 0]}><cylinderGeometry args={[0.26, 0.26, 0.06, 20]} /><meshStandardMaterial color="#D9A875" roughness={0.68} /></mesh>
              {[[-0.14, 0.17, -0.14], [0.14, 0.17, -0.14], [-0.14, 0.17, 0.14], [0.14, 0.17, 0.14]].map(([lx, ly, lz], i) => (
                <mesh key={i} position={[lx, ly, lz]}><cylinderGeometry args={[0.028, 0.022, 0.34, 8]} /><meshStandardMaterial color="#B5804E" roughness={0.76} /></mesh>
              ))}
              {/* Mini pastel gamepad + plush ball */}
              <mesh position={[0, 0.4, 0]} rotation={[0.15, -0.35, 0]}><boxGeometry args={[0.22, 0.055, 0.13]} /><meshStandardMaterial color="#8B79D9" roughness={0.42} /></mesh>
              <mesh position={[0.14, 0.425, 0.06]}><sphereGeometry args={[0.032, 10, 8]} /><meshStandardMaterial color="#F5C451" roughness={0.4} /></mesh>
            </group>
          )}
        </>
      )}

      {activeRoom === 'kitchen' && (
        <>
          <Fridge3D interactive={canInteractProps} onClick={onClickKitchenFridge} />
          {/* Cute food & water bowls on the floor */}
          <group position={[-0.78, 0, -0.82]}>
            <mesh position={[0, 0.06, 0]}><cylinderGeometry args={[0.18, 0.21, 0.12, 18]} /><meshStandardMaterial color="#F07D62" roughness={0.38} /></mesh>
            <mesh position={[0, 0.105, 0]} scale={[1, 0.45, 1]}><sphereGeometry args={[0.135, 12, 8]} /><meshStandardMaterial color="#9A6136" roughness={0.85} /></mesh>
            <mesh position={[0.42, 0.06, -0.04]}><cylinderGeometry args={[0.18, 0.21, 0.12, 18]} /><meshStandardMaterial color="#68B2E8" roughness={0.38} /></mesh>
            <mesh position={[0.42, 0.105, -0.04]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.155, 16]} /><meshStandardMaterial color="#AEE4FF" roughness={0.12} metalness={0.1} /></mesh>
          </group>
          {/* Kitchen counter corner + cute ceramic mug & jar */}
          <group name="KitchenCounter3D" position={PET_LAYOUT_CONFIG.kitchenProps.counter.position}>
            <mesh position={[0, 0.42, 0]}><boxGeometry args={[0.88, 0.84, 0.56]} /><meshStandardMaterial color="#EBD2B4" roughness={0.72} /></mesh>
            <mesh position={[0, 0.86, 0.02]}><boxGeometry args={[0.96, 0.065, 0.62]} /><meshStandardMaterial color="#FFFDF7" roughness={0.4} /></mesh>
            <mesh position={[-0.18, 0.96, 0.04]}><cylinderGeometry args={[0.065, 0.06, 0.14, 12]} /><meshStandardMaterial color="#F4A261" roughness={0.35} /></mesh>
            <mesh position={[0.16, 1.0, -0.04]}><cylinderGeometry args={[0.085, 0.085, 0.22, 12]} /><meshStandardMaterial color="#83C59B" roughness={0.42} /></mesh>
          </group>
          {hasBed && <CozyPetBed position={[-1.48, 0, -1.2]} upgraded />}
        </>
      )}

      {activeRoom === 'toilet' && (
        <>
          {/* Mini pastel soap dispenser + folded towel caddy */}
          <group position={[-1.02, 0, -1.32]}>
            <mesh position={[0, 0.3, 0]}><boxGeometry args={[0.48, 0.6, 0.36]} /><meshStandardMaterial color="#E4F5F7" roughness={0.5} /></mesh>
            <mesh position={[-0.09, 0.68, 0]}><cylinderGeometry args={[0.06, 0.065, 0.16, 12]} /><meshStandardMaterial color="#7BC5D6" roughness={0.28} /></mesh>
            <mesh position={[-0.09, 0.78, 0]}><cylinderGeometry args={[0.018, 0.018, 0.07, 8]} /><meshStandardMaterial color="#FFFFFF" roughness={0.3} /></mesh>
            <mesh position={[0.1, 0.65, 0.02]}><boxGeometry args={[0.18, 0.1, 0.2]} /><meshStandardMaterial color="#FAD2DE" roughness={0.95} /></mesh>
          </group>
          {/* Cute mini rounded bathtub + foamy bubbles + yellow rubber duck */}
          <group position={[1.02, 0, -1.28]}>
            <mesh position={[0, 0.26, 0]} scale={[1.18, 0.72, 0.78]}><cylinderGeometry args={[0.52, 0.44, 0.68, 22]} /><meshStandardMaterial color="#FFFFFF" roughness={0.24} metalness={0.05} /></mesh>
            <mesh position={[0, 0.49, 0]} scale={[1.1, 0.18, 0.72]}><cylinderGeometry args={[0.48, 0.48, 0.12, 22]} /><meshStandardMaterial color="#AEE6FA" roughness={0.18} /></mesh>
            {[[-0.22, 0.52, 0.08], [0.1, 0.53, -0.06], [0.24, 0.52, 0.1]].map(([bx, by, bz], i) => (
              <mesh key={i} position={[bx, by, bz]}><sphereGeometry args={[0.095, 10, 8]} /><meshStandardMaterial color="#FFFFFF" roughness={0.85} /></mesh>
            ))}
            {/* Gold faucet + yellow rubber duck */}
            <mesh position={[0.46, 0.62, 0]}><cylinderGeometry args={[0.028, 0.028, 0.28, 10]} /><meshStandardMaterial color="#F5C451" metalness={0.75} roughness={0.25} /></mesh>
            <group position={[-0.08, 0.54, 0.06]} rotation={[0, 0.55, 0]}>
              <mesh scale={[1.1, 0.85, 1]}><sphereGeometry args={[0.075, 12, 10]} /><meshStandardMaterial color="#FFD94D" roughness={0.32} /></mesh>
              <mesh position={[0.055, 0.07, 0]}><sphereGeometry args={[0.048, 10, 8]} /><meshStandardMaterial color="#FFD94D" roughness={0.32} /></mesh>
              <mesh position={[0.1, 0.065, 0]} scale={[1.2, 0.5, 0.8]}><sphereGeometry args={[0.022, 8, 6]} /><meshStandardMaterial color="#F97316" roughness={0.4} /></mesh>
            </group>
          </group>
        </>
      )}

      {activeRoom === 'bedroom' && (
        <BedroomProps3D
          isSleeping={isSleeping}
          isWardrobe={isWardrobe}
          isDecorate={isDecorate}
          upgradedBed={hasBed || hasRoyalBed}
          velvetBed={hasRoyalBed}
          onClickBed={onClickBedroomBed}
          onClickLamp={onClickBedroomLamp}
          onClickCabinet={onClickBedroomCabinet}
        />
      )}
      <RoomDecorExtras3D activeRoom={activeRoom} roomDecor={roomDecor} />
    </group>
  );
}

