import { useEffect, useState } from 'react';
import { RoundedBox } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';

interface Fridge3DProps {
  interactive: boolean;
  onClick: () => void;
}

/**
 * Cute stylized retro 3D Refrigerator for the Kitchen (rounded cozy toy-like geometry,
 * freezer/fridge door seam, chunky brass handles, pastel heart & paw magnets, hover glow).
 * Clicking opens the full-screen Talking-Tom-style Food Store (`uiMode === 'foodStore'`).
 */
export function Fridge3D({ interactive, onClick }: Fridge3DProps) {
  const [hovered, setHovered] = useState(false);
  const f = PET_LAYOUT_CONFIG.kitchenProps.fridge;

  useEffect(() => {
    if (!interactive) {
      setHovered(false);
      return;
    }
    document.body.style.cursor = hovered ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [interactive, hovered]);

  const em = hovered ? '#FFE3A3' : '#000000';
  const ei = hovered ? 0.22 : 0;
  const bodyColor = '#BFE3DA';
  const doorColor = '#D6EFE9';
  const trimColor = '#8FBDB2';
  const frontZ = f.depth / 2 + 0.015;
  const handleX = f.width / 2 - 0.12;

  return (
    <group
      name="Fridge3D"
      position={f.position}
      scale={interactive && hovered ? 1.032 : 1}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        if (!interactive) return;
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
      onPointerDown={(e: ThreeEvent<PointerEvent>) => {
        if (interactive) e.stopPropagation();
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (!interactive || e.delta > 10) return;
        e.stopPropagation();
        onClick();
      }}
    >
      {/* 4 chunky retro feet */}
      {[[-0.25, 0.045, 0.16], [0.25, 0.045, 0.16], [-0.25, 0.045, -0.16], [0.25, 0.045, -0.16]].map(([fx, fy, fz], i) => (
        <mesh key={i} position={[fx, fy, fz]}>
          <cylinderGeometry args={[0.048, 0.04, 0.09, 12]} />
          <meshStandardMaterial color={trimColor} roughness={0.55} />
        </mesh>
      ))}

      {/* Main rounded fridge cabinet */}
      <RoundedBox args={[f.width, f.height - 0.08, f.depth]} radius={0.075} smoothness={4} position={[0, 0.08 + (f.height - 0.08) / 2, 0]}>
        <meshStandardMaterial color={bodyColor} roughness={0.34} metalness={0.08} emissive={em} emissiveIntensity={ei * 0.85} />
      </RoundedBox>

      {/* Upper rounded freezer door */}
      <RoundedBox args={[f.width - 0.05, 0.56, 0.05]} radius={0.024} smoothness={3} position={[0, 1.37, frontZ]}>
        <meshStandardMaterial color={doorColor} roughness={0.28} metalness={0.08} emissive={em} emissiveIntensity={ei} />
      </RoundedBox>

      {/* Subtle recessed door seam */}
      <mesh position={[0, 1.075, f.depth / 2 + 0.008]}>
        <boxGeometry args={[f.width - 0.02, 0.024, 0.02]} />
        <meshStandardMaterial color="#588078" roughness={0.7} />
      </mesh>

      {/* Lower rounded fridge door */}
      <RoundedBox args={[f.width - 0.05, 0.92, 0.05]} radius={0.024} smoothness={3} position={[0, 0.6, frontZ]}>
        <meshStandardMaterial color={doorColor} roughness={0.28} metalness={0.08} emissive={em} emissiveIntensity={ei} />
      </RoundedBox>

      {/* Glossy brass/cream freezer & fridge handles */}
      {[
        { y: 1.34, h: 0.24 },
        { y: 0.82, h: 0.34 }
      ].map((hdl, idx) => (
        <group key={idx} position={[handleX, hdl.y, frontZ + 0.048]}>
          <mesh>
            <cylinderGeometry args={[0.021, 0.021, hdl.h, 12]} />
            <meshStandardMaterial color="#F7DFAC" roughness={0.26} metalness={0.45} emissive={em} emissiveIntensity={ei * 0.5} />
          </mesh>
          <mesh position={[0, hdl.h / 2, 0]}>
            <sphereGeometry args={[0.022, 10, 8]} />
            <meshStandardMaterial color="#F7DFAC" roughness={0.26} metalness={0.45} />
          </mesh>
          <mesh position={[0, -hdl.h / 2, 0]}>
            <sphereGeometry args={[0.022, 10, 8]} />
            <meshStandardMaterial color="#F7DFAC" roughness={0.26} metalness={0.45} />
          </mesh>
          {[-hdl.h / 2 + 0.03, hdl.h / 2 - 0.03].map((oy, j) => (
            <mesh key={j} position={[0, oy, -0.022]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.015, 0.015, 0.045, 8]} />
              <meshStandardMaterial color="#D9B675" roughness={0.3} metalness={0.5} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Cute coral heart magnet on freezer door */}
      <group position={[-0.12, 1.38, frontZ + 0.03]} scale={0.9}>
        <mesh position={[-0.032, 0.02, 0]}><sphereGeometry args={[0.038, 10, 8]} /><meshStandardMaterial color="#F08CA2" roughness={0.38} /></mesh>
        <mesh position={[0.032, 0.02, 0]}><sphereGeometry args={[0.038, 10, 8]} /><meshStandardMaterial color="#F08CA2" roughness={0.38} /></mesh>
        <mesh position={[0, -0.025, 0]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.06, 0.06, 0.03]} /><meshStandardMaterial color="#F08CA2" roughness={0.38} /></mesh>
      </group>

      {/* Cute golden paw magnet + pastel memo note on main fridge door */}
      <group position={[-0.1, 0.78, frontZ + 0.03]}>
        <mesh scale={[1, 0.9, 0.35]}><sphereGeometry args={[0.045, 10, 8]} /><meshStandardMaterial color="#F5C451" roughness={0.38} /></mesh>
        {[[-0.042, 0.048], [-0.014, 0.068], [0.018, 0.066], [0.044, 0.044]].map(([tx, ty], i) => (
          <mesh key={i} position={[tx, ty, 0]} scale={[1, 1, 0.35]}>
            <sphereGeometry args={[0.018, 8, 6]} />
            <meshStandardMaterial color="#F5C451" roughness={0.38} />
          </mesh>
        ))}
      </group>
      <mesh position={[-0.15, 0.56, frontZ + 0.028]} rotation={[0, 0, -0.08]}>
        <boxGeometry args={[0.16, 0.14, 0.01]} />
        <meshStandardMaterial color="#FFF3C8" roughness={0.85} />
      </mesh>
      <mesh position={[-0.15, 0.615, frontZ + 0.035]}>
        <sphereGeometry args={[0.019, 8, 8]} />
        <meshStandardMaterial color="#DF7A68" roughness={0.38} />
      </mesh>

      {/* Retro top badge trim */}
      <RoundedBox args={[0.16, 0.038, 0.02]} radius={0.015} smoothness={2} position={[0, 1.56, frontZ + 0.028]}>
        <meshStandardMaterial color="#FFF6E5" roughness={0.3} metalness={0.35} />
      </RoundedBox>
    </group>
  );
}

