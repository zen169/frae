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

const [CAM_X, CAM_Y, CAM_Z] = PET_LAYOUT_CONFIG.camera.position;
const [LOOK_X, LOOK_Y, LOOK_Z] = PET_LAYOUT_CONFIG.camera.lookAt;
const DX = CAM_X - LOOK_X, DY = CAM_Y - LOOK_Y, DZ = CAM_Z - LOOK_Z;
export const ORBIT_RADIUS = Math.hypot(DX, DY, DZ);
export const BASE_PITCH_RAD = Math.atan2(DY, Math.hypot(DX, DZ));
const [DEC_X, DEC_Y, DEC_Z] = DECORATE_CONFIG.camera.position;
const [DEC_LX, DEC_LY, DEC_LZ] = DECORATE_CONFIG.camera.lookAt;
const DEC_RADIUS = Math.hypot(DEC_X - DEC_LX, DEC_Y - DEC_LY, DEC_Z - DEC_LZ);
const DEC_BASE_PITCH = Math.atan2(DEC_Y - DEC_LY, Math.hypot(DEC_X - DEC_LX, DEC_Z - DEC_LZ));
const TARGET_POS = new Vector3(), TARGET_LOOK = new Vector3(), CUR_LOOK = new Vector3(LOOK_X, LOOK_Y, LOOK_Z);

interface CameraOrbitRigProps {
  activeRoom: ActiveRoom;
  isWardrobe: boolean;
  isDecorate: boolean;
  isOnBed: boolean;
  toiletPhase: ToiletPhase;
  isPickedUpRef: React.MutableRefObject<boolean>;
  targetYawRef: React.MutableRefObject<number>;
  targetPitchRef: React.MutableRefObject<number>;
  isHiddenRef: React.MutableRefObject<boolean>;
}

/** Smooth ±45° orbit camera w/ room glide, pickup zoom-out, Bed, Wardrobe, Toilet Booth, & Decorate focus. */
export function CameraOrbitRig({
  activeRoom, isWardrobe, isDecorate, isOnBed, toiletPhase, isPickedUpRef, targetYawRef, targetPitchRef, isHiddenRef
}: CameraOrbitRigProps) {
  const { camera } = useThree();
  const yawRef = useRef(0), pitchRef = useRef(BASE_PITCH_RAD), glideOffsetRef = useRef(0), pickupZoomRef = useRef(0);
  const prevRoomRef = useRef<ActiveRoom>(activeRoom), lookVecRef = useRef(CUR_LOOK.clone());
  const isBedFocus = activeRoom === 'bedroom' && isOnBed && !isWardrobe && !isDecorate;
  const isBoothFocus = activeRoom === 'toilet' && (toiletPhase === 'entering' || toiletPhase === 'privacy') && !isWardrobe && !isDecorate;

  useEffect(() => {
    if (prevRoomRef.current === activeRoom) return;
    prevRoomRef.current = activeRoom;
    targetYawRef.current = 0; targetPitchRef.current = BASE_PITCH_RAD; glideOffsetRef.current = 1;
  }, [activeRoom, targetPitchRef, targetYawRef]);

  useEffect(() => {
    if (isWardrobe || isDecorate || isBedFocus || isBoothFocus) { targetYawRef.current = 0; targetPitchRef.current = BASE_PITCH_RAD; }
  }, [isWardrobe, isDecorate, isBedFocus, isBoothFocus, targetPitchRef, targetYawRef]);

  useFrame((_, rawDelta) => {
    if (isHiddenRef.current) return;
    const dt = Math.min(rawDelta, 0.05), pk = PET_LAYOUT_CONFIG.pickup;
    const zoomK = 1 - Math.exp(-pk.pickupZoomDamping * dt);
    const targetZoom = !isWardrobe && !isDecorate && isPickedUpRef.current ? pk.pickupZoomOffsetZ : 0;
    pickupZoomRef.current += (targetZoom - pickupZoomRef.current) * zoomK;

    if (isWardrobe) {
      const wc = WARDROBE_CONFIG.camera, wk = 1 - Math.exp(-wc.damping * dt);
      TARGET_POS.set(wc.position[0], wc.position[1], wc.position[2]);
      TARGET_LOOK.set(wc.lookAt[0], wc.lookAt[1], wc.lookAt[2]);
      camera.position.lerp(TARGET_POS, wk); lookVecRef.current.lerp(TARGET_LOOK, wk); camera.lookAt(lookVecRef.current);
      return;
    }

    if (isBedFocus) {
      const bc = PET_LAYOUT_CONFIG.bedroomProps.bedCamera, bk = 1 - Math.exp(-bc.damping * dt);
      TARGET_POS.set(bc.position[0], bc.position[1], bc.position[2] + pickupZoomRef.current);
      TARGET_LOOK.set(bc.lookAt[0], bc.lookAt[1], bc.lookAt[2]);
      camera.position.lerp(TARGET_POS, bk); lookVecRef.current.lerp(TARGET_LOOK, bk); camera.lookAt(lookVecRef.current);
      return;
    }

    if (isBoothFocus) {
      const tc = BATHROOM_CONFIG.props.boothCamera, tk = 1 - Math.exp(-tc.damping * dt);
      TARGET_POS.set(tc.position[0], tc.position[1], tc.position[2]);
      TARGET_LOOK.set(tc.lookAt[0], tc.lookAt[1], tc.lookAt[2]);
      camera.position.lerp(TARGET_POS, tk); lookVecRef.current.lerp(TARGET_LOOK, tk); camera.lookAt(lookVecRef.current);
      return;
    }

    const orbitK = 1 - Math.exp(-PET_LAYOUT_CONFIG.cameraOrbit.damping * dt);
    const glideK = 1 - Math.exp(-PET_LAYOUT_CONFIG.roomTransition.damping * dt);
    yawRef.current += (targetYawRef.current - yawRef.current) * orbitK;
    pitchRef.current += (targetPitchRef.current - pitchRef.current) * orbitK;
    glideOffsetRef.current *= 1 - glideK;
    if (glideOffsetRef.current < 0.002) glideOffsetRef.current = 0;

    const lx = isDecorate ? DEC_LX : LOOK_X, ly = isDecorate ? DEC_LY : LOOK_Y, lz = isDecorate ? DEC_LZ : LOOK_Z;
    const baseR = isDecorate ? DEC_RADIUS : ORBIT_RADIUS;
    const effPitch = isDecorate ? DEC_BASE_PITCH + (pitchRef.current - BASE_PITCH_RAD) : pitchRef.current;
    const r = baseR + pickupZoomRef.current + glideOffsetRef.current * PET_LAYOUT_CONFIG.roomTransition.glideZ;
    const cosP = Math.cos(effPitch);
    const rawY = ly + r * Math.sin(effPitch) + glideOffsetRef.current * PET_LAYOUT_CONFIG.roomTransition.glideY;
    TARGET_POS.set(lx + r * cosP * Math.sin(yawRef.current), Math.max(PET_LAYOUT_CONFIG.cameraOrbit.minCamY, rawY), lz + r * cosP * Math.cos(yawRef.current));
    TARGET_LOOK.set(lx, ly, lz);

    const posBlend = 1 - Math.exp(-(isDecorate ? DECORATE_CONFIG.camera.damping : 8.5) * dt);
    camera.position.lerp(TARGET_POS, posBlend); lookVecRef.current.lerp(TARGET_LOOK, posBlend); camera.lookAt(lookVecRef.current);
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
