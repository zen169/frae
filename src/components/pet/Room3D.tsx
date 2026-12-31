import { useEffect, useMemo, useState } from 'react';
import { RoundedBox } from '@react-three/drei';
import { Color, PlaneGeometry, type Object3D, type Texture } from 'three';
import { BATHROOM_CONFIG } from '../../config/bathroomConfig';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { ActiveRoom, EquippedDecorByRoom } from '../../types/game';
import { getEquippedFurniture, getEquippedSurface } from '../../utils/catalogLoaders';
import { loadOptionalTexture } from '../../utils/customAssetLoader';
import { disposeRoomScene, loadOptionalRoomGlb } from '../../utils/loadOptionalRoomGlb';
import type { ManilaSkyState } from '../../utils/manilaSky';
import { OptionalGlbSlot } from './OptionalGlbSlot';
import { RoomWindowAndArt } from './RoomWindowAndArt';

interface Room3DProps {
  activeRoom: ActiveRoom;
  isSleeping: boolean;
  sky: ManilaSkyState;
  equippedDecorByRoom: EquippedDecorByRoom;
  curtainsClosed?: boolean;
  curtainsInteractive?: boolean;
  onToggleCurtains?: () => void;
  onFloorClick?: () => void;
}

const BACK_W = 5.8, BACK_Z = -2.15, WALL_H = 6.2, WING_W = 7.2;
const WING_ANGLE = (55 * Math.PI) / 180;
const WING_CX = BACK_W / 2 + (WING_W / 2) * Math.cos(WING_ANGLE);
const WING_CZ = BACK_Z + (WING_W / 2) * Math.sin(WING_ANGLE);
const SLEEP_WALL_DIM = new Color('#5B608A');
const SLEEP_FLOOR_DIM = new Color('#705B52');
const WHITE = new Color('#FFFFFF');

function multiplyHex(hex: string | undefined, factor: Color | null): string {
  const col = new Color(hex ?? '#FFFFFF');
  if (factor) col.multiply(factor);
  return `#${col.getHexString()}`;
}

function createSubWallGeo(totalW: number, totalH: number, x0: number, x1: number, y0: number, y1: number): PlaneGeometry {
  const geo = new PlaneGeometry(x1 - x0, y1 - y0);
  const uv = geo.attributes.uv;
  const u0 = (x0 + totalW / 2) / totalW, u1 = (x1 + totalW / 2) / totalW;
  const v0 = y0 / totalH, v1 = y1 / totalH;
  // Standard PlaneGeometry vertex UV order: (0,1), (1,1), (0,0), (1,0)
  uv.setXY(0, u0, v1); uv.setXY(1, u1, v1); uv.setXY(2, u0, v0); uv.setXY(3, u1, v0);
  uv.needsUpdate = true;
  return geo;
}

function HouseBackWallWithWindow({
  map, color, roughness, metalness, baseboard
}: {
  map: Texture | null; color: string; roughness: number; metalness: number; baseboard: string;
}) {
  const win = PET_LAYOUT_CONFIG.houseProps.window;
  const x0 = win.centerX - win.width / 2;
  const x1 = win.centerX + win.width / 2;
  const y0 = win.bottomY;
  const y1 = win.bottomY + win.height;
  const halfW = BACK_W / 2;
  const geos = useMemo(() => ({
    left: createSubWallGeo(BACK_W, WALL_H, -halfW, x0, 0, WALL_H),
    right: createSubWallGeo(BACK_W, WALL_H, x1, halfW, 0, WALL_H),
    bottom: createSubWallGeo(BACK_W, WALL_H, x0, x1, 0, y0),
    top: createSubWallGeo(BACK_W, WALL_H, x0, x1, y1, WALL_H)
  }), [halfW, x0, x1, y0, y1]);
  useEffect(() => () => { geos.left.dispose(); geos.right.dispose(); geos.bottom.dispose(); geos.top.dispose(); }, [geos]);

  const mapKey = map ? map.uuid : 'nomap';
  return (
    <group position={[0, 0, BACK_Z]}>
      <mesh geometry={geos.left} position={[(-halfW + x0) / 2, WALL_H / 2, 0]}>
        <meshStandardMaterial key={`hl_${mapKey}`} map={map ?? undefined} color={color} roughness={roughness} metalness={metalness} />
      </mesh>
      <mesh geometry={geos.right} position={[(x1 + halfW) / 2, WALL_H / 2, 0]}>
        <meshStandardMaterial key={`hr_${mapKey}`} map={map ?? undefined} color={color} roughness={roughness} metalness={metalness} />
      </mesh>
      <mesh geometry={geos.bottom} position={[win.centerX, y0 / 2, 0]}>
        <meshStandardMaterial key={`hb_${mapKey}`} map={map ?? undefined} color={color} roughness={roughness} metalness={metalness} />
      </mesh>
      <mesh geometry={geos.top} position={[win.centerX, (y1 + WALL_H) / 2, 0]}>
        <meshStandardMaterial key={`ht_${mapKey}`} map={map ?? undefined} color={color} roughness={roughness} metalness={metalness} />
      </mesh>
      <mesh position={[0, 0.055, 0.025]}>
        <boxGeometry args={[BACK_W, 0.11, 0.044]} />
        <meshStandardMaterial color={baseboard} roughness={0.75} metalness={0} />
      </mesh>
    </group>
  );
}

