import { useEffect, type ReactNode } from 'react';
import { createPortal } from '@react-three/fiber';
import { MeshStandardMaterial, type Object3D } from 'three';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { EquippedWardrobe, FreyaNodeName } from '../../types/game';
import type { FreyaNodeMap } from '../../utils/loadCustomGlb';
import { getOutfitById, type OutfitItemDef } from '../../utils/outfitCatalog';
import { FreyaOutfitMesh } from './FreyaOutfits';
import { OptionalGlbSlot } from './OptionalGlbSlot';

interface FreyaAccessoriesProps {
  nodes: FreyaNodeMap;
  equipped: EquippedWardrobe;
  isCustomGlb?: boolean;
}

/** Exact glTF/Three.js local transform inside `Neck` bone -> world-aligned `(0, 0.818, 0.460)`. */
const NECK_COLLAR_POS: [number, number, number] = [-0.06767, 0.25905, 0];
const NECK_COLLAR_QUAT: [number, number, number, number] = [-0.20491, -0.67677, -0.20491, 0.67677];

function HatMesh({ id, color, accent }: { id: string; color: string; accent: string }) {
  if (id === 'hat_crown') {
    return (
      <group>
        <mesh position={[0, 0.056, 0]}>
          <cylinderGeometry args={[0.125, 0.104, 0.112, 18, 1, true]} />
          <meshStandardMaterial color={color} metalness={0.66} roughness={0.24} side={2} />
        </mesh>
        <mesh position={[0, 0.01, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.104, 0.013, 10, 22]} />
          <meshStandardMaterial color={color} metalness={0.68} roughness={0.22} />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => {
          const ang = (i / 5) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.sin(ang) * 0.115, 0.132, Math.cos(ang) * 0.115]}>
              <coneGeometry args={[0.028, 0.062, 4]} />
              <meshStandardMaterial color={color} metalness={0.66} roughness={0.24} />
            </mesh>
          );
        })}
        <mesh position={[0, 0.056, 0.118]}>
          <sphereGeometry args={[0.024, 10, 8]} />
          <meshStandardMaterial color={accent} roughness={0.18} metalness={0.22} />
        </mesh>
      </group>
    );
  }
  if (id === 'hat_bow') {
    return (
      <group>
        <mesh position={[-0.062, 0.022, 0]} scale={[1.12, 0.72, 0.56]}>
          <sphereGeometry args={[0.06, 14, 12]} />
          <meshStandardMaterial color={color} roughness={0.48} />
        </mesh>
        <mesh position={[0.062, 0.022, 0]} scale={[1.12, 0.72, 0.56]}>
          <sphereGeometry args={[0.06, 14, 12]} />
          <meshStandardMaterial color={color} roughness={0.48} />
        </mesh>
        <mesh position={[0, 0.022, 0.008]}>
          <sphereGeometry args={[0.028, 12, 10]} />
          <meshStandardMaterial color={accent} roughness={0.42} />
        </mesh>
      </group>
    );
  }
  // Default: Party Hat (bottom rests cleanly on y = 0)
  return (
    <group rotation={[-0.08, 0, 0.06]}>
      <mesh position={[0, 0.125, 0]}>
        <coneGeometry args={[0.104, 0.25, 18]} />
        <meshStandardMaterial color={color} roughness={0.48} />
      </mesh>
      <mesh position={[0, 0.012, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.098, 0.014, 8, 20]} />
        <meshStandardMaterial color={accent} roughness={0.62} />
      </mesh>
      <mesh position={[0, 0.255, 0]}>
        <sphereGeometry args={[0.032, 12, 10]} />
        <meshStandardMaterial color={accent} roughness={0.68} />
      </mesh>
    </group>
  );
}

