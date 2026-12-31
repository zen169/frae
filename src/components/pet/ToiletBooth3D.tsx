import { useEffect, useRef, useState } from 'react';
import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import type { Group, Texture } from 'three';
import { BATHROOM_CONFIG } from '../../config/bathroomConfig';
import type { ToiletPhase } from '../../types/game';
import type { FurnitureItemDef, SurfaceItemDef } from '../../utils/catalogLoaders';
import { loadOptionalTexture } from '../../utils/customAssetLoader';
import { OptionalGlbSlot } from './OptionalGlbSlot';
import { SmoothHoverGroup } from './SmoothHoverGroup';

interface ToiletBooth3DProps {
  interactive: boolean;
  phase: ToiletPhase;
  decor?: FurnitureItemDef | null;
  wallDef?: SurfaceItemDef | null;
  onClick: () => void;
}

function SeashellToilet3D({ interactive, decor, onClick }: Pick<ToiletBooth3DProps, 'interactive' | 'decor' | 'onClick'>) {
  const lobes = [-0.54, -0.36, -0.18, 0, 0.18, 0.36, 0.54];

  const builtInSeat = (
    <>
      <mesh position={[0, 0.24, -0.02]}><cylinderGeometry args={[0.28, 0.2, 0.46, 22]} /><meshStandardMaterial color="#FFFFFF" roughness={0.18} /></mesh>
      <mesh position={[0, 0.46, 0]} scale={[1.06, 0.55, 1.15]}><sphereGeometry args={[0.29, 20, 14]} /><meshStandardMaterial color="#F7FCFD" roughness={0.18} /></mesh>
      <mesh position={[0, 0.52, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.02, 1.14, 1]}><torusGeometry args={[0.24, 0.045, 10, 22]} /><meshStandardMaterial color="#FFFFFF" roughness={0.22} /></mesh>
      <mesh position={[0, 0.505, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.92, 1.04, 1]}><circleGeometry args={[0.2, 18]} /><meshStandardMaterial color="#9BE3F7" roughness={0.12} metalness={0.08} userData={{ noHoverGlow: true }} /></mesh>
    </>
  );

  return (
    <group position={[0, 0.04, -0.2]}>
      {!decor?.glbPath && (
        <group position={[0, 0.54, -0.18]}>
          {lobes.map((ang, i) => {
            const h = 0.88 - Math.abs(i - 3) * 0.09;
            return (
              <mesh key={i} position={[Math.sin(ang) * 0.3, Math.cos(ang) * (h * 0.48), -0.02 + (3 - Math.abs(i - 3)) * 0.008]} rotation={[0, 0, -ang * 0.72]} scale={[0.135, h * 0.56, 0.07]}>
                <sphereGeometry args={[1, 14, 12]} />
                <meshStandardMaterial color={i % 2 === 0 ? '#FFFFFF' : '#EEF6F8'} roughness={0.2} metalness={0.04} />
              </mesh>
            );
          })}
          <mesh position={[0, 0.04, 0.03]} scale={[0.24, 0.12, 0.09]}><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color="#F2FAFC" roughness={0.22} /></mesh>
        </group>
      )}
      <mesh position={[0.28, 0.62, -0.08]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.022, 0.022, 0.1, 8]} /><meshStandardMaterial color="#F5C451" metalness={0.74} roughness={0.22} /></mesh>

      {/* Seat/bowl (or custom .glb) stays inside ToiletSeatHit so potty click/hover always works! */}
      <SmoothHoverGroup name="ToiletSeatHit" position={[0, 0, 0.16]} interactive={interactive} onClick={onClick} scaleLift={1.018} emissiveIntensity={0.14}>
        <OptionalGlbSlot
          glbPath={decor?.glbPath}
          label="CustomToilet"
          scale={decor?.glbScale}
          offset={decor?.glbOffset}
          rotationY={decor?.glbRotationY}
          fallback={builtInSeat}
        />
        <mesh position={[0, 0.36, 0]}><cylinderGeometry args={[0.35, 0.31, 0.5, 12]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
      </SmoothHoverGroup>
    </group>
  );
}