function BathBackWallWithDoorway({
  map, color, roughness, metalness, baseboard
}: {
  map: Texture | null; color: string; roughness: number; metalness: number; baseboard: string;
}) {
  const dw = BATHROOM_CONFIG.props.toiletDoorway;
  const leftX = dw.centerX - dw.width / 2;
  const rightX = dw.centerX + dw.width / 2;
  const halfW = BACK_W / 2;
  const geos = useMemo(() => ({
    left: createSubWallGeo(BACK_W, WALL_H, -halfW, leftX, 0, WALL_H),
    right: createSubWallGeo(BACK_W, WALL_H, rightX, halfW, 0, WALL_H),
    top: createSubWallGeo(BACK_W, WALL_H, leftX, rightX, dw.height, WALL_H)
  }), [dw.height, halfW, leftX, rightX]);
  useEffect(() => () => { geos.left.dispose(); geos.right.dispose(); geos.top.dispose(); }, [geos]);

  const mapKey = map ? map.uuid : 'nomap';
  return (
    <group position={[0, 0, BACK_Z]}>
      <mesh geometry={geos.left} position={[(-halfW + leftX) / 2, WALL_H / 2, 0]}>
        <meshStandardMaterial key={`l_${mapKey}`} map={map ?? undefined} color={color} roughness={roughness} metalness={metalness} />
      </mesh>
      <mesh geometry={geos.right} position={[(rightX + halfW) / 2, WALL_H / 2, 0]}>
        <meshStandardMaterial key={`r_${mapKey}`} map={map ?? undefined} color={color} roughness={roughness} metalness={metalness} />
      </mesh>
      <mesh geometry={geos.top} position={[dw.centerX, (dw.height + WALL_H) / 2, 0]}>
        <meshStandardMaterial key={`t_${mapKey}`} map={map ?? undefined} color={color} roughness={roughness} metalness={metalness} />
      </mesh>
      {/* Baseboards stop neatly at the doorway jambs */}
      <mesh position={[(-halfW + leftX) / 2, 0.055, 0.025]}>
        <boxGeometry args={[leftX + halfW, 0.11, 0.044]} />
        <meshStandardMaterial color={baseboard} roughness={0.75} metalness={0} />
      </mesh>
      <mesh position={[(rightX + halfW) / 2, 0.055, 0.025]}>
        <boxGeometry args={[halfW - rightX, 0.11, 0.044]} />
        <meshStandardMaterial color={baseboard} roughness={0.75} metalness={0} />
      </mesh>
    </group>
  );
}

