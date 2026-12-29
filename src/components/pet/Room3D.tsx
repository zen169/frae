import { useEffect, useMemo, useState } from 'react';
import { RoundedBox } from '@react-three/drei';
import type { Object3D } from 'three';
import { BATHROOM_CONFIG } from '../../config/bathroomConfig';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { ActiveRoom, EquippedDecorByRoom } from '../../types/game';
import { disposeRoomScene, loadOptionalRoomGlb } from '../../utils/loadOptionalRoomGlb';
import { createFloorTexture } from '../../utils/roomTextures';
import { RoomWindowAndArt } from './RoomWindowAndArt';

interface Room3DProps {
  activeRoom: ActiveRoom;
  isSleeping: boolean;
  equippedDecorByRoom: EquippedDecorByRoom;
  onFloorClick?: () => void;
}

const BACK_W = 5.8, BACK_Z = -2.15, WALL_H = 6.2, WING_W = 7.2;
const WING_ANGLE = (55 * Math.PI) / 180;
const WING_CX = BACK_W / 2 + (WING_W / 2) * Math.cos(WING_ANGLE);
const WING_CZ = BACK_Z + (WING_W / 2) * Math.sin(WING_ANGLE);

function WallPanel({
  width, position, rotationY, wall, wainscot, trim, baseboard, showTrim = true
}: {
  width: number; position: [number, number, number]; rotationY: number;
  wall: string; wainscot: string; trim: string; baseboard: string; showTrim?: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, WALL_H / 2, 0]}><planeGeometry args={[width, WALL_H]} /><meshStandardMaterial color={wall} roughness={0.92} metalness={0} /></mesh>
      {showTrim && (
        <>
          <mesh position={[0, 0.5, 0.01]}><planeGeometry args={[width, 1.0]} /><meshStandardMaterial color={wainscot} roughness={0.86} metalness={0} /></mesh>
          <mesh position={[0, 1.02, 0.025]}><boxGeometry args={[width, 0.065, 0.05]} /><meshStandardMaterial color={trim} roughness={0.75} metalness={0} /></mesh>
          <mesh position={[0, 0.065, 0.025]}><boxGeometry args={[width, 0.13, 0.048]} /><meshStandardMaterial color={baseboard} roughness={0.75} metalness={0} /></mesh>
        </>
      )}
    </group>
  );
}

/**
 * Cozy 3D room shell with safe optional Blender `/models/room_*.glb` auto-loading.
 * Falls back silently to the built-in 3-wall room, window, framed art, & rug when missing.
 */
