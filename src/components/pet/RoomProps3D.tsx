import { useEffect, useMemo } from 'react';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import type { ActiveRoom, EquippedDecorByRoom, ToiletPhase } from '../../types/game';
import { getEquippedFurniture, getEquippedSurface } from '../../utils/catalogLoaders';
import { createBacksplashTexture } from '../../utils/roomTextures';
import { BathroomAlcoves3D } from './BathroomAlcoves3D';
import { BathroomProps3D } from './BathroomProps3D';
import { BedroomProps3D } from './BedroomProps3D';
import { Fridge3D } from './Fridge3D';
import { OptionalGlbSlot } from './OptionalGlbSlot';
import { Radio3D } from './Radio3D';
import { SmoothHoverGroup } from './SmoothHoverGroup';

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
  isPlayingMusic: boolean;
  isSpotifyActive: boolean;
  onClickHouseRadio: () => void;
  onClickKitchenFridge: () => void;
  onClickBathroomTub: () => void;
  onClickBathroomBooth: () => void;
  onClickBedroomBed: () => void;
  onClickBedroomLamp: () => void;
  onClickBedroomCabinet: () => void;
}

/**
 * Room-specific JSON-customizable 3D furniture clusters (`house`, `kitchen`, `toilet`, `bedroom`).
 * Every interactive slot keeps custom `.glb` replacements inside its click/hover/drag handler!
 */