function WallPanel({
  width, position, rotationY, map, color, roughness, metalness, baseboard
}: {
  width: number; position: [number, number, number]; rotationY: number;
  map: Texture | null; color: string; roughness: number; metalness: number; baseboard: string;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, WALL_H / 2, 0]}>
        <planeGeometry args={[width, WALL_H]} />
        <meshStandardMaterial key={map ? map.uuid : 'nomap'} map={map ?? undefined} color={color} roughness={roughness} metalness={metalness} />
      </mesh>
      <mesh position={[0, 0.055, 0.025]}>
        <boxGeometry args={[width, 0.11, 0.044]} />
        <meshStandardMaterial color={baseboard} roughness={0.75} metalness={0} />
      </mesh>
    </group>
  );
}

/**
 * Cozy 3D room shell with JSON-driven wallpaper/floor seamless textures,
 * real-time Asia/Manila window (Living Room ONLY), and optional `.glb` overrides.
 */
export function Room3D({
  activeRoom, isSleeping, sky, equippedDecorByRoom,
  curtainsClosed = false, curtainsInteractive = false, onToggleCurtains, onFloorClick
}: Room3DProps) {
  const isBedroomSleep = activeRoom === 'bedroom' && isSleeping;
  const pal = THEME_CONFIG.rooms3D[activeRoom === 'bedroom' ? (isSleeping ? 'bedroom' : 'bedroomLit') : activeRoom];
  const hasWindow = activeRoom === 'house';

  const wallDef = getEquippedSurface(activeRoom, 'wallpaper', equippedDecorByRoom);
  const floorDef = getEquippedSurface(activeRoom, 'floor', equippedDecorByRoom);
  const rugDef = activeRoom !== 'bedroom' ? getEquippedFurniture(activeRoom, 'rug', equippedDecorByRoom) : null;
  const curtainDef = activeRoom === 'house' ? getEquippedFurniture('house', 'curtain', equippedDecorByRoom) : null;

  const [wallTex, setWallTex] = useState<Texture | null>(null);
  const [floorTex, setFloorTex] = useState<Texture | null>(null);

  useEffect(() => {
    let alive = true;
    let cur: Texture | null = null;
    if (!wallDef?.texturePath) { setWallTex(null); return; }
    void loadOptionalTexture(wallDef.texturePath, wallDef.repeat).then((tex) => {
      if (!alive) { tex?.dispose(); return; }
      cur = tex;
      setWallTex(tex);
    });
    return () => { alive = false; cur?.dispose(); };
  }, [wallDef?.texturePath, wallDef?.repeat?.[0], wallDef?.repeat?.[1]]);

  useEffect(() => {
    let alive = true;
    let cur: Texture | null = null;
    if (!floorDef?.texturePath) { setFloorTex(null); return; }
    void loadOptionalTexture(floorDef.texturePath, floorDef.repeat).then((tex) => {
      if (!alive) { tex?.dispose(); return; }
      cur = tex;
      setFloorTex(tex);
    });
    return () => { alive = false; cur?.dispose(); };
  }, [floorDef?.texturePath, floorDef?.repeat?.[0], floorDef?.repeat?.[1]]);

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

  const wallTint = multiplyHex(wallDef?.tint ?? pal.wall, isBedroomSleep ? SLEEP_WALL_DIM : null);
  const floorTint = multiplyHex(floorDef?.tint ?? `#${WHITE.getHexString()}`, isBedroomSleep ? SLEEP_FLOOR_DIM : null);
  const wallRoughness = wallDef?.roughness ?? 0.9;
  const wallMetalness = wallDef?.metalness ?? 0;
  const floorRoughness = floorDef?.roughness ?? (activeRoom === 'toilet' ? 0.26 : 0.74);
  const floorMetalness = floorDef?.metalness ?? (activeRoom === 'toilet' ? 0.05 : 0.02);

  const rugOuter = rugDef?.color ?? pal.rugOuter;
  const rugMid = rugDef?.accentColor ?? pal.rugMid;
  const rugInner = rugDef?.trimColor ?? pal.rugInner;

  const builtInRug = activeRoom === 'toilet' ? (
    <group position={BATHROOM_CONFIG.props.bathMat.position}>
      <RoundedBox args={[BATHROOM_CONFIG.props.bathMat.width, 0.03, BATHROOM_CONFIG.props.bathMat.depth]} radius={0.015} smoothness={2}>
        <meshStandardMaterial color={rugOuter} roughness={0.94} />
      </RoundedBox>
      <RoundedBox args={[BATHROOM_CONFIG.props.bathMat.width - 0.14, 0.034, BATHROOM_CONFIG.props.bathMat.depth - 0.14]} radius={0.015} smoothness={2} position={[0, 0.002, 0]}>
        <meshStandardMaterial color={rugMid} roughness={0.96} />
      </RoundedBox>
    </group>
  ) : (
    <group position={[0, 0.011, 0.12]} scale={[1.18, 1, 0.78]}>
      <mesh><cylinderGeometry args={[1.08, 1.08, 0.014, 40]} /><meshStandardMaterial color={rugOuter} roughness={0.95} /></mesh>
      <mesh position={[0, 0.004, 0]}><cylinderGeometry args={[0.84, 0.84, 0.014, 36]} /><meshStandardMaterial color={rugMid} roughness={0.95} /></mesh>
      <mesh position={[0, 0.008, 0]}><cylinderGeometry args={[0.56, 0.56, 0.014, 32]} /><meshStandardMaterial color={rugInner} roughness={0.95} /></mesh>
      <mesh position={[0, 0.012, 0]}><cylinderGeometry args={[0.36, 0.36, 0.014, 28]} /><meshStandardMaterial color={rugMid} roughness={0.95} /></mesh>
    </group>
  );

  return (
    <group name="Room3D">
      <mesh
        position={[0, 0, 2.2]}
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={(e) => { if (onFloorClick && e.delta <= 8) { e.stopPropagation(); onFloorClick(); } }}
      >
        <planeGeometry args={[20, 16]} />
        <meshStandardMaterial key={floorTex ? floorTex.uuid : 'nofloor'} map={floorTex ?? undefined} color={floorTint} roughness={floorRoughness} metalness={floorMetalness} />
      </mesh>

      {activeRoom === 'toilet' ? (
        <BathBackWallWithDoorway map={wallTex} color={wallTint} roughness={wallRoughness} metalness={wallMetalness} baseboard={pal.baseboard} />
      ) : activeRoom === 'house' ? (
        <HouseBackWallWithWindow map={wallTex} color={wallTint} roughness={wallRoughness} metalness={wallMetalness} baseboard={pal.baseboard} />
      ) : (
        <WallPanel width={BACK_W} position={[0, 0, BACK_Z]} rotationY={0} map={wallTex} color={wallTint} roughness={wallRoughness} metalness={wallMetalness} baseboard={pal.baseboard} />
      )}
      <WallPanel width={WING_W} position={[-WING_CX, 0, WING_CZ]} rotationY={WING_ANGLE} map={wallTex} color={wallTint} roughness={wallRoughness} metalness={wallMetalness} baseboard={pal.baseboard} />
      <WallPanel width={WING_W} position={[WING_CX, 0, WING_CZ]} rotationY={-WING_ANGLE} map={wallTex} color={wallTint} roughness={wallRoughness} metalness={wallMetalness} baseboard={pal.baseboard} />

      {[-BACK_W / 2, BACK_W / 2].map((cx) => (
        <mesh key={cx} position={[cx, WALL_H / 2, BACK_Z + 0.02]}>
          <boxGeometry args={[0.1, WALL_H, 0.08]} />
          <meshStandardMaterial color={pal.trim} roughness={0.8} />
        </mesh>
      ))}

      {hasWindow && (
        <RoomWindowAndArt
          backZ={BACK_Z}
          sky={sky}
          trimColor={pal.trim}
          curtainColor={pal.curtain}
          curtainDecor={curtainDef}
          curtainsClosed={curtainsClosed}
          interactive={curtainsInteractive}
          onToggleCurtains={onToggleCurtains}
        />
      )}

      <OptionalGlbSlot
        glbPath={rugDef?.glbPath}
        label={`CustomRug_${activeRoom}`}
        scale={rugDef?.glbScale}
        offset={rugDef?.glbOffset}
        rotationY={rugDef?.glbRotationY}
        fallback={builtInRug}
      />
    </group>
  );
}
