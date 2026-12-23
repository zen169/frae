import { useEffect, useMemo, useState } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { ExtrudeGeometry, Path, Shape } from 'three';
import { BATHROOM_CONFIG } from '../../config/bathroomConfig';
import type { ToiletPhase } from '../../types/game';
import { ShowerRail3D } from '../bath/ShowerRail3D';
import { ToiletBooth3D } from './ToiletBooth3D';

interface BathroomProps3DProps {
  interactive: boolean;
  isBath: boolean;
  hasToRinse: boolean;
  soundMuted: boolean;
  showerXLocalRef: React.MutableRefObject<number>;
  isSprayingRef: React.MutableRefObject<boolean>;
  isDraggingBathControlRef: React.MutableRefObject<boolean>;
  toiletPhase: ToiletPhase;
  onClickBathtub: () => void;
  onClickToiletBooth: () => void;
}

function roundedRectShape(hw: number, hd: number, r: number): Shape {
  const s = new Shape();
  s.moveTo(-hw + r, -hd); s.lineTo(hw - r, -hd); s.quadraticCurveTo(hw, -hd, hw, -hd + r);
  s.lineTo(hw, hd - r); s.quadraticCurveTo(hw, hd, hw - r, hd); s.lineTo(-hw + r, hd);
  s.quadraticCurveTo(-hw, hd, -hw, hd - r); s.lineTo(-hw, -hd + r); s.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
  return s;
}

function useHoverProp(enabled: boolean) {
  const [hovered, setHovered] = useState(false);
  useEffect(() => {
    if (!enabled) { setHovered(false); return; }
    document.body.style.cursor = hovered ? 'pointer' : 'auto';
    return () => { document.body.style.cursor = 'auto'; };
  }, [enabled, hovered]);
  const bind = (onClick: () => void) => ({
    onPointerOver: (e: ThreeEvent<PointerEvent>) => { if (enabled) { e.stopPropagation(); setHovered(true); } },
    onPointerOut: () => setHovered(false),
    onPointerDown: (e: ThreeEvent<PointerEvent>) => { if (enabled) e.stopPropagation(); },
    onClick: (e: ThreeEvent<MouseEvent>) => { if (enabled && e.delta <= 10) { e.stopPropagation(); onClick(); } }
  });
  return { hovered: enabled && hovered, bind };
}

