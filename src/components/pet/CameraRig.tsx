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
export interface RoomWhipState { phase: 'idle' | 'exit' | 'entry'; dir: 1 | -1; elapsedMs: number }
type FocusMode = 'room' | 'bath' | 'booth' | 'wardrobe' | 'bed' | 'decorate';
const CUT_MODES = new Set<FocusMode>(['bath', 'booth', 'bed', 'wardrobe']);

const [CAM_X, CAM_Y, CAM_Z] = PET_LAYOUT_CONFIG.camera.position;
const [LOOK_X, LOOK_Y, LOOK_Z] = PET_LAYOUT_CONFIG.camera.lookAt;
const ORBIT_RADIUS = Math.hypot(CAM_X - LOOK_X, CAM_Y - LOOK_Y, CAM_Z - LOOK_Z);
export const BASE_PITCH_RAD = Math.atan2(CAM_Y - LOOK_Y, Math.hypot(CAM_X - LOOK_X, CAM_Z - LOOK_Z));
const [DEC_X, DEC_Y, DEC_Z] = DECORATE_CONFIG.camera.position;
const [DEC_LX, DEC_LY, DEC_LZ] = DECORATE_CONFIG.camera.lookAt;
const DEC_RADIUS = Math.hypot(DEC_X - DEC_LX, DEC_Y - DEC_LY, DEC_Z - DEC_LZ);
const DEC_BASE_PITCH = Math.atan2(DEC_Y - DEC_LY, Math.hypot(DEC_X - DEC_LX, DEC_Z - DEC_LZ));
const TARGET_POS = new Vector3(), TARGET_LOOK = new Vector3(), CUR_LOOK = new Vector3(LOOK_X, LOOK_Y, LOOK_Z);
const FWD = new Vector3(), Y_AXIS = new Vector3(0, 1, 0);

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
  roomWhipRef: React.MutableRefObject<RoomWhipState>;
  isHiddenRef: React.MutableRefObject<boolean>;
}

