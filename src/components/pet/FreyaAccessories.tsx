import { createPortal } from '@react-three/fiber';
import { MeshStandardMaterial, type Object3D } from 'three';
import { useEffect } from 'react';
import { SHOP_ITEMS } from '../../config/shopConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { EquippedWardrobe, FreyaNodeName } from '../../types/game';
import type { FreyaNodeMap } from '../../utils/loadCustomGlb';
import { FreyaOutfitMesh } from './FreyaOutfits';

interface FreyaAccessoriesProps {
  nodes: FreyaNodeMap;
  equipped: EquippedWardrobe;
  isCustomGlb?: boolean;
}

function getItem(id: string | null) {
  return id ? SHOP_ITEMS.find((i) => i.id === id) ?? null : null;
}

function HatMesh({ id, color, accent }: { id: string; color: string; accent: string }) {
  if (id === 'hat_crown') {
    return (
      <group position={[0, 0.015, 0]} scale={0.72}>
        <mesh>
          <cylinderGeometry args={[0.17, 0.14, 0.13, 18, 1, true]} />
          <meshStandardMaterial color={color} metalness={0.65} roughness={0.25} side={2} />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => {
          const ang = (i / 5) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.sin(ang) * 0.155, 0.09, Math.cos(ang) * 0.155]}>
              <coneGeometry args={[0.04, 0.08, 4]} />
              <meshStandardMaterial color={color} metalness={0.65} roughness={0.25} />
            </mesh>
          );
        })}
        <mesh position={[0, 0.01, 0.155]}>
          <sphereGeometry args={[0.028, 10, 8]} />
          <meshStandardMaterial color={accent} roughness={0.2} metalness={0.2} />
        </mesh>
      </group>
    );
  }
  if (id === 'hat_bow') {
    return (
      <group position={[0.115, -0.015, 0.04]} rotation={[0.1, 0.25, -0.35]} scale={0.74}>
        <mesh position={[-0.08, 0, 0]} scale={[1.1, 0.72, 0.55]}>
          <sphereGeometry args={[0.075, 14, 12]} />
          <meshStandardMaterial color={color} roughness={0.5} />
        </mesh>
        <mesh position={[0.08, 0, 0]} scale={[1.1, 0.72, 0.55]}>
          <sphereGeometry args={[0.075, 14, 12]} />
          <meshStandardMaterial color={color} roughness={0.5} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.036, 12, 10]} />
          <meshStandardMaterial color={accent} roughness={0.45} />
        </mesh>
      </group>
    );
  }
  // Default: party hat
  return (
    <group position={[0, 0.075, -0.01]} rotation={[-0.08, 0, 0.08]} scale={0.72}>
      <mesh>
        <coneGeometry args={[0.13, 0.28, 18]} />
        <meshStandardMaterial color={color} roughness={0.48} />
      </mesh>
      <mesh position={[0, 0.155, 0]}>
        <sphereGeometry args={[0.038, 12, 10]} />
        <meshStandardMaterial color={accent} roughness={0.7} />
      </mesh>
    </group>
  );
}

function GlassesMesh({ id, color, accent }: { id: string; color: string; accent: string }) {
  const isShades = id === 'glasses_shades';
  return (
    <group position={[0, 0, 0.025]} scale={0.73}>
      {[-0.145, 0.145].map((x, idx) => (
        <group key={idx} position={[x, 0, 0]}>
          <mesh>
            <torusGeometry args={[0.082, 0.015, 10, 22]} />
            <meshStandardMaterial color={color} roughness={0.35} metalness={isShades ? 0.3 : 0.1} />
          </mesh>
          <mesh position={[0, 0, -0.004]}>
            <circleGeometry args={[0.074, 20]} />
            <meshStandardMaterial
              color={accent}
              transparent
              opacity={isShades ? 0.88 : 0.35}
              roughness={0.12}
              metalness={0.2}
            />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.01, 0]}>
        <boxGeometry args={[0.13, 0.02, 0.02]} />
        <meshStandardMaterial color={color} roughness={0.35} />
      </mesh>
    </group>
  );
}

/**
 * Portals equipped 3D accessories straight into Anchor_Hat / Anchor_Glasses
 * and tints the Collar strap on BOTH FreyaTemplate and custom /models/freya.glb.
 */
export function FreyaAccessories({ nodes, equipped, isCustomGlb = false }: FreyaAccessoriesProps) {
  const hat = getItem(equipped.hat);
  const glasses = getItem(equipped.glasses);
  const collar = getItem(equipped.collar);
  const outfit = getItem(equipped.outfit);

  useEffect(() => {
    const collarNode: Object3D | undefined = nodes['Collar' as FreyaNodeName];
    if (!collarNode) return;
    const strapColor = collar ? collar.color : THEME_CONFIG.freya.collarStrap;
    let firstMeshDone = false;
    collarNode.traverse((child) => {
      if (firstMeshDone) return;
      const mesh = child as { isMesh?: boolean; material?: unknown };
      if (mesh.isMesh && mesh.material instanceof MeshStandardMaterial) {
        mesh.material.color.set(strapColor);
        firstMeshDone = true;
      }
    });
  }, [nodes, collar]);

  return (
    <>
      {hat && nodes.Anchor_Hat &&
        createPortal(
          <group position={isCustomGlb ? [0, -0.02, 0.01] : [0, 0, 0]} scale={isCustomGlb ? 1.05 : 1}>
            <HatMesh id={hat.id} color={hat.color} accent={hat.accentColor ?? '#FFE599'} />
          </group>,
          nodes.Anchor_Hat
        )}
      {glasses && nodes.Anchor_Glasses &&
        createPortal(
          <group position={isCustomGlb ? [0, 0.0, 0.025] : [0, 0, 0]} scale={isCustomGlb ? 0.96 : 1}>
            <GlassesMesh id={glasses.id} color={glasses.color} accent={glasses.accentColor ?? '#CBE8FF'} />
          </group>,
          nodes.Anchor_Glasses
        )}
      {outfit && (nodes.Anchor_Outfit ?? nodes.Body) &&
        createPortal(
          <group position={isCustomGlb ? [0, 0.02, 0.01] : [0, 0, 0]} scale={isCustomGlb ? [1.14, 1.08, 1.24] : [1, 1, 1]}>
            <FreyaOutfitMesh id={outfit.id} color={outfit.color} accent={outfit.accentColor ?? '#FFF3E2'} />
          </group>,
          (nodes.Anchor_Outfit ?? nodes.Body)!
        )}
    </>
  );
}