export function Room3D({ activeRoom, isSleeping, equippedDecorByRoom, onFloorClick }: Room3DProps) {
  const pal = THEME_CONFIG.rooms3D[activeRoom === 'bedroom' ? (isSleeping ? 'bedroom' : 'bedroomLit') : activeRoom];
  const roomDecor = equippedDecorByRoom[activeRoom] ?? {};
  const houseWindow = equippedDecorByRoom.house?.windowTheme ?? null;
  const isNight = isSleeping || houseWindow === 'window_starry';
  const isSunset = !isNight && houseWindow === 'window_sunset';
  const isBedroom = activeRoom === 'bedroom';
  const skyColor = isNight ? '#192042' : isSunset ? '#FF9D72' : pal.skyTop;
  const horizonColor = isNight ? '#344173' : isSunset ? '#FFD7A3' : pal.skyBottom;

  const floorTex = useMemo(
    () => createFloorTexture(pal.floorA, pal.floorB, pal.floorLine, activeRoom === 'toilet'),
    [pal.floorA, pal.floorB, pal.floorLine, activeRoom]
  );
  useEffect(() => () => floorTex.dispose(), [floorTex]);

  const [customRoom, setCustomRoom] = useState<{ room: ActiveRoom; scene: Object3D } | null>(null);
  useEffect(() => {
    let alive = true;
    let loaded: Object3D | null = null;
    void loadOptionalRoomGlb(activeRoom).then((scene) => {
      if (!alive) { if (scene) disposeRoomScene(scene); return; }
      loaded = scene;
      setCustomRoom(scene ? { room: activeRoom, scene } : null);
    });
    return () => { alive = false; if (loaded) disposeRoomScene(loaded); };
  }, [activeRoom]);

  const activeCustomScene = customRoom?.room === activeRoom ? customRoom.scene : null;
  if (activeCustomScene) {
    return (
      <group
        name={`Room3D_Custom_${activeRoom}`}
        onClick={(e) => { if (onFloorClick && e.delta <= 8) { e.stopPropagation(); onFloorClick(); } }}
      >
        <primitive object={activeCustomScene} />
      </group>
    );
  }

  const rugId = roomDecor.rug ?? null;
  const [rugOuter, rugMid, rugInner] =
    rugId === 'rug_heart' ? ['#F4A9B8', '#FFF2F5', '#E8738E']
    : rugId === 'rug_mint' ? ['#76AF83', '#EAF7EE', '#4F8B62']
    : rugId === 'kitchen_rug_check' ? ['#DF7A68', '#FFF2E6', '#BE5A47']
    : rugId === 'toilet_mat_cloud' ? ['#88CCD9', '#F5FCFD', '#55A9BA']
    : rugId === 'bedroom_rug_cloud' ? ['#A68CE0', '#F3EEFF', '#7C60B8']
    : [pal.rugOuter, pal.rugMid, pal.rugInner];

  const isSpaLights = roomDecor.lights === 'toilet_lights_spa';
  const isStarLights = roomDecor.lights === 'bedroom_lights_stars';

  return (
    <group name="Room3D">
      <mesh
        position={[0, 0, 2.2]}
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={(e) => { if (onFloorClick && e.delta <= 8) { e.stopPropagation(); onFloorClick(); } }}
      >
        <planeGeometry args={[20, 16]} />
        <meshStandardMaterial map={floorTex} roughness={activeRoom === 'toilet' ? 0.24 : 0.78} metalness={activeRoom === 'toilet' ? 0.08 : 0.02} />
      </mesh>

      <WallPanel width={BACK_W} position={[0, 0, BACK_Z]} rotationY={0} wall={pal.wall} wainscot={pal.wainscot} trim={pal.trim} baseboard={pal.baseboard} showTrim={activeRoom !== 'toilet'} />
      <WallPanel width={WING_W} position={[-WING_CX, 0, WING_CZ]} rotationY={WING_ANGLE} wall={pal.wall} wainscot={pal.wainscot} trim={pal.trim} baseboard={pal.baseboard} />
      <WallPanel width={WING_W} position={[WING_CX, 0, WING_CZ]} rotationY={-WING_ANGLE} wall={pal.wall} wainscot={pal.wainscot} trim={pal.trim} baseboard={pal.baseboard} />

      {[-BACK_W / 2, BACK_W / 2].map((cx) => (
        <mesh key={cx} position={[cx, WALL_H / 2, BACK_Z + 0.02]}><boxGeometry args={[0.1, WALL_H, 0.08]} /><meshStandardMaterial color={pal.trim} roughness={0.8} /></mesh>
      ))}
      {activeRoom !== 'toilet' && [-1.95, -0.65, 0.65, 1.95].map((px) => (
        <mesh key={px} position={[px, 0.52, BACK_Z + 0.022]}><boxGeometry args={[0.92, 0.62, 0.015]} /><meshStandardMaterial color={pal.wall} roughness={0.9} transparent opacity={0.32} /></mesh>
      ))}

      {activeRoom !== 'toilet' && (
        <RoomWindowAndArt
          backZ={BACK_Z} isNight={isNight} isSunset={isSunset} skyColor={skyColor} horizonColor={horizonColor}
          trimColor={pal.trim} curtainColor={pal.curtain} showFairyLights={Boolean(roomDecor.lights)}
          lightsColor={isSpaLights ? '#D8FAFF' : isStarLights ? '#FFF5C2' : '#FFF4B8'}
          lightsGlowColor={isSpaLights ? '#7EDCF5' : isStarLights ? '#FFE180' : '#FFD86B'}
          windowX={isBedroom ? PET_LAYOUT_CONFIG.bedroomProps.windowX : undefined}
          artX={isBedroom ? PET_LAYOUT_CONFIG.bedroomProps.artX : undefined}
        />
      )}

      {activeRoom === 'toilet' ? (
        <group position={BATHROOM_CONFIG.props.bathMat.position}>
          <RoundedBox args={[BATHROOM_CONFIG.props.bathMat.width, 0.03, BATHROOM_CONFIG.props.bathMat.depth]} radius={0.015} smoothness={2}>
            <meshStandardMaterial color={rugId === 'toilet_mat_cloud' ? '#88CCD9' : rugOuter} roughness={0.94} />
          </RoundedBox>
          <RoundedBox args={[BATHROOM_CONFIG.props.bathMat.width - 0.14, 0.034, BATHROOM_CONFIG.props.bathMat.depth - 0.14]} radius={0.015} smoothness={2} position={[0, 0.002, 0]}>
            <meshStandardMaterial color={rugId === 'toilet_mat_cloud' ? '#F5FCFD' : rugMid} roughness={0.96} />
          </RoundedBox>
        </group>
      ) : (
        <group position={[0, 0.011, 0.12]} scale={[1.18, 1, 0.78]}>
          <mesh><cylinderGeometry args={[1.08, 1.08, 0.014, 40]} /><meshStandardMaterial color={rugOuter} roughness={0.95} /></mesh>
          <mesh position={[0, 0.004, 0]}><cylinderGeometry args={[0.84, 0.84, 0.014, 36]} /><meshStandardMaterial color={rugMid} roughness={0.95} /></mesh>
          <mesh position={[0, 0.008, 0]}><cylinderGeometry args={[0.56, 0.56, 0.014, 32]} /><meshStandardMaterial color={rugInner} roughness={0.95} /></mesh>
          <mesh position={[0, 0.012, 0]}><cylinderGeometry args={[0.36, 0.36, 0.014, 28]} /><meshStandardMaterial color={rugMid} roughness={0.95} /></mesh>
        </group>
      )}
    </group>
  );
}
