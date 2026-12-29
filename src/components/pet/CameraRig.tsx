import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3, type Mesh, type MeshBasicMaterial } from 'three';
import { BATHROOM_CONFIG } from '../../config/bathroomConfig';
import { DECORATE_CONFIG } from '../../config/decorateConfig';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import { WARDROBE_CONFIG } from '../../config/wardrobeConfig';
import type { ActiveRoom, ToiletPhase } from '../../types/game';
import { createSoftShadowTexture } from '../../utils/roomTextures';

export interface PetPoseState { x: number; y: number; z: number; baseY: number }
type FocusMode = 'room' | 'bath' | 'booth' | 'wardrobe' | 'bed' | 'decorate';
const CUT_MODES = new Set<FocusMode>(['bath', 'booth', 'bed', 'wardrobe']);
const ROOM_ORDER: readonly ActiveRoom[] = ['house', 'kitchen', 'toilet', 'bedroom'];

const [CAM_X, CAM_Y, CAM_Z] = PET_LAYOUT_CONFIG.camera.position;
const [LOOK_X, LOOK_Y, LOOK_Z] = PET_LAYOUT_CONFIG.camera.lookAt;
const ORBIT_RADIUS = Math.hypot(CAM_X - LOOK_X, CAM_Y - LOOK_Y, CAM_Z - LOOK_Z);
export const BASE_PITCH_RAD = Math.atan2(CAM_Y - LOOK_Y, Math.hypot(CAM_X - LOOK_X, CAM_Z - LOOK_Z));
const [DEC_X, DEC_Y, DEC_Z] = DECORATE_CONFIG.camera.position;
const [DEC_LX, DEC_LY, DEC_LZ] = DECORATE_CONFIG.camera.lookAt;
const DEC_RADIUS = Math.hypot(DEC_X - DEC_LX, DEC_Y - DEC_LY, DEC_Z - DEC_LZ);
const DEC_BASE_PITCH = Math.atan2(DEC_Y - DEC_LY, Math.hypot(DEC_X - DEC_LX, DEC_Z - DEC_LZ));
const TARGET_POS = new Vector3(), TARGET_LOOK = new Vector3(), CUR_LOOK = new Vector3(LOOK_X, LOOK_Y, LOOK_Z);

interface CameraOrbitRigProps {
  activeRoom: ActiveRoom;
  isWardrobe: boolean;
  isDecorate: boolean;
  isBath: boolean;
  isOnBed: boolean;
  toiletPhase: ToiletPhase;
  isPickedUpRef: React.MutableRefObject<boolean>;
  targetYawRef: React.MutableRefObject<number>;
  targetPitchRef: React.MutableRefObject<number>;
  isHiddenRef: React.MutableRefObject<boolean>;
}

