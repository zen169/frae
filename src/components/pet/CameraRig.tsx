import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { Mesh, MeshBasicMaterial } from 'three';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import { createSoftShadowTexture } from '../../utils/roomTextures';

export interface PetPoseState {
  x: number;
  y: number;
}

const [CAM_X, CAM_Y, CAM_Z] = PET_LAYOUT_CONFIG.camera.position;
const [LOOK_X, LOOK_Y, LOOK_Z] = PET_LAYOUT_CONFIG.camera.lookAt;
const DX = CAM_X - LOOK_X;
const DY = CAM_Y - LOOK_Y;
const DZ = CAM_Z - LOOK_Z;
export const ORBIT_RADIUS = Math.hypot(DX, DY, DZ);
export const BASE_PITCH_RAD = Math.atan2(DY, Math.hypot(DX, DZ));

interface CameraOrbitRigProps {
  targetYawRef: React.MutableRefObject<number>;
  targetPitchRef: React.MutableRefObject<number>;
  isHiddenRef: React.MutableRefObject<boolean>;
}

/** Smoothly damped 90° horizontal (±45°) + subtle vertical orbit camera around Freya. */
export function CameraOrbitRig({ targetYawRef, targetPitchRef, isHiddenRef }: CameraOrbitRigProps) {
  const { camera } = useThree();
  const yawRef = useRef(0);
  const pitchRef = useRef(BASE_PITCH_RAD);

  useFrame((_, rawDelta) => {
    if (isHiddenRef.current) return;
    const dt = Math.min(rawDelta, 0.05);
    const k = 1 - Math.exp(-PET_LAYOUT_CONFIG.cameraOrbit.damping * dt);
    yawRef.current += (targetYawRef.current - yawRef.current) * k;
    pitchRef.current += (targetPitchRef.current - pitchRef.current) * k;

    const cosP = Math.cos(pitchRef.current);
    const rawY = LOOK_Y + ORBIT_RADIUS * Math.sin(pitchRef.current);
    camera.position.set(
      LOOK_X + ORBIT_RADIUS * cosP * Math.sin(yawRef.current),
      Math.max(PET_LAYOUT_CONFIG.cameraOrbit.minCamY, rawY),
      LOOK_Z + ORBIT_RADIUS * cosP * Math.cos(yawRef.current)
    );
    camera.lookAt(LOOK_X, LOOK_Y, LOOK_Z);
  });

  return null;
}

/** Dynamic radial-gradient ground shadow that follows Freya's X position and shrinks/fades with height. */
export function DynamicGroundShadow({ petPoseRef }: { petPoseRef: React.MutableRefObject<PetPoseState> }) {
  const meshRef = useRef<Mesh>(null);
  const matRef = useRef<MeshBasicMaterial>(null);
  const texture = useMemo(() => createSoftShadowTexture(), []);
  useEffect(() => () => texture.dispose(), [texture]);
  const s = PET_LAYOUT_CONFIG.shadow;

  useFrame(() => {
    if (!meshRef.current || !matRef.current) return;
    const { x, y } = petPoseRef.current;
    const heightNorm = Math.min(1, Math.max(0, y / PET_LAYOUT_CONFIG.pickup.maxY));
    const scaleFactor = 1 - heightNorm * 0.42;
    meshRef.current.position.set(x, 0.021, s.position[2]);
    meshRef.current.scale.set(s.radiusX * scaleFactor, s.radiusZ * scaleFactor, 1);
    matRef.current.opacity = s.opacity * (1 - heightNorm * 0.58);
  });

  return (
    <mesh ref={meshRef} position={[0, 0.021, s.position[2]]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[2, 2]} />
      <meshBasicMaterial ref={matRef} map={texture} transparent opacity={s.opacity} depthWrite={false} />
    </mesh>
  );
}