function Bathtub3D({
  interactive, isBath, hasToRinse, soundMuted, showerXLocalRef, isSprayingRef, isDraggingBathControlRef, onClickTub
}: {
  interactive: boolean; isBath: boolean; hasToRinse: boolean; soundMuted: boolean;
  showerXLocalRef: React.MutableRefObject<number>; isSprayingRef: React.MutableRefObject<boolean>;
  isDraggingBathControlRef: React.MutableRefObject<boolean>; onClickTub: () => void;
}) {
  const tb = BATHROOM_CONFIG.props.bathtub;
  const { hovered: tubHov, bind: bindTub } = useHoverProp(interactive && !isBath);

  const geos = useMemo(() => {
    const hw = tb.width / 2, hd = tb.depth / 2, wt = tb.wallThickness, r = 0.36;
    const outer = roundedRectShape(hw, hd, r);
    outer.holes.push(new Path(roundedRectShape(hw - wt, hd - wt, 0.25).getPoints(24)));
    const walls = new ExtrudeGeometry(outer, { depth: tb.wallHeight, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 2 });
    const stripeShape = roundedRectShape(hw + 0.014, hd + 0.014, r + 0.014);
    stripeShape.holes.push(new Path(roundedRectShape(hw - 0.01, hd - 0.01, r - 0.01).getPoints(24)));
    const stripe = new ExtrudeGeometry(stripeShape, { depth: 0.13, bevelEnabled: false });
    const rimShape = roundedRectShape(hw + 0.03, hd + 0.03, r + 0.02);
    rimShape.holes.push(new Path(roundedRectShape(hw - wt - 0.02, hd - wt - 0.02, 0.24).getPoints(24)));
    const rim = new ExtrudeGeometry(rimShape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3 });
    const base = new ExtrudeGeometry(roundedRectShape(hw - 0.02, hd - 0.02, r), { depth: 0.08, bevelEnabled: false });
    const water = new ExtrudeGeometry(roundedRectShape(hw - wt + 0.02, hd - wt + 0.02, 0.25), { depth: 0.03, bevelEnabled: false });
    return { walls, stripe, rim, base, water };
  }, [tb.depth, tb.wallHeight, tb.wallThickness, tb.width]);
  useEffect(() => () => { Object.values(geos).forEach((g) => g.dispose()); }, [geos]);

  const em = tubHov ? '#FFE3A3' : '#000000', ei = tubHov ? 0.16 : 0;
  return (
    <group name="Bathtub3D" position={tb.position} scale={tubHov ? 1.02 : 1} {...bindTub(onClickTub)}>
      <mesh geometry={geos.base} rotation={[-Math.PI / 2, 0, 0]}><meshStandardMaterial color="#FFFFFF" roughness={0.22} /></mesh>
      <mesh geometry={geos.walls} rotation={[-Math.PI / 2, 0, 0]}><meshStandardMaterial color="#FFFFFF" roughness={0.18} metalness={0.04} emissive={em} emissiveIntensity={ei} /></mesh>
      <mesh geometry={geos.stripe} position={[0, tb.stripeY, 0]} rotation={[-Math.PI / 2, 0, 0]}><meshStandardMaterial color="#78DF7E" roughness={0.26} /></mesh>
      <mesh geometry={geos.rim} position={[0, tb.wallHeight - 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><meshStandardMaterial color="#F8FDFF" roughness={0.18} emissive={em} emissiveIntensity={ei * 0.8} /></mesh>
      <mesh geometry={geos.water} position={[0, tb.waterY, 0]} rotation={[-Math.PI / 2, 0, 0]}><meshStandardMaterial color="#87E2FF" roughness={0.12} metalness={0.06} transparent opacity={0.94} /></mesh>
      {[[-0.64, tb.waterY + 0.05, 0.16], [0.58, tb.waterY + 0.05, 0.14], [0.42, tb.waterY + 0.05, -0.26], [-0.46, tb.waterY + 0.05, -0.22]].map(([bx, by, bz], i) => (
        <mesh key={i} position={[bx, by, bz]}><sphereGeometry args={[0.115, 10, 8]} /><meshStandardMaterial color="#FFFFFF" roughness={0.82} /></mesh>
      ))}
      <group position={[0.64, tb.waterY + 0.09, 0.24]} rotation={[0, -0.6, 0]}>
        <mesh scale={[1.15, 0.85, 1]}><sphereGeometry args={[0.088, 12, 10]} /><meshStandardMaterial color="#FFD94D" roughness={0.28} /></mesh>
        <mesh position={[0.065, 0.08, 0]}><sphereGeometry args={[0.056, 10, 8]} /><meshStandardMaterial color="#FFD94D" roughness={0.28} /></mesh>
        <mesh position={[0.115, 0.075, 0]} scale={[1.2, 0.5, 0.8]}><sphereGeometry args={[0.025, 8, 6]} /><meshStandardMaterial color="#F97316" roughness={0.35} /></mesh>
      </group>
      <ShowerRail3D
        isBath={isBath}
        hasToRinse={hasToRinse}
        soundMuted={soundMuted}
        showerXLocalRef={showerXLocalRef}
        isSprayingRef={isSprayingRef}
        isDraggingBathControlRef={isDraggingBathControlRef}
      />
    </group>
  );
}

/** Talking-Tom 3D Bathroom: hollow Bathtub + sideways top ShowerRail (left) & seat-clickable ToiletBooth (right). */
export function BathroomProps3D({
  interactive, isBath, hasToRinse, soundMuted, showerXLocalRef, isSprayingRef, isDraggingBathControlRef,
  toiletPhase, onClickBathtub, onClickToiletBooth
}: BathroomProps3DProps) {
  const { hovered, bind } = useHoverProp(interactive && !isBath && toiletPhase === 'idle');
  return (
    <>
      <Bathtub3D
        interactive={interactive && toiletPhase === 'idle'}
        isBath={isBath}
        hasToRinse={hasToRinse}
        soundMuted={soundMuted}
        showerXLocalRef={showerXLocalRef}
        isSprayingRef={isSprayingRef}
        isDraggingBathControlRef={isDraggingBathControlRef}
        onClickTub={onClickBathtub}
      />
      <ToiletBooth3D hovered={hovered} phase={toiletPhase} bind={bind} onClick={onClickToiletBooth} />
    </>
  );
}