/** Orbit camera w/ real 2-stage exit/entry whip-pan room transition, pickup zoom, Decorate lerp & mode cuts. */
export function CameraOrbitRig({
  activeRoom, isWardrobe, isDecorate, isBath, isOnBed, toiletPhase, isPickedUpRef, targetYawRef, targetPitchRef, roomWhipRef, isHiddenRef
}: CameraOrbitRigProps) {
  const { camera } = useThree();
  const yawRef = useRef(0), pitchRef = useRef(BASE_PITCH_RAD), pickupZoomRef = useRef(0);
  const lookVecRef = useRef(CUR_LOOK.clone()), prevWhipPhaseRef = useRef<RoomWhipState['phase']>('idle');
  const isBedFocus = activeRoom === 'bedroom' && isOnBed && !isWardrobe && !isDecorate && !isBath;
  const isBoothFocus = activeRoom === 'toilet' && (toiletPhase === 'entering' || toiletPhase === 'privacy') && !isWardrobe && !isDecorate && !isBath;
  const focusMode: FocusMode = isBath ? 'bath' : isBoothFocus ? 'booth' : isWardrobe ? 'wardrobe' : isBedFocus ? 'bed' : isDecorate ? 'decorate' : 'room';
  const prevFocusModeRef = useRef<FocusMode>(focusMode);

  useEffect(() => {
    if (focusMode !== 'room' && focusMode !== 'decorate') { targetYawRef.current = 0; targetPitchRef.current = BASE_PITCH_RAD; }
  }, [focusMode, targetPitchRef, targetYawRef]);

  useFrame((_, rawDelta) => {
    if (isHiddenRef.current) return;
    const dt = Math.min(rawDelta, 0.05), pk = PET_LAYOUT_CONFIG.pickup, rt = PET_LAYOUT_CONFIG.roomTransition;
    const prevMode = prevFocusModeRef.current;
    const shouldCut = prevMode !== focusMode && (CUT_MODES.has(prevMode) || CUT_MODES.has(focusMode));
    prevFocusModeRef.current = focusMode;

    if (shouldCut) {
      yawRef.current = 0; pitchRef.current = BASE_PITCH_RAD;
      targetYawRef.current = 0; targetPitchRef.current = BASE_PITCH_RAD;
      pickupZoomRef.current = 0; roomWhipRef.current.phase = 'idle';
    }

    const zoomK = 1 - Math.exp(-pk.pickupZoomDamping * dt);
    const targetZoom = focusMode === 'room' && isPickedUpRef.current ? pk.pickupZoomOffsetZ : 0;
    pickupZoomRef.current += (targetZoom - pickupZoomRef.current) * zoomK;

    if (focusMode === 'bath' || focusMode === 'booth' || focusMode === 'wardrobe' || focusMode === 'bed') {
      const cfg = focusMode === 'bath' ? BATHROOM_CONFIG.props.bathCamera
        : focusMode === 'booth' ? BATHROOM_CONFIG.props.boothCamera
          : focusMode === 'wardrobe' ? WARDROBE_CONFIG.camera
            : PET_LAYOUT_CONFIG.bedroomProps.bedCamera;
      TARGET_POS.set(cfg.position[0], cfg.position[1], cfg.position[2]);
      TARGET_LOOK.set(cfg.lookAt[0], cfg.lookAt[1], cfg.lookAt[2]);
      camera.position.copy(TARGET_POS); lookVecRef.current.copy(TARGET_LOOK); camera.lookAt(TARGET_LOOK);
      return;
    }

    const whip = roomWhipRef.current;
    const enteredEntry = whip.phase === 'entry' && prevWhipPhaseRef.current !== 'entry';
    prevWhipPhaseRef.current = whip.phase;
    let whipX = 0, whipYaw = 0, whipZ = 0, whipY = 0;
    if (whip.phase === 'exit') {
      whip.elapsedMs += dt * 1000;
      const u = Math.min(1, whip.elapsedMs / Math.max(1, rt.exitWhipMs));
      const e = u * u;
      whipX = whip.dir * rt.whipPanX * e;
      whipYaw = -whip.dir * rt.whipYawRad * e;
      whipZ = rt.glideZ * e; whipY = rt.glideY * e;
    } else if (whip.phase === 'entry') {
      if (enteredEntry) {
        yawRef.current = 0; pitchRef.current = BASE_PITCH_RAD;
        targetYawRef.current = 0; targetPitchRef.current = BASE_PITCH_RAD;
      } else whip.elapsedMs += dt * 1000;
      const u = Math.min(1, whip.elapsedMs / Math.max(1, rt.entryWhipMs));
      const rem = Math.pow(1 - u, 3);
      whipX = -whip.dir * rt.whipPanX * rem;
      whipYaw = whip.dir * rt.whipYawRad * rem;
      whipZ = rt.glideZ * rem; whipY = rt.glideY * rem;
      if (u >= 1) whip.phase = 'idle';
    }

    const orbitK = 1 - Math.exp(-PET_LAYOUT_CONFIG.cameraOrbit.damping * dt);
    yawRef.current += (targetYawRef.current - yawRef.current) * orbitK;
    pitchRef.current += (targetPitchRef.current - pitchRef.current) * orbitK;

    const lx = focusMode === 'decorate' ? DEC_LX : LOOK_X;
    const ly = focusMode === 'decorate' ? DEC_LY : LOOK_Y;
    const lz = focusMode === 'decorate' ? DEC_LZ : LOOK_Z;
    const baseR = focusMode === 'decorate' ? DEC_RADIUS : ORBIT_RADIUS;
    const effPitch = focusMode === 'decorate' ? DEC_BASE_PITCH + (pitchRef.current - BASE_PITCH_RAD) : pitchRef.current;
    const r = baseR + pickupZoomRef.current + whipZ;
    const cosP = Math.cos(effPitch);
    const rawY = ly + r * Math.sin(effPitch) + whipY;
    TARGET_POS.set(lx + whipX + r * cosP * Math.sin(yawRef.current), Math.max(PET_LAYOUT_CONFIG.cameraOrbit.minCamY, rawY), lz + r * cosP * Math.cos(yawRef.current));
    TARGET_LOOK.set(lx + whipX, ly, lz);
    if (Math.abs(whipYaw) > 0.0005) {
      FWD.subVectors(TARGET_LOOK, TARGET_POS).applyAxisAngle(Y_AXIS, whipYaw);
      TARGET_LOOK.copy(TARGET_POS).add(FWD);
    }

    if (shouldCut || whip.phase !== 'idle') {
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
