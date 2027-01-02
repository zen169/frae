import { useEffect, useMemo } from 'react';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import type { ActiveRoom, EquippedDecorByRoom, ToiletPhase } from '../../types/game';
import type { BedBounceState } from '../../utils/bedBounce';
import { getEquippedFurniture, getEquippedSurface } from '../../utils/catalogLoaders';
import type { ManilaSkyState } from '../../utils/manilaSky';
import { createBacksplashTexture } from '../../utils/roomTextures';
import { BathroomProps3D } from './BathroomProps3D';
import { BedroomProps3D } from './BedroomProps3D';
import { Fridge3D } from './Fridge3D';
import { OptionalGlbSlot } from './OptionalGlbSlot';
import { Radio3D } from './Radio3D';
import { SmoothHoverGroup } from './SmoothHoverGroup';

interface RoomProps3DProps {
  activeRoom: ActiveRoom;
  isSleeping: boolean;
  sky?: ManilaSkyState;
  isWardrobe: boolean;
  isDecorate: boolean;
  isFoodStore: boolean;
  isBath: boolean;
  hasToRinse: boolean;
  soundMuted: boolean;
  showerXLocalRef: React.MutableRefObject<number>;
  isSprayingRef: React.MutableRefObject<boolean>;
  isDraggingBathControlRef: React.MutableRefObject<boolean>;
  bedBounceRef?: React.MutableRefObject<BedBounceState>;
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
  activeRoom, isSleeping, sky, isWardrobe, isDecorate, isFoodStore, isBath, hasToRinse, soundMuted,
  showerXLocalRef, isSprayingRef, isDraggingBathControlRef, bedBounceRef, toiletPhase, equippedDecorByRoom,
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

  const kc = PET_LAYOUT_CONFIG.kitchenProps.counter;
  const kcTopH = 0.07;
  const kcBaseH = kc.height - kcTopH;

  return (
    <group name="RoomProps3D">
      {backTex && (
        <mesh position={[0, 1.2, -2.11]}>
          <planeGeometry args={[5.4, 0.72]} />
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

          {/* Customizable food & water bowls positioned cleanly beside Freya on the floor */}
          <group position={PET_LAYOUT_CONFIG.kitchenProps.bowls.position}>
            <OptionalGlbSlot
              glbPath={bowlsDecor?.glbPath}
              label="CustomBowls"
              scale={bowlsDecor?.glbScale}
              offset={bowlsDecor?.glbOffset}
              rotationY={bowlsDecor?.glbRotationY}
              fallback={(
                <>
                  <mesh position={[-0.1, 0.06, 0.19]}><cylinderGeometry args={[0.17, 0.2, 0.12, 18]} /><meshStandardMaterial color={bowlsDecor?.color ?? '#F07D62'} roughness={0.38} /></mesh>
                  <mesh position={[-0.1, 0.105, 0.19]} scale={[1, 0.45, 1]}><sphereGeometry args={[0.128, 12, 8]} /><meshStandardMaterial color="#9A6136" roughness={0.85} /></mesh>
                  <mesh position={[0.06, 0.06, -0.21]}><cylinderGeometry args={[0.17, 0.2, 0.12, 18]} /><meshStandardMaterial color={bowlsDecor?.accentColor ?? '#68B2E8'} roughness={0.38} /></mesh>
                  <mesh position={[0.06, 0.105, -0.21]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.145, 16]} /><meshStandardMaterial color="#AEE4FF" roughness={0.12} metalness={0.1} /></mesh>
                </>
              )}
            />
          </group>

          {/* Customizable Kitchen Counter Table (~1.0m realistic height, wider top) */}
          <SmoothHoverGroup name="KitchenCounter3D" position={kc.position} interactive={canInteractProps} onClick={onClickKitchenFridge}>
            <OptionalGlbSlot
              glbPath={tableDecor?.glbPath}
              label="CustomKitchenTable"
              scale={tableDecor?.glbScale}
              offset={tableDecor?.glbOffset}
              rotationY={tableDecor?.glbRotationY}
              fallback={(
                <>
                  <mesh position={[0, kcBaseH / 2, 0]}><boxGeometry args={[kc.width, kcBaseH, kc.depth]} /><meshStandardMaterial color={tableDecor?.color ?? '#EBD2B4'} roughness={0.72} /></mesh>
                  {[-kc.width * 0.24, kc.width * 0.24].map((px) => (
                    <group key={px}>
                      <mesh position={[px, kcBaseH * 0.48, kc.depth / 2 + 0.01]}><boxGeometry args={[kc.width * 0.4, kcBaseH * 0.72, 0.018]} /><meshStandardMaterial color={tableDecor?.trimColor ?? '#D0B08A'} roughness={0.74} /></mesh>
                      <mesh position={[px > 0 ? px - kc.width * 0.13 : px + kc.width * 0.13, kcBaseH * 0.56, kc.depth / 2 + 0.032]}><sphereGeometry args={[0.024, 10, 8]} /><meshStandardMaterial color="#F5C451" metalness={0.72} roughness={0.24} /></mesh>
                    </group>
                  ))}
                  <mesh position={[0, kc.height - kcTopH / 2, 0.02]}><boxGeometry args={[kc.width + 0.08, kcTopH, kc.depth + 0.06]} /><meshStandardMaterial color={tableDecor?.accentColor ?? '#FFFDF7'} roughness={0.4} /></mesh>
                  <mesh position={[-0.24, kc.height + 0.09, 0.05]}><cylinderGeometry args={[0.075, 0.07, 0.18, 12]} /><meshStandardMaterial color="#F4A261" roughness={0.35} /></mesh>
                  <mesh position={[0.2, kc.height + 0.13, -0.05]}><cylinderGeometry args={[0.095, 0.095, 0.26, 12]} /><meshStandardMaterial color="#83C59B" roughness={0.42} /></mesh>
                </>
              )}
            />
          </SmoothHoverGroup>
        </>
      )}

      {activeRoom === 'toilet' && (
        <BathroomProps3D
          interactive={canInteractProps}
          isBath={isBath}
          hasToRinse={hasToRinse}
          soundMuted={soundMuted}
          bathtubDecor={bathtubDecor}
          toiletDecor={toiletDecor}
          showerDecor={showerDecor}
          wallDef={bathWallDef}
          sky={sky}
          showerXLocalRef={showerXLocalRef}
          isSprayingRef={isSprayingRef}
          isDraggingBathControlRef={isDraggingBathControlRef}
          toiletPhase={toiletPhase}
          onClickBathtub={onClickBathroomTub}
          onClickToiletBooth={onClickBathroomBooth}
        />
      )}

      {activeRoom === 'bedroom' && (
        <BedroomProps3D
          isSleeping={isSleeping}
          isWardrobe={isWardrobe}
          isDecorate={isDecorate}
          cabinetDecor={cabinetDecor}
          lampDecor={lampDecor}
          bedDecor={bedDecor}
          bedBounceRef={bedBounceRef}
          onClickBed={onClickBedroomBed}
          onClickLamp={onClickBedroomLamp}
          onClickCabinet={onClickBedroomCabinet}
        />
      )}
    </group>
  );
}