function GlassesMesh({ id, color, accent }: { id: string; color: string; accent: string }) {
  const isShades = id === 'glasses_shades';
  return (
    <group>
      {([-0.092, 0.092] as const).map((x, idx) => (
        <group key={idx} position={[x, 0, 0]}>
          <mesh>
            <torusGeometry args={[0.056, 0.0095, 10, 24]} />
            <meshStandardMaterial color={color} roughness={0.34} metalness={isShades ? 0.3 : 0.12} />
          </mesh>
          <mesh position={[0, 0, -0.003]}>
            <circleGeometry args={[0.052, 20]} />
            <meshStandardMaterial color={accent} transparent opacity={isShades ? 0.9 : 0.32} roughness={0.12} metalness={0.22} />
          </mesh>
          {/* Slender temple arm reaching gently back along Freya's temples */}
          <mesh position={[Math.sign(x) * 0.062, 0.006, -0.088]} rotation={[0, Math.sign(x) * 0.16, 0]}>
            <boxGeometry args={[0.009, 0.011, 0.175]} />
            <meshStandardMaterial color={color} roughness={0.34} metalness={0.18} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.008, 0.004]}>
        <boxGeometry args={[0.082, 0.013, 0.014]} />
        <meshStandardMaterial color={color} roughness={0.34} />
      </mesh>
    </group>
  );
}

/** Fitted 3D collar + gold tag for `freya.glb` (world-aligned around `Neck` so visible in Stand/Sit/Lay). */
function FittedCollarMesh({ color, tagColor }: { color: string; tagColor: string }) {
  return (
    <group>
      <mesh rotation={[Math.PI / 2 + 0.3, 0, 0]} scale={[0.194, 0.226, 0.2]}>
        <torusGeometry args={[1, 0.125, 14, 34]} />
        <meshStandardMaterial color={color} roughness={0.48} metalness={0.04} />
      </mesh>
      {/* Metal jump ring + shiny circular gold name tag resting cleanly on front chest ruff */}
      <mesh position={[0, -0.084, 0.226]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.018, 0.005, 8, 16]} />
        <meshStandardMaterial color="#F5C451" metalness={0.78} roughness={0.22} />
      </mesh>
      <mesh position={[0, -0.124, 0.232]} rotation={[Math.PI / 2 - 0.14, 0, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.015, 20]} />
        <meshStandardMaterial color={tagColor} metalness={0.72} roughness={0.24} />
      </mesh>
    </group>
  );
}

function resolveAttachNode(nodes: FreyaNodeMap, target: OutfitItemDef['attachTo']): { node: Object3D; needsNeckCollarFrame: boolean } | null {
  if (target === 'Anchor_Collar') {
    if (nodes.Anchor_Collar) return { node: nodes.Anchor_Collar, needsNeckCollarFrame: false };
    if (nodes.Neck) return { node: nodes.Neck, needsNeckCollarFrame: true };
    return null;
  }
  const direct = nodes[target];
  if (direct) return { node: direct, needsNeckCollarFrame: false };
  if (target === 'Anchor_Outfit' && nodes.Body) return { node: nodes.Body, needsNeckCollarFrame: false };
  if ((target === 'Anchor_Hat' || target === 'Anchor_Glasses') && nodes.Head) return { node: nodes.Head, needsNeckCollarFrame: false };
  return null;
}

function renderPortalItem(def: OutfitItemDef | null, nodes: FreyaNodeMap, fallback: ReactNode, allowNeckPortal = true) {
  if (!def) return null;
  const resolved = resolveAttachNode(nodes, def.attachTo);
  if (!resolved) return null;
  if (resolved.needsNeckCollarFrame && !allowNeckPortal) return null;

  const content = (
    <group position={def.offset} rotation={def.rotation} scale={def.scale}>
      <OptionalGlbSlot glbPath={def.glbPath} label={`CustomOutfit_${def.id}`} fallback={fallback} />
    </group>
  );
  const wrapped = resolved.needsNeckCollarFrame ? (
    <group position={NECK_COLLAR_POS} quaternion={NECK_COLLAR_QUAT}>{content}</group>
  ) : content;
  return createPortal(wrapped, resolved.node);
}

/**
 * Portals JSON-driven hats, glasses, collars, and outfits (built-in OR custom `.glb`)
 * cleanly onto `freya.glb` (or the built-in template fallback).
 */
export function FreyaAccessories({ nodes, equipped, isCustomGlb = false }: FreyaAccessoriesProps) {
  const hat = getOutfitById(equipped.hat);
  const glasses = getOutfitById(equipped.glasses);
  const collar = getOutfitById(equipped.collar);
  const outfit = getOutfitById(equipped.outfit);
  const hasSeparateCollarMesh = Boolean(nodes['Collar' as FreyaNodeName]);

  // Built-in template fallback keeps tinting its sculpted `Collar` mesh directly.
  useEffect(() => {
    const collarNode = nodes['Collar' as FreyaNodeName];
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
      {hat && renderPortalItem(hat, nodes, <HatMesh id={hat.id} color={hat.color} accent={hat.accentColor ?? '#FFE599'} />)}
      {glasses && renderPortalItem(glasses, nodes, <GlassesMesh id={glasses.id} color={glasses.color} accent={glasses.accentColor ?? '#CBE8FF'} />)}
      {collar && (!hasSeparateCollarMesh || Boolean(collar.glbPath)) && renderPortalItem(
        collar,
        nodes,
        <FittedCollarMesh color={collar.color} tagColor="#F5C451" />,
        isCustomGlb || !hasSeparateCollarMesh
      )}
      {outfit && renderPortalItem(
        outfit,
        nodes,
        <FreyaOutfitMesh id={outfit.id} color={outfit.color} accent={outfit.accentColor ?? '#FFF3E2'} isCustomGlb={isCustomGlb} />
      )}
    </>
  );
}
