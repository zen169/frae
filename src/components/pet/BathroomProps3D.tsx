import { useEffect, useRef, useState } from 'react';
import { RoundedBox } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import type { Group } from 'three';
import { BATHROOM_CONFIG } from '../../config/bathroomConfig';
import type { ToiletPhase } from '../../types/game';

interface BathroomProps3DProps {
  interactive: boolean;
  toiletPhase: ToiletPhase;
  onClickBathtub: () => void;
  onClickToiletBooth: () => void;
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

function Bathtub3D({ interactive, onClick }: { interactive: boolean; onClick: () => void }) {
  const { hovered, bind } = useHoverProp(interactive);
  const em = hovered ? '#FFE3A3' : '#000000';
  const ei = hovered ? 0.18 : 0;

  return (
    <group name="Bathtub3D" position={BATHROOM_CONFIG.props.bathtub.position} scale={hovered ? 1.032 : 1} {...bind(onClick)}>
      {/* Rounded porcelain body + pastel aqua rim */}
      <mesh position={[0, 0.28, 0]} scale={[1.28, 0.82, 0.82]}>
        <cylinderGeometry args={[0.5, 0.43, 0.68, 28]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.22} metalness={0.05} emissive={em} emissiveIntensity={ei} />
      </mesh>
      <mesh position={[0, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.28, 0.82, 1]}>
        <torusGeometry args={[0.48, 0.055, 12, 32]} />
        <meshStandardMaterial color="#9BD7E4" roughness={0.34} emissive={em} emissiveIntensity={ei * 0.8} />
      </mesh>
      {/* Soapy blue water + foam puffs + rubber duck */}
      <mesh position={[0, 0.515, 0]} scale={[1.18, 0.16, 0.75]}>
        <cylinderGeometry args={[0.46, 0.46, 0.1, 24]} />
        <meshStandardMaterial color="#9CE2FA" roughness={0.14} />
      </mesh>
      {[[-0.26, 0.56, 0.08], [0.06, 0.57, -0.1], [0.22, 0.56, 0.1]].map(([bx, by, bz], i) => (
        <mesh key={i} position={[bx, by, bz]}><sphereGeometry args={[0.092, 10, 8]} /><meshStandardMaterial color="#FFFFFF" roughness={0.86} /></mesh>
      ))}
      <group position={[-0.14, 0.58, 0.12]} rotation={[0, 0.5, 0]}>
        <mesh scale={[1.1, 0.85, 1]}><sphereGeometry args={[0.068, 12, 10]} /><meshStandardMaterial color="#FFD94D" roughness={0.32} /></mesh>
        <mesh position={[0.05, 0.062, 0]}><sphereGeometry args={[0.044, 10, 8]} /><meshStandardMaterial color="#FFD94D" roughness={0.32} /></mesh>
        <mesh position={[0.09, 0.058, 0]} scale={[1.2, 0.5, 0.8]}><sphereGeometry args={[0.02, 8, 6]} /><meshStandardMaterial color="#F97316" roughness={0.4} /></mesh>
      </group>
      {/* Wall-mounted chrome faucet + tall arched showerhead */}
      <group position={[-0.48, 0.52, -0.12]}>
        <mesh position={[0, 0.48, 0]}><cylinderGeometry args={[0.024, 0.024, 0.96, 10]} /><meshStandardMaterial color="#D9E3E8" metalness={0.78} roughness={0.2} /></mesh>
        <mesh position={[0.12, 0.94, 0.06]} rotation={[0, 0, Math.PI / 2 - 0.18]}><cylinderGeometry args={[0.02, 0.02, 0.28, 10]} /><meshStandardMaterial color="#D9E3E8" metalness={0.78} roughness={0.2} /></mesh>
        <mesh position={[0.24, 0.88, 0.08]} rotation={[0.12, 0, -0.45]}><cylinderGeometry args={[0.028, 0.09, 0.075, 16]} /><meshStandardMaterial color="#F5C451" metalness={0.7} roughness={0.24} /></mesh>
        <mesh position={[0.08, 0.14, 0.06]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.02, 0.022, 0.18, 10]} /><meshStandardMaterial color="#F5C451" metalness={0.72} roughness={0.22} /></mesh>
      </group>
    </group>
  );
}

