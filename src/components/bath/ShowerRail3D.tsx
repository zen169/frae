import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Plane, Raycaster, Vector2, Vector3, type Group, type MeshStandardMaterial } from 'three';
import { BATHROOM_CONFIG } from '../../config/bathroomConfig';
import type { FurnitureItemDef } from '../../utils/catalogLoaders';
import { startWaterSpray, stopWaterSpray } from '../../utils/sound';
import { OptionalGlbSlot } from '../pet/OptionalGlbSlot';

interface ShowerRail3DProps {
  isBath: boolean;
  hasToRinse: boolean;
  soundMuted: boolean;
  decor?: FurnitureItemDef | null;
  showerXLocalRef: React.MutableRefObject<number>;
  isSprayingRef: React.MutableRefObject<boolean>;
  isDraggingBathControlRef: React.MutableRefObject<boolean>;
}

const RAY = new Raycaster();
const NDC = new Vector2();
const HIT = new Vector3();
const PIPE_PLANE = new Plane(new Vector3(0, 0, 1), 0);

/**
 * Sleek vertical ceiling shower pipe descending from well above the camera frustum,
 * sliding smoothly left ↔ right in Bath Mode with the showerhead.
 * Custom `.glb` swaps stay wrapped inside `Showerhead3D` drag/hover handlers so rinsing always works!
 */
export function ShowerRail3D({
  isBath, hasToRinse, soundMuted, decor = null, showerXLocalRef, isSprayingRef, isDraggingBathControlRef
}: ShowerRail3DProps) {
  const { camera, gl } = useThree();
  const rail = BATHROOM_CONFIG.showerRail;
  const tubPos = BATHROOM_CONFIG.props.bathtub.position;

  const pipeRef = useRef<Group>(null);
  const headRef = useRef<Group>(null);
  const glowRef = useRef<MeshStandardMaterial>(null);
  const faceRef = useRef<MeshStandardMaterial>(null);
  const ringRef = useRef<Group>(null);
  const pointerIdRef = useRef<number | null>(null);
  const soundMutedRef = useRef(soundMuted); soundMutedRef.current = soundMuted;
  const [hovered, setHovered] = useState(false);

  const pipeColor = decor?.color ?? '#DCE6EC';
  const accentColor = decor?.accentColor ?? '#F5C451';
  const headColor = decor?.trimColor ?? '#E2EDF2';

  const stopSpray = () => {
    stopWaterSpray();
    pointerIdRef.current = null; isSprayingRef.current = false; isDraggingBathControlRef.current = false;
  };
  useEffect(() => { if (!isBath) { stopSpray(); setHovered(false); } }, [isBath]);
  useEffect(() => {
    if (!isSprayingRef.current) return;
    if (soundMuted) stopWaterSpray(); else startWaterSpray(false);
  }, [soundMuted, isSprayingRef]);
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
      PIPE_PLANE.constant = -(tubPos[2] + rail.zLocal);
      if (RAY.ray.intersectPlane(PIPE_PLANE, HIT)) {
        showerXLocalRef.current = Math.max(rail.minXLocal, Math.min(rail.maxXLocal, HIT.x - tubPos[0]));
      }
    };
    const onUp = (e: PointerEvent) => {
      if (pointerIdRef.current === null || e.pointerId !== pointerIdRef.current) return;
      stopSpray();
      document.body.style.cursor = 'auto';
    };
    const onBlur = () => { stopSpray(); document.body.style.cursor = 'auto'; };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      stopSpray();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [camera, gl, rail.maxXLocal, rail.minXLocal, rail.zLocal, tubPos]);

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (!isBath) return;
    e.stopPropagation();
    pointerIdRef.current = e.pointerId;
    isDraggingBathControlRef.current = true;
    isSprayingRef.current = true;
    document.body.style.cursor = 'grabbing';
    startWaterSpray(soundMutedRef.current);
  };

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();
    if (!isBath && Math.abs(showerXLocalRef.current) > 0.002) {
      showerXLocalRef.current *= 1 - Math.exp(-8 * dt);
    }
    const sx = showerXLocalRef.current;
    if (pipeRef.current) pipeRef.current.position.x = sx;
    if (headRef.current) headRef.current.position.x = sx;
    const spraying = isSprayingRef.current;
    if (glowRef.current) glowRef.current.emissiveIntensity = spraying ? 0.88 : isBath && hasToRinse ? 0.45 + Math.sin(t * 5) * 0.3 : hovered ? 0.35 : 0;
    if (faceRef.current) faceRef.current.emissiveIntensity = spraying ? 0.95 : isBath && hasToRinse ? 0.48 : 0;
    if (ringRef.current) {
      ringRef.current.visible = isBath && (hasToRinse || spraying);
      ringRef.current.scale.setScalar(spraying ? 1.12 + Math.sin(t * 9) * 0.06 : 1 + Math.sin(t * 5) * 0.1);
    }
  });

  const hs = rail.headScale;
  const pipeStartLocal = 0.14 * hs;
  const pipeLen = rail.pipeTopYLocal - pipeStartLocal;
  const builtInHead = (
    <>
      <mesh position={[0, 0.14, 0]}>
        <cylinderGeometry args={[0.048, 0.052, 0.08, 16]} />
        <meshStandardMaterial color={accentColor} metalness={0.76} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0.08, 0]}>
        <cylinderGeometry args={[0.036, 0.046, 0.08, 14]} />
        <meshStandardMaterial color={pipeColor} metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.01, 0]}>
        <cylinderGeometry args={[0.055, 0.22, 0.11, 22]} />
        <meshStandardMaterial ref={glowRef} color={headColor} metalness={0.62} roughness={0.22} emissive="#7DD3FC" emissiveIntensity={0} />
      </mesh>
      <mesh position={[0, -0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.21, 20]} />
        <meshStandardMaterial ref={faceRef} color="#BAE6FD" emissive="#38BDF8" emissiveIntensity={0} />
      </mesh>
    </>
  );

  return (
    <group name="ShowerRail3D" position={[0, rail.yLocal, rail.zLocal]}>
      {/* Vertical ceiling pipe kept separate from hover-scale so width stays steady */}
      <group ref={pipeRef} position={[0, 0, 0]}>
        <mesh position={[0, pipeStartLocal + pipeLen / 2, 0]}>
          <cylinderGeometry args={[0.025 * hs, 0.025 * hs, pipeLen, 14]} />
          <meshStandardMaterial color={pipeColor} metalness={0.84} roughness={0.18} />
        </mesh>
      </group>
      <group
        ref={headRef}
        name="Showerhead3D"
        position={[0, 0, 0]}
        scale={(hovered && isBath ? 1.08 : 1) * hs}
        onPointerOver={(e) => { if (isBath) { e.stopPropagation(); setHovered(true); } }}
        onPointerOut={() => setHovered(false)}
        onPointerDown={handlePointerDown}
      >
        <OptionalGlbSlot
          glbPath={decor?.glbPath}
          label="CustomShower"
          scale={decor?.glbScale}
          offset={decor?.glbOffset}
          rotationY={decor?.glbRotationY}
          fallback={builtInHead}
        />
        <group ref={ringRef} visible={false} position={[0, -0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh><torusGeometry args={[0.28, 0.026, 8, 28]} /><meshBasicMaterial color="#7DD3FC" transparent opacity={0.82} /></mesh>
        </group>
        <mesh position={[0, 0.06, 0]}>
          <cylinderGeometry args={[0.48, 0.48, 0.56, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}
