import { useEffect, useMemo } from 'react';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import type { ActiveRoom, EquippedDecorByRoom } from '../../types/game';
import { createBacksplashTexture } from '../../utils/roomTextures';
import { BathroomAlcoves3D } from './BathroomAlcoves3D';
import { BedroomProps3D } from './BedroomProps3D';
import { BathroomProps3D } from './BathroomProps3D';
import { Fridge3D } from './Fridge3D';
import { RoomDecorExtras3D } from './RoomDecorExtras3D';
import { SmoothHoverGroup } from './SmoothHoverGroup';
import type { ToiletPhase } from '../../types/game';

interface RoomProps3DProps {
  activeRoom: ActiveRoom;
  isSleeping: boolean;
  isWardrobe: boolean;
  isDecorate: boolean;
  isFoodStore: boolean;
  isBath: boolean;
  hasToRinse: boolean;
  soundMuted: boolean;
  showerXLocalRef: React.MutableRefObject<number>;
  isSprayingRef: React.MutableRefObject<boolean>;
  isDraggingBathControlRef: React.MutableRefObject<boolean>;
  toiletPhase: ToiletPhase;
  equippedDecorByRoom: EquippedDecorByRoom;
  onClickKitchenFridge: () => void;
  onClickBathroomTub: () => void;
  onClickBathroomBooth: () => void;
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
  activeRoom, isSleeping, isWardrobe, isDecorate, isFoodStore, isBath, hasToRinse, soundMuted,
  showerXLocalRef, isSprayingRef, isDraggingBathControlRef, toiletPhase, equippedDecorByRoom,
  onClickKitchenFridge, onClickBathroomTub, onClickBathroomBooth, onClickBedroomBed, onClickBedroomLamp, onClickBedroomCabinet
}: RoomProps3DProps) {
  const canInteractProps = !isDecorate && !isWardrobe && !isFoodStore;
  const roomDecor = equippedDecorByRoom[activeRoom] ?? {};
  const hasBed = equippedDecorByRoom.house?.plant === 'plant_bed';
  const hasRoyalBed = equippedDecorByRoom.bedroom?.bed === 'bedroom_bed_royal';
  const backTex = useMemo(
    () => (activeRoom === 'kitchen' ? createBacksplashTexture('#FFF4E2', '#F3DEC0', '#D7B994') : null),
    [activeRoom]
  );
  useEffect(() => () => backTex?.dispose(), [backTex]);

  return (
    <group name="RoomProps3D">
      {/* Backsplash Tile Strip for Kitchen */}
      {backTex && (
        <mesh position={[0, 1.06, -2.11]}>
          <planeGeometry args={[5.4, 0.62]} />
          <meshStandardMaterial map={backTex} roughness={0.6} />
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
          <SmoothHoverGroup name="KitchenCounter3D" position={PET_LAYOUT_CONFIG.kitchenProps.counter.position} interactive={canInteractProps} onClick={onClickKitchenFridge} scaleLift={1.016} emissiveIntensity={0.1}>
            <mesh position={[0, 0.42, 0]}><boxGeometry args={[0.88, 0.84, 0.56]} /><meshStandardMaterial color="#EBD2B4" roughness={0.72} /></mesh>
            <mesh position={[0, 0.86, 0.02]}><boxGeometry args={[0.96, 0.065, 0.62]} /><meshStandardMaterial color="#FFFDF7" roughness={0.4} /></mesh>
            <mesh position={[-0.18, 0.96, 0.04]}><cylinderGeometry args={[0.065, 0.06, 0.14, 12]} /><meshStandardMaterial color="#F4A261" roughness={0.35} /></mesh>
            <mesh position={[0.16, 1.0, -0.04]}><cylinderGeometry args={[0.085, 0.085, 0.22, 12]} /><meshStandardMaterial color="#83C59B" roughness={0.42} /></mesh>
          </SmoothHoverGroup>
          {hasBed && <CozyPetBed position={[-1.48, 0, -1.2]} upgraded />}
        </>
      )}

      {activeRoom === 'toilet' && (
        <>
          <BathroomAlcoves3D showSpaLights={Boolean(roomDecor.lights)} />
          <BathroomProps3D
            interactive={canInteractProps}
            isBath={isBath}
            hasToRinse={hasToRinse}
            soundMuted={soundMuted}
            showerXLocalRef={showerXLocalRef}
            isSprayingRef={isSprayingRef}
            isDraggingBathControlRef={isDraggingBathControlRef}
            toiletPhase={toiletPhase}
            onClickBathtub={onClickBathroomTub}
            onClickToiletBooth={onClickBathroomBooth}
          />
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
      <RoomDecorExtras3D activeRoom={activeRoom} roomDecor={roomDecor} interactive={canInteractProps} onClickKitchenStand={onClickKitchenFridge} />
    </group>
  );
}