export function RoomProps3D({
  activeRoom, isSleeping, isWardrobe, isDecorate, isFoodStore, isBath, hasToRinse, soundMuted,
  showerXLocalRef, isSprayingRef, isDraggingBathControlRef, toiletPhase, equippedDecorByRoom,
  isPlayingMusic, isSpotifyActive, onClickHouseRadio,
  onClickKitchenFridge, onClickBathroomTub, onClickBathroomBooth, onClickBedroomBed, onClickBedroomLamp, onClickBedroomCabinet
}: RoomProps3DProps) {
  const canInteractProps = !isDecorate && !isWardrobe && !isFoodStore;
  const backTex = useMemo(
    () => (activeRoom === 'kitchen' ? createBacksplashTexture('#FFF4E2', '#F3DEC0', '#D7B994') : null),
    [activeRoom]
  );
  useEffect(() => () => backTex?.dispose(), [backTex]);

  const radioDecor = activeRoom === 'house' ? getEquippedFurniture('house', 'radio', equippedDecorByRoom) : null;
  const fridgeDecor = activeRoom === 'kitchen' ? getEquippedFurniture('kitchen', 'fridge', equippedDecorByRoom) : null;
  const tableDecor = activeRoom === 'kitchen' ? getEquippedFurniture('kitchen', 'table', equippedDecorByRoom) : null;
  const bowlsDecor = activeRoom === 'kitchen' ? getEquippedFurniture('kitchen', 'bowls', equippedDecorByRoom) : null;
  const bathtubDecor = activeRoom === 'toilet' ? getEquippedFurniture('toilet', 'bathtub', equippedDecorByRoom) : null;
  const toiletDecor = activeRoom === 'toilet' ? getEquippedFurniture('toilet', 'toilet', equippedDecorByRoom) : null;
  const showerDecor = activeRoom === 'toilet' ? getEquippedFurniture('toilet', 'shower', equippedDecorByRoom) : null;
  const bathWallDef = activeRoom === 'toilet' ? getEquippedSurface('toilet', 'wallpaper', equippedDecorByRoom) : null;
  const cabinetDecor = activeRoom === 'bedroom' ? getEquippedFurniture('bedroom', 'cabinet', equippedDecorByRoom) : null;
  const lampDecor = activeRoom === 'bedroom' ? getEquippedFurniture('bedroom', 'lamp', equippedDecorByRoom) : null;
  const bedDecor = activeRoom === 'bedroom' ? getEquippedFurniture('bedroom', 'bed', equippedDecorByRoom) : null;

  return (
    <group name="RoomProps3D">
      {backTex && (
        <mesh position={[0, 1.06, -2.11]}>
          <planeGeometry args={[5.4, 0.62]} />
          <meshStandardMaterial map={backTex} roughness={0.6} />
        </mesh>
      )}

      {activeRoom === 'house' && (
        <>
          <Radio3D
            interactive={canInteractProps}
            isPlayingMusic={isPlayingMusic}
            isSpotifyActive={isSpotifyActive}
            isSleeping={isSleeping}
            decor={radioDecor}
            onClick={onClickHouseRadio}
          />
          <group position={[1.02, 0, -1.28]}>
            <mesh position={[0, 0.34, 0]}><cylinderGeometry args={[0.26, 0.26, 0.06, 20]} /><meshStandardMaterial color="#D9A875" roughness={0.68} /></mesh>
            {[[-0.14, 0.17, -0.14], [0.14, 0.17, -0.14], [-0.14, 0.17, 0.14], [0.14, 0.17, 0.14]].map(([lx, ly, lz], i) => (
              <mesh key={i} position={[lx, ly, lz]}><cylinderGeometry args={[0.028, 0.022, 0.34, 8]} /><meshStandardMaterial color="#B5804E" roughness={0.76} /></mesh>
            ))}
            <mesh position={[0, 0.4, 0]} rotation={[0.15, -0.35, 0]}><boxGeometry args={[0.22, 0.055, 0.13]} /><meshStandardMaterial color="#8B79D9" roughness={0.42} /></mesh>
            <mesh position={[0.14, 0.425, 0.06]}><sphereGeometry args={[0.032, 10, 8]} /><meshStandardMaterial color="#F5C451" roughness={0.4} /></mesh>
          </group>
        </>
      )}

      {activeRoom === 'kitchen' && (
        <>
          <Fridge3D interactive={canInteractProps} decor={fridgeDecor} onClick={onClickKitchenFridge} />

          {/* Customizable food & water bowls */}
          <group position={[-0.78, 0, -0.82]}>
            <OptionalGlbSlot
              glbPath={bowlsDecor?.glbPath}
              label="CustomBowls"
              scale={bowlsDecor?.glbScale}
              offset={bowlsDecor?.glbOffset}
              rotationY={bowlsDecor?.glbRotationY}
              fallback={(
                <>
                  <mesh position={[0, 0.06, 0]}><cylinderGeometry args={[0.18, 0.21, 0.12, 18]} /><meshStandardMaterial color={bowlsDecor?.color ?? '#F07D62'} roughness={0.38} /></mesh>
                  <mesh position={[0, 0.105, 0]} scale={[1, 0.45, 1]}><sphereGeometry args={[0.135, 12, 8]} /><meshStandardMaterial color="#9A6136" roughness={0.85} /></mesh>
                  <mesh position={[0.42, 0.06, -0.04]}><cylinderGeometry args={[0.18, 0.21, 0.12, 18]} /><meshStandardMaterial color={bowlsDecor?.accentColor ?? '#68B2E8'} roughness={0.38} /></mesh>
                  <mesh position={[0.42, 0.105, -0.04]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.155, 16]} /><meshStandardMaterial color="#AEE4FF" roughness={0.12} metalness={0.1} /></mesh>
                </>
              )}
            />
          </group>

          {/* Customizable Kitchen Counter Table */}
          <SmoothHoverGroup name="KitchenCounter3D" position={PET_LAYOUT_CONFIG.kitchenProps.counter.position} interactive={canInteractProps} onClick={onClickKitchenFridge} scaleLift={1.016} emissiveIntensity={0.1}>
            <OptionalGlbSlot
              glbPath={tableDecor?.glbPath}
              label="CustomKitchenTable"
              scale={tableDecor?.glbScale}
              offset={tableDecor?.glbOffset}
              rotationY={tableDecor?.glbRotationY}
              fallback={(
                <>
                  <mesh position={[0, 0.42, 0]}><boxGeometry args={[0.88, 0.84, 0.56]} /><meshStandardMaterial color={tableDecor?.color ?? '#EBD2B4'} roughness={0.72} /></mesh>
                  <mesh position={[0, 0.86, 0.02]}><boxGeometry args={[0.96, 0.065, 0.62]} /><meshStandardMaterial color={tableDecor?.accentColor ?? '#FFFDF7'} roughness={0.4} /></mesh>
                  <mesh position={[-0.18, 0.96, 0.04]}><cylinderGeometry args={[0.065, 0.06, 0.14, 12]} /><meshStandardMaterial color="#F4A261" roughness={0.35} /></mesh>
                  <mesh position={[0.16, 1.0, -0.04]}><cylinderGeometry args={[0.085, 0.085, 0.22, 12]} /><meshStandardMaterial color="#83C59B" roughness={0.42} /></mesh>
                </>
              )}
            />
          </SmoothHoverGroup>
        </>
      )}

      {activeRoom === 'toilet' && (
        <>
          <BathroomAlcoves3D wallDef={bathWallDef} />
          <BathroomProps3D
            interactive={canInteractProps}
            isBath={isBath}
            hasToRinse={hasToRinse}
            soundMuted={soundMuted}
            bathtubDecor={bathtubDecor}
            toiletDecor={toiletDecor}
            showerDecor={showerDecor}
            wallDef={bathWallDef}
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
          cabinetDecor={cabinetDecor}
          lampDecor={lampDecor}
          bedDecor={bedDecor}
          onClickBed={onClickBedroomBed}
          onClickLamp={onClickBedroomLamp}
          onClickCabinet={onClickBedroomCabinet}
        />
      )}
    </group>
  );
}