function ToiletBooth3D({ interactive, phase, onClick }: { interactive: boolean; phase: ToiletPhase; onClick: () => void }) {
  const boothRef = useRef<Group>(null);
  const doorRef = useRef<Group>(null);
  const wobbleT = useRef(0);
  const { hovered, bind } = useHoverProp(interactive && phase === 'idle');
  const b = BATHROOM_CONFIG.props.toiletBooth;
  const em = hovered ? '#FFE3A3' : '#000000';
  const ei = hovered ? 0.16 : 0;

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const ts = BATHROOM_CONFIG.toiletSequence;
    const targetDoor = phase === 'privacy' ? 0 : ts.doorOpenAngleRad;
    if (doorRef.current) {
      doorRef.current.rotation.y += (targetDoor - doorRef.current.rotation.y) * (1 - Math.exp(-ts.doorLerpSpeed * dt));
    }
    if (boothRef.current) {
      if (phase === 'privacy') {
        wobbleT.current += dt;
        const env = Math.min(1, wobbleT.current * 4);
        boothRef.current.rotation.z = Math.sin(wobbleT.current * ts.wobbleSpeed) * ts.wobbleAmpRad * env;
      } else {
        wobbleT.current = 0;
        boothRef.current.rotation.z *= 1 - Math.exp(-10 * dt);
      }
    }
  });

  const hw = b.width / 2;
  const doorW = b.width - 0.14;
  const doorH = b.height - 0.24;
  const frontZ = b.depth / 2 + 0.01;
  const wallCol = '#F7FBF9';
  const trimCol = '#A6DCE0';
  const doorCol = '#E4F4F5';

  return (
    <group ref={boothRef} name="ToiletBooth3D" position={b.position} scale={hovered ? 1.022 : 1} {...bind(onClick)}>
      {/* Back, Left, Right cabin walls + cozy rounded top roof */}
      <mesh position={[0, b.height / 2, -b.depth / 2]}><boxGeometry args={[b.width, b.height, 0.06]} /><meshStandardMaterial color={wallCol} roughness={0.62} emissive={em} emissiveIntensity={ei * 0.6} /></mesh>
      <mesh position={[-hw, b.height / 2, 0]}><boxGeometry args={[0.06, b.height, b.depth]} /><meshStandardMaterial color={wallCol} roughness={0.62} emissive={em} emissiveIntensity={ei} /></mesh>
      <mesh position={[hw, b.height / 2, 0]}><boxGeometry args={[0.06, b.height, b.depth]} /><meshStandardMaterial color={wallCol} roughness={0.62} emissive={em} emissiveIntensity={ei} /></mesh>
      <RoundedBox args={[b.width + 0.1, 0.11, b.depth + 0.1]} radius={0.04} smoothness={3} position={[0, b.height + 0.04, 0]}>
        <meshStandardMaterial color={trimCol} roughness={0.5} emissive={em} emissiveIntensity={ei} />
      </RoundedBox>
      {/* Interior floor mat */}
      <mesh position={[0, 0.02, 0]}><boxGeometry args={[b.width - 0.12, 0.04, b.depth - 0.1]} /><meshStandardMaterial color="#DDF2F4" roughness={0.85} /></mesh>

      {/* Cute mini ceramic toilet visible inside when the door is open */}
      <group position={[0, 0.04, -0.1]}>
        <mesh position={[0, 0.16, 0.05]}><cylinderGeometry args={[0.16, 0.12, 0.3, 18]} /><meshStandardMaterial color="#FFFFFF" roughness={0.22} /></mesh>
        <mesh position={[0, 0.31, 0.05]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.145, 0.032, 10, 20]} /><meshStandardMaterial color="#F2FAFB" roughness={0.26} /></mesh>
        <RoundedBox args={[0.3, 0.34, 0.16]} radius={0.03} smoothness={2} position={[0, 0.44, -0.13]}>
          <meshStandardMaterial color="#FFFFFF" roughness={0.24} />
        </RoundedBox>
        <mesh position={[0.11, 0.54, -0.04]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.015, 0.015, 0.06, 8]} /><meshStandardMaterial color="#F5C451" metalness={0.7} roughness={0.25} /></mesh>
      </group>

      {/* Hinged privacy door (right hinge swings outward toward right wall so bathtub stays clear) */}
      <group ref={doorRef} position={[hw - 0.05, 0.1 + doorH / 2, frontZ]}>
        <RoundedBox args={[doorW, doorH, 0.045]} radius={0.02} smoothness={2} position={[-doorW / 2, 0, 0]}>
          <meshStandardMaterial color={doorCol} roughness={0.54} emissive={em} emissiveIntensity={ei} />
        </RoundedBox>
        {/* Subtle paw emblem medallion on the outer door face */}
        <group position={[-doorW / 2, 0.22, 0.03]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.14, 0.14, 0.014, 20]} /><meshStandardMaterial color="#FFFDF7" roughness={0.5} /></mesh>
          <mesh position={[0, -0.018, 0.012]} scale={[1, 0.9, 0.3]}><sphereGeometry args={[0.045, 10, 8]} /><meshStandardMaterial color="#7BC5D6" roughness={0.45} /></mesh>
          {[[-0.042, 0.03], [-0.015, 0.05], [0.018, 0.05], [0.044, 0.028]].map(([tx, ty], i) => (
            <mesh key={i} position={[tx, ty, 0.012]} scale={[1, 1, 0.3]}><sphereGeometry args={[0.018, 8, 6]} /><meshStandardMaterial color="#7BC5D6" roughness={0.45} /></mesh>
          ))}
        </group>
        {/* Brass doorknob */}
        <mesh position={[-doorW + 0.09, -0.06, 0.042]}><sphereGeometry args={[0.036, 12, 10]} /><meshStandardMaterial color="#F5C451" metalness={0.7} roughness={0.22} /></mesh>
      </group>
    </group>
  );
}

/** Talking-Tom-inspired 3D Bathroom: Bathtub (left) + interactive Toilet/Potty Booth (right). */
export function BathroomProps3D({ interactive, toiletPhase, onClickBathtub, onClickToiletBooth }: BathroomProps3DProps) {
  return (
    <>
      <Bathtub3D interactive={interactive && toiletPhase === 'idle'} onClick={onClickBathtub} />
      <ToiletBooth3D interactive={interactive} phase={toiletPhase} onClick={onClickToiletBooth} />
    </>
  );
}