/** Smooth ±45° orbit camera w/ room glide, pickup zoom-out, Decorate lerp, & snappy Bath/Booth/Bed/Wardrobe cuts. */
export function CameraOrbitRig({
  activeRoom, isWardrobe, isDecorate, isBath, isOnBed, toiletPhase, isPickedUpRef, targetYawRef, targetPitchRef, isHiddenRef
}: CameraOrbitRigProps) {
  const { camera } = useThree();
  const yawRef = useRef(0), pitchRef = useRef(BASE_PITCH_RAD), glideOffsetRef = useRef(0), whipXRef = useRef(0), pickupZoomRef = useRef(0);
  const prevRoomRef = useRef<ActiveRoom>(activeRoom), lookVecRef = useRef(CUR_LOOK.clone());
  const isBedFocus = activeRoom === 'bedroom' && isOnBed && !isWardrobe && !isDecorate && !isBath;
  const isBoothFocus = activeRoom === 'toilet' && (toiletPhase === 'entering' || toiletPhase === 'privacy') && !isWardrobe && !isDecorate && !isBath;
  const focusMode: FocusMode = isBath ? 'bath' : isBoothFocus ? 'booth' : isWardrobe ? 'wardrobe' : isBedFocus ? 'bed' : isDecorate ? 'decorate' : 'room';
  const prevFocusModeRef = useRef<FocusMode>(focusMode);

  useEffect(() => {
    if (prevRoomRef.current === activeRoom) return;
    const prevIdx = ROOM_ORDER.indexOf(prevRoomRef.current), nextIdx = ROOM_ORDER.indexOf(activeRoom);
    const dir = nextIdx >= prevIdx ? 1 : -1;
    prevRoomRef.current = activeRoom;
    targetYawRef.current = 0; targetPitchRef.current = BASE_PITCH_RAD;
    glideOffsetRef.current = 1; whipXRef.current = dir * PET_LAYOUT_CONFIG.roomTransition.whipPanX;
  }, [activeRoom, targetPitchRef, targetYawRef]);

  useEffect(() => {
    if (focusMode !== 'room' && focusMode !== 'decorate') { targetYawRef.current = 0; targetPitchRef.current = BASE_PITCH_RAD; }
  }, [focusMode, targetPitchRef, targetYawRef]);

  useFrame((_, rawDelta) => {
    if (isHiddenRef.current) return;
    const dt = Math.min(rawDelta, 0.05), pk = PET_LAYOUT_CONFIG.pickup;
    const prevMode = prevFocusModeRef.current;
    const shouldCut = prevMode !== focusMode && (CUT_MODES.has(prevMode) || CUT_MODES.has(focusMode));
    prevFocusModeRef.current = focusMode;

    if (shouldCut) {
      yawRef.current = 0; pitchRef.current = BASE_PITCH_RAD;
      targetYawRef.current = 0; targetPitchRef.current = BASE_PITCH_RAD;
      glideOffsetRef.current = 0; whipXRef.current = 0; pickupZoomRef.current = 0;
    }

    const zoomK = 1 - Math.exp(-pk.pickupZoomDamping * dt);
    const targetZoom = focusMode === 'room' && isPickedUpRef.current ? pk.pickupZoomOffsetZ : 0;
    pickupZoomRef.current += (targetZoom - pickupZoomRef.current) * zoomK;

    if (focusMode === 'bath') {
      const bc = BATHROOM_CONFIG.props.bathCamera;
      TARGET_POS.set(bc.position[0], bc.position[1], bc.position[2]);
      TARGET_LOOK.set(bc.lookAt[0], bc.lookAt[1], bc.lookAt[2]);
      camera.position.copy(TARGET_POS); lookVecRef.current.copy(TARGET_LOOK); camera.lookAt(TARGET_LOOK);
      return;
    }

    if (focusMode === 'booth') {
      const tc = BATHROOM_CONFIG.props.boothCamera;
      TARGET_POS.set(tc.position[0], tc.position[1], tc.position[2]);
      TARGET_LOOK.set(tc.lookAt[0], tc.lookAt[1], tc.lookAt[2]);
      camera.position.copy(TARGET_POS); lookVecRef.current.copy(TARGET_LOOK); camera.lookAt(TARGET_LOOK);
      return;
    }

    if (focusMode === 'wardrobe') {
      const wc = WARDROBE_CONFIG.camera;
      TARGET_POS.set(wc.position[0], wc.position[1], wc.position[2]);
      TARGET_LOOK.set(wc.lookAt[0], wc.lookAt[1], wc.lookAt[2]);
      camera.position.copy(TARGET_POS); lookVecRef.current.copy(TARGET_LOOK); camera.lookAt(TARGET_LOOK);
      return;
    }

    if (focusMode === 'bed') {
      const bc = PET_LAYOUT_CONFIG.bedroomProps.bedCamera;
      TARGET_POS.set(bc.position[0], bc.position[1], bc.position[2]);
      TARGET_LOOK.set(bc.lookAt[0], bc.lookAt[1], bc.lookAt[2]);
      camera.position.copy(TARGET_POS); lookVecRef.current.copy(TARGET_LOOK); camera.lookAt(TARGET_LOOK);
      return;
    }

    const orbitK = 1 - Math.exp(-PET_LAYOUT_CONFIG.cameraOrbit.damping * dt);
    const glideK = 1 - Math.exp(-PET_LAYOUT_CONFIG.roomTransition.damping * dt);
    yawRef.current += (targetYawRef.current - yawRef.current) * orbitK;
    pitchRef.current += (targetPitchRef.current - pitchRef.current) * orbitK;
    glideOffsetRef.current *= 1 - glideK;
    whipXRef.current *= 1 - glideK;
    if (glideOffsetRef.current < 0.002) glideOffsetRef.current = 0;
    if (Math.abs(whipXRef.current) < 0.003) whipXRef.current = 0;

    const lx = focusMode === 'decorate' ? DEC_LX : LOOK_X;
    const ly = focusMode === 'decorate' ? DEC_LY : LOOK_Y;
    const lz = focusMode === 'decorate' ? DEC_LZ : LOOK_Z;
    const baseR = focusMode === 'decorate' ? DEC_RADIUS : ORBIT_RADIUS;
    const effPitch = focusMode === 'decorate' ? DEC_BASE_PITCH + (pitchRef.current - BASE_PITCH_RAD) : pitchRef.current;
    const r = baseR + pickupZoomRef.current + glideOffsetRef.current * PET_LAYOUT_CONFIG.roomTransition.glideZ;
    const cosP = Math.cos(effPitch), wx = whipXRef.current;
    const rawY = ly + r * Math.sin(effPitch) + glideOffsetRef.current * PET_LAYOUT_CONFIG.roomTransition.glideY;
    TARGET_POS.set(lx + wx + r * cosP * Math.sin(yawRef.current), Math.max(PET_LAYOUT_CONFIG.cameraOrbit.minCamY, rawY), lz + r * cosP * Math.cos(yawRef.current));
    TARGET_LOOK.set(lx + wx * 0.45, ly, lz);

    if (shouldCut) {
      camera.position.copy(TARGET_POS); lookVecRef.current.copy(TARGET_LOOK); camera.lookAt(TARGET_LOOK);
    } else {
      const posBlend = 1 - Math.exp(-(focusMode === 'decorate' ? DECORATE_CONFIG.camera.damping : 8.5) * dt);
      camera.position.lerp(TARGET_POS, posBlend); lookVecRef.current.lerp(TARGET_LOOK, posBlend); camera.lookAt(lookVecRef.current);
    }
  });

  return null;
}

