import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Plane, Raycaster, Vector2, Vector3, type Group, type MeshStandardMaterial } from 'three';
import { BATHROOM_CONFIG } from '../../config/bathroomConfig';
import { playSound } from '../../utils/sound';

interface ShowerRail3DProps {
  isBath: boolean;
  hasToRinse: boolean;
  soundMuted: boolean;
  showerXLocalRef: React.MutableRefObject<number>;
  isSprayingRef: React.MutableRefObject<boolean>;
  isDraggingBathControlRef: React.MutableRefObject<boolean>;
}

const RAY = new Raycaster();
const NDC = new Vector2();
const HIT = new Vector3();
const RAIL_PLANE = new Plane(new Vector3(0, 0, 1), 0);

/**
 * Sideways-movable top horizontal Showerhead rail ONLY (zero vertical wall pipe clutter).
 * Pressing/dragging the showerhead left ↔ right along X streams water straight down from its current X.
 */
export function ShowerRail3D({
  isBath, hasToRinse, soundMuted, showerXLocalRef, isSprayingRef, isDraggingBathControlRef
}: ShowerRail3DProps) {
  const { camera, gl } = useThree();
  const rail = BATHROOM_CONFIG.showerRail;
  const tubPos = BATHROOM_CONFIG.props.bathtub.position;

  const headRef = useRef<Group>(null);
  const glowRef = useRef<MeshStandardMaterial>(null);
  const faceRef = useRef<MeshStandardMaterial>(null);
  const ringRef = useRef<Group>(null);
  const pointerIdRef = useRef<number | null>(null);
  const sprayTimerRef = useRef<number | null>(null);
  const soundMutedRef = useRef(soundMuted); soundMutedRef.current = soundMuted;
  const [hovered, setHovered] = useState(false);

  const stopSpray = () => {
    if (sprayTimerRef.current !== null) { window.clearInterval(sprayTimerRef.current); sprayTimerRef.current = null; }
    pointerIdRef.current = null; isSprayingRef.current = false; isDraggingBathControlRef.current = false;
  };
  useEffect(() => { if (!isBath) { stopSpray(); setHovered(false); } }, [isBath]);
  useEffect(() => {
    if (!isBath) return;
    document.body.style.cursor = pointerIdRef.current !== null ? 'grabbing' : hovered ? 'grab' : 'auto';
    return () => { document.body.style.cursor = 'auto'; };
  }, [isBath, hovered]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (pointerIdRef.current === null || e.pointerId !== pointerIdRef.current) return;
      const rect = gl.domElement.getBoundingClientRect();
      NDC.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      RAY.setFromCamera(NDC, camera);
      RAIL_PLANE.constant = -(tubPos[2] + rail.zLocal);
      if (RAY.ray.intersectPlane(RAIL_PLANE, HIT)) {
        const nextLocalX = Math.max(rail.minXLocal, Math.min(rail.maxXLocal, HIT.x - tubPos[0]));
        showerXLocalRef.current = nextLocalX;
      }
    };
    const onUp = (e: PointerEvent) => {
      if (pointerIdRef.current === null || e.pointerId !== pointerIdRef.current) return;
      stopSpray();
      document.body.style.cursor = 'auto';
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      stopSpray();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [camera, gl, rail.maxXLocal, rail.minXLocal, rail.zLocal, tubPos]);

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (!isBath) return;
    e.stopPropagation();
    pointerIdRef.current = e.pointerId;
    isDraggingBathControlRef.current = true;
    isSprayingRef.current = true;
    document.body.style.cursor = 'grabbing';
    playSound('waterSpray', soundMutedRef.current);
    if (sprayTimerRef.current !== null) window.clearInterval(sprayTimerRef.current);
    sprayTimerRef.current = window.setInterval(
      () => playSound('waterSpray', soundMutedRef.current),
      BATHROOM_CONFIG.bathMode.rinseSfxIntervalMs
    );
  };

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();
    if (!isBath && Math.abs(showerXLocalRef.current) > 0.002) {
      showerXLocalRef.current *= 1 - Math.exp(-8 * dt);
    }
    if (headRef.current) {
      headRef.current.position.x = showerXLocalRef.current;
    }
    const spraying = isSprayingRef.current;
    if (glowRef.current) {
      glowRef.current.emissiveIntensity = spraying ? 0.88 : isBath && hasToRinse ? 0.45 + Math.sin(t * 5) * 0.3 : hovered ? 0.35 : 0;
    }
    if (faceRef.current) {
      faceRef.current.emissiveIntensity = spraying ? 0.95 : isBath && hasToRinse ? 0.48 : 0;
    }
    if (ringRef.current) {
      ringRef.current.visible = isBath && (hasToRinse || spraying);
      ringRef.current.scale.setScalar(spraying ? 1.12 + Math.sin(t * 9) * 0.06 : 1 + Math.sin(t * 5) * 0.1);
    }
  });

  const hs = rail.headScale;
  return (
    <group name="ShowerRail3D" position={[0, rail.yLocal, rail.zLocal]}>
      {/* Top horizontal rail/line ONLY (sleek 0.75x chrome bar + rounded end stops) */}
      <mesh position={[0, 0.18 * hs, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.024 * hs, 0.024 * hs, rail.railHalfWidth * 2, 16]} />
        <meshStandardMaterial color="#DCE6EC" metalness={0.82} roughness={0.18} />
      </mesh>
      {[-rail.railHalfWidth, rail.railHalfWidth].map((ex) => (
        <mesh key={ex} position={[ex, 0.18 * hs, 0]}>
          <sphereGeometry args={[0.044 * hs, 12, 10]} />
          <meshStandardMaterial color="#F5C451" metalness={0.74} roughness={0.22} />
        </mesh>
      ))}

      {/* Draggable sliding showerhead carriage (0.75x sleeker scale, generous invisible hit target) */}
      <group
        ref={headRef}
        name="Showerhead3D"
        position={[0, 0, 0]}
        scale={(hovered && isBath ? 1.08 : 1) * hs}
        onPointerOver={(e) => { if (isBath) { e.stopPropagation(); setHovered(true); } }}
        onPointerOut={() => setHovered(false)}
        onPointerDown={handlePointerDown}
      >
        <mesh position={[0, 0.18, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.056, 0.056, 0.14, 16]} />
          <meshStandardMaterial color="#F5C451" metalness={0.74} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0.1, 0]}>
          <cylinderGeometry args={[0.036, 0.036, 0.12, 12]} />
          <meshStandardMaterial color="#DCE6EC" metalness={0.78} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.01, 0]}>
          <cylinderGeometry args={[0.055, 0.22, 0.11, 22]} />
          <meshStandardMaterial ref={glowRef} color="#E2EDF2" metalness={0.62} roughness={0.22} emissive="#7DD3FC" emissiveIntensity={0} />
        </mesh>
        <mesh position={[0, -0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.21, 20]} />
          <meshStandardMaterial ref={faceRef} color="#BAE6FD" emissive="#38BDF8" emissiveIntensity={0} />
        </mesh>
        <group ref={ringRef} visible={false} position={[0, -0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh><torusGeometry args={[0.28, 0.026, 8, 28]} /><meshBasicMaterial color="#7DD3FC" transparent opacity={0.82} /></mesh>
        </group>
        {/* Generous invisible hit cylinder for smooth sideways thumb/mouse dragging */}
        <mesh position={[0, 0.06, 0]}>
          <cylinderGeometry args={[0.48, 0.48, 0.56, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