/** Tall toilet stall with customizable roof/door/paw accents & seat-only clickable seashell toilet. */
export function ToiletBooth3D({ interactive, phase, decor = null, wallDef = null, onClick }: ToiletBooth3DProps) {
  const boothRef = useRef<Group>(null), doorRef = useRef<Group>(null), wobbleT = useRef(0);
  const [backTex, setBackTex] = useState<Texture | null>(null);
  useEffect(() => {
    let alive = true;
    let cur: Texture | null = null;
    if (!wallDef?.texturePath) { setBackTex(null); return; }
    const rep: [number, number] = [Math.max(1, wallDef.repeat[0] * 0.4), Math.max(1, wallDef.repeat[1] * 0.55)];
    void loadOptionalTexture(wallDef.texturePath, rep).then((tex) => {
      if (!alive) { tex?.dispose(); return; }
      cur = tex;
      setBackTex(tex);
    });
    return () => { alive = false; cur?.dispose(); };
  }, [wallDef?.texturePath, wallDef?.repeat?.[0], wallDef?.repeat?.[1]]);
  const b = BATHROOM_CONFIG.props.toiletBooth;
  const backCol = !wallDef || wallDef.id === 'wall_tile_aqua' ? '#E3D6F2' : (wallDef.tint ?? '#FFFFFF');

  const doorCol = decor?.color ?? '#E6F5F8';
  const roofCol = decor?.accentColor ?? '#8BD4E0';
  const pawCol = decor?.trimColor ?? '#7BC5D6';

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05), ts = BATHROOM_CONFIG.toiletSequence;
    if (doorRef.current) doorRef.current.rotation.y += ((phase === 'privacy' ? 0 : ts.doorOpenAngleRad) - doorRef.current.rotation.y) * (1 - Math.exp(-ts.doorLerpSpeed * dt));
    if (boothRef.current) {
      if (phase === 'privacy') { wobbleT.current += dt; boothRef.current.rotation.z = Math.sin(wobbleT.current * ts.wobbleSpeed) * ts.wobbleAmpRad * Math.min(1, wobbleT.current * 4); }
      else { wobbleT.current = 0; boothRef.current.rotation.z *= 1 - Math.exp(-10 * dt); }
    }
  });

  const hw = b.width / 2, doorW = b.width - 0.18, doorH = b.height - 0.28;
  return (
    <group ref={boothRef} name="ToiletBooth3D" position={b.position}>
      <mesh position={[0, b.height / 2, -b.depth / 2 + 0.03]}><boxGeometry args={[b.width - 0.08, b.height, 0.06]} /><meshStandardMaterial key={backTex ? backTex.uuid : 'tb_none'} map={backTex ?? undefined} color={backCol} roughness={wallDef?.roughness ?? 0.46} /></mesh>
      <mesh position={[-hw, b.height / 2, 0]}><boxGeometry args={[0.08, b.height, b.depth]} /><meshStandardMaterial color="#F8FCFD" roughness={0.48} /></mesh>
      <mesh position={[hw, b.height / 2, 0]}><boxGeometry args={[0.08, b.height, b.depth]} /><meshStandardMaterial color="#F8FCFD" roughness={0.48} /></mesh>
      <RoundedBox args={[b.width + 0.08, 0.12, b.depth + 0.08]} radius={0.04} smoothness={3} position={[0, b.height + 0.06, 0]}><meshStandardMaterial color={roofCol} roughness={0.42} /></RoundedBox>
      <mesh position={[0, 0.02, 0]}><boxGeometry args={[b.width - 0.09, 0.04, b.depth - 0.08]} /><meshStandardMaterial color="#CBEBF4" roughness={0.55} /></mesh>
      <SeashellToilet3D interactive={interactive} decor={decor} onClick={onClick} />
      <group ref={doorRef} position={[hw - 0.06, 0.12 + doorH / 2, b.depth / 2 + 0.015]}>
        <RoundedBox args={[doorW, doorH, 0.055]} radius={0.025} smoothness={2} position={[-doorW / 2, 0, 0]}><meshStandardMaterial color={doorCol} roughness={0.44} /></RoundedBox>
        <group position={[-doorW / 2, 0.25, 0.036]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.2, 0.2, 0.016, 22]} /><meshStandardMaterial color="#FFFDF7" roughness={0.45} /></mesh>
          <mesh position={[0, -0.024, 0.014]} scale={[1, 0.9, 0.3]}><sphereGeometry args={[0.064, 10, 8]} /><meshStandardMaterial color={pawCol} roughness={0.42} /></mesh>
          {[[-0.06, 0.042], [-0.02, 0.07], [0.024, 0.07], [0.062, 0.04]].map(([tx, ty], i) => (
            <mesh key={i} position={[tx, ty, 0.014]} scale={[1, 1, 0.3]}><sphereGeometry args={[0.025, 8, 6]} /><meshStandardMaterial color={pawCol} roughness={0.42} /></mesh>
          ))}
        </group>
        <mesh position={[-doorW + 0.12, -0.08, 0.052]}><sphereGeometry args={[0.048, 12, 10]} /><meshStandardMaterial color="#F5C451" metalness={0.72} roughness={0.2} /></mesh>
      </group>
    </group>
  );
}
