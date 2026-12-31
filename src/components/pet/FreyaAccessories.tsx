import { useEffect, useMemo, type ReactNode } from 'react';
import { createPortal } from '@react-three/fiber';
import { MeshStandardMaterial, type Object3D, type SkinnedMesh } from 'three';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { EquippedWardrobe, FreyaNodeName } from '../../types/game';
import { getFlatCollarAssets } from '../../utils/freyaCollarGeo';
import { createSyncedSkinnedMesh, findFreyaSkinnedMesh } from '../../utils/freyaSurfaceWrap';
import type { FreyaNodeMap } from '../../utils/loadCustomGlb';
import { getOutfitById, type OutfitItemDef } from '../../utils/outfitCatalog';
import { FreyaOutfitMesh } from './FreyaOutfits';
import { OptionalGlbSlot } from './OptionalGlbSlot';

interface FreyaAccessoriesProps {
  nodes: FreyaNodeMap;
  equipped: EquippedWardrobe;
  isCustomGlb?: boolean;
  freyaRoot?: Object3D | null;
  hideAccessories?: boolean;
}

/** Exact `Stand`-pose alignment converting `Anchor_Outfit` (under `Body`) into `Spine` local space. */
const SPINE_TO_OUTFIT_POS: [number, number, number] = [0.00664, -0.01952, 0];
const SPINE_TO_OUTFIT_QUAT: [number, number, number, number] = [-0.47879, -0.52035, -0.47879, 0.52035];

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

/**
 * Skin-weighted flat contoured cotton collar strap (`0.052m × 0.012m`) hugging `freya.glb`'s
 * mid-neck fur closely across Stand/Sit/Lay/Sleep, with buckle, D-ring, jump ring, and gold tag.
 */
function SkinnedFlatCollar({ color, freyaMesh }: { color: string; freyaMesh: SkinnedMesh }) {
  const bundle = useMemo(() => {
    const assets = getFlatCollarAssets(freyaMesh);
    const strapMat = new MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.02 });
    const metalMat = new MeshStandardMaterial({ color: '#D8DEE6', roughness: 0.24, metalness: 0.85 });
    const tagMat = new MeshStandardMaterial({ color: '#F5C451', roughness: 0.24, metalness: 0.76 });
    return {
      strapMat, metalMat, tagMat,
      strapMesh: createSyncedSkinnedMesh(assets.strapGeo, strapMat, freyaMesh),
      metalMesh: createSyncedSkinnedMesh(assets.metalGeo, metalMat, freyaMesh),
      tagMesh: createSyncedSkinnedMesh(assets.tagGeo, tagMat, freyaMesh)
    };
  }, [color, freyaMesh]);

  useEffect(() => () => {
    bundle.strapMat.dispose();
    bundle.metalMat.dispose();
    bundle.tagMat.dispose();
  }, [bundle]);

  const targetParent = freyaMesh.parent;
  if (!targetParent) return null;

  return createPortal(
    <group name="FreyaFlatCollar_Skinned">
      <primitive object={bundle.strapMesh} />
      <primitive object={bundle.metalMesh} />
      <primitive object={bundle.tagMesh} />
    </group>,
    targetParent
  );
}

function resolveAttachNode(
  nodes: FreyaNodeMap,
  target: OutfitItemDef['attachTo'],
  isCustomGlb: boolean
): { node: Object3D; needsSpineOutfitAlign: boolean } | null {
  if (target === 'Anchor_Collar') {
    const node = nodes.Anchor_Collar ?? nodes.Neck ?? null;
    return node ? { node, needsSpineOutfitAlign: false } : null;
  }
  if (target === 'Spine' || (target === 'Anchor_Outfit' && isCustomGlb && nodes.Spine)) {
    const node = nodes.Spine ?? nodes.Anchor_Outfit ?? nodes.Body ?? null;
    return node ? { node, needsSpineOutfitAlign: node === nodes.Spine } : null;
  }
  const direct = nodes[target]
    ?? (target === 'Anchor_Outfit' ? nodes.Body ?? null : null)
    ?? ((target === 'Anchor_Hat' || target === 'Anchor_Glasses') ? nodes.Head ?? null : null);
  return direct ? { node: direct, needsSpineOutfitAlign: false } : null;
}

function renderPortalItem(def: OutfitItemDef | null, nodes: FreyaNodeMap, fallback: ReactNode, isCustomGlb = false) {
  if (!def) return null;
  const resolved = resolveAttachNode(nodes, def.attachTo, isCustomGlb);
  if (!resolved) return null;
  const inner = (
    <group position={def.offset} rotation={def.rotation} scale={def.scale}>
      <OptionalGlbSlot glbPath={def.glbPath} label={`CustomOutfit_${def.id}`} fallback={fallback} />
    </group>
  );
  const content = resolved.needsSpineOutfitAlign ? (
    <group position={SPINE_TO_OUTFIT_POS} quaternion={SPINE_TO_OUTFIT_QUAT}>{inner}</group>
  ) : inner;
  return createPortal(content, resolved.node);
}

/**
 * Portals JSON-driven hats, glasses, flat cotton collars, and real dog-shirt outfits
 * (built-in skin-weighted `SkinnedMesh` OR custom `.glb`) cleanly onto `freya.glb` or fallback template.
 */
export function FreyaAccessories({
  nodes, equipped, isCustomGlb = false, freyaRoot = null, hideAccessories = false
}: FreyaAccessoriesProps) {
  const hat = getOutfitById(equipped.hat);
  const glasses = getOutfitById(equipped.glasses);
  const collar = getOutfitById(equipped.collar);
  const outfit = getOutfitById(equipped.outfit);

  const freyaMesh = useMemo(
    () => (isCustomGlb ? findFreyaSkinnedMesh(freyaRoot) : null),
    [freyaRoot, isCustomGlb]
  );

  // Built-in template fallback keeps tinting its flat `Collar` strap directly.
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

  // Temporarily hide all equipped items during bath without touching saved GameState!
  if (hideAccessories) return null;

  return (
    <>
      {hat && renderPortalItem(hat, nodes, <HatMesh id={hat.id} color={hat.color} accent={hat.accentColor ?? '#FFE599'} />, isCustomGlb)}
      {glasses && renderPortalItem(glasses, nodes, <GlassesMesh id={glasses.id} color={glasses.color} accent={glasses.accentColor ?? '#CBE8FF'} />, isCustomGlb)}
      {collar && collar.glbPath && renderPortalItem(collar, nodes, null, isCustomGlb)}
      {collar && !collar.glbPath && isCustomGlb && freyaMesh && (
        <SkinnedFlatCollar color={collar.color} freyaMesh={freyaMesh} />
      )}
      {outfit && outfit.glbPath && renderPortalItem(outfit, nodes, null, isCustomGlb)}
      {outfit && !outfit.glbPath && (
        isCustomGlb && freyaMesh ? (
          <FreyaOutfitMesh
            id={outfit.id}
            color={outfit.color}
            accent={outfit.accentColor ?? '#FFF3E2'}
            isCustomGlb
            freyaMesh={freyaMesh}
          />
        ) : (
          renderPortalItem(
            outfit,
            nodes,
            <FreyaOutfitMesh id={outfit.id} color={outfit.color} accent={outfit.accentColor ?? '#FFF3E2'} />,
            false
          )
        )
      )}
    </>
  );
}