/** Dynamic radial-gradient shadow following Freya's X/Y/Z and shrinking/fading with lift height. */
export function DynamicGroundShadow({ petPoseRef, visible = true }: { petPoseRef: React.MutableRefObject<PetPoseState>; visible?: boolean }) {
  const meshRef = useRef<Mesh>(null), matRef = useRef<MeshBasicMaterial>(null);
  const texture = useMemo(() => createSoftShadowTexture(), []);
  useEffect(() => () => texture.dispose(), [texture]);
  const s = PET_LAYOUT_CONFIG.shadow;

  useFrame(() => {
    if (!visible || !meshRef.current || !matRef.current) return;
    const { x, y, z, baseY } = petPoseRef.current;
    const heightNorm = Math.min(1, Math.max(0, y - baseY) / Math.max(0.5, PET_LAYOUT_CONFIG.pickup.maxY));
    const scaleFactor = 1 - heightNorm * 0.42;
    meshRef.current.position.set(x, Math.max(0.021, baseY + 0.01), z + s.position[2]);
    meshRef.current.scale.set(s.radiusX * scaleFactor, s.radiusZ * scaleFactor, 1);
    matRef.current.opacity = s.opacity * (1 - heightNorm * 0.58);
  });

  return (
    <mesh ref={meshRef} visible={visible} position={[0, 0.021, s.position[2]]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[2, 2]} />
      <meshBasicMaterial ref={matRef} map={texture} transparent opacity={s.opacity} depthWrite={false} />
    </mesh>
  );
}
