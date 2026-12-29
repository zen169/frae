import { Fragment, useRef } from 'react';
import { createPortal, useFrame } from '@react-three/fiber';
import type { Mesh, MeshStandardMaterial } from 'three';
import { BATHROOM_CONFIG, type DirtSpotDef } from '../../config/bathroomConfig';
import type { FreyaNodeMap } from '../../utils/loadCustomGlb';

interface FreyaDirtSpotsProps {
  nodes: FreyaNodeMap;
  cleanliness: number;
  dirtFadeRef?: React.MutableRefObject<number[]>;
  dirtMeshRefs?: React.MutableRefObject<(Mesh | null)[]>;
  isCustomGlb?: boolean;
}

const TARGET_NODES = ['Head', 'Body', 'Paw_FL', 'Paw_FR', 'Paw_BL', 'Paw_BR'] as const;

function resolveTier(cleanliness: number): { maxTier: 0 | 1 | 2 | 3; opacity: number } {
  const dt = BATHROOM_CONFIG.dirtTiers;
  if (cleanliness >= dt.cleanThreshold) return { maxTier: 0, opacity: 0 };
  if (cleanliness >= dt.lightThreshold) return { maxTier: 1, opacity: dt.opacityLight };
  if (cleanliness >= dt.noticeableThreshold) return { maxTier: 2, opacity: dt.opacityNoticeable };
  return { maxTier: 3, opacity: dt.opacityHeavy };
}

function SmudgePatch({ spot, spotIdx, opacity, meshRefs }: {
  spot: DirtSpotDef;
  spotIdx: number;
  opacity: number;
  meshRefs: React.MutableRefObject<(Mesh | null)[]>;
}) {
  return (
    <mesh
      ref={(el) => { meshRefs.current[spotIdx] = el; }}
      position={spot.pos}
      rotation={spot.rot}
      scale={spot.scale}
      userData={{ ignoreSoapRaycast: true }}
    >
      <sphereGeometry args={[1, 12, 10]} />
      <meshStandardMaterial
        color={spot.color}
        roughness={0.96}
        metalness={0}
        transparent
        opacity={opacity}
        depthWrite={false}
      />
    </mesh>
  );
}

/**
 * Portals organic muddy/dirt smudge patches directly onto `Head`, `Body`, and `Paw_*`
 * with per-spot rinse fading driven by `dirtFadeRef` when the water stream sweeps across them.
 */
export function FreyaDirtSpots({ nodes, cleanliness, dirtFadeRef, dirtMeshRefs, isCustomGlb = false }: FreyaDirtSpotsProps) {
  const localMeshRefs = useRef<(Mesh | null)[]>([]);
  const refs = dirtMeshRefs ?? localMeshRefs;
  const { maxTier, opacity } = resolveTier(cleanliness);

  useFrame(() => {
    if (maxTier === 0) return;
    BATHROOM_CONFIG.dirtSpots.forEach((spot, idx) => {
      const m = refs.current[idx];
      if (!m || spot.tier > maxTier) return;
      const fade = dirtFadeRef?.current[idx] ?? 0;
      const nextOp = opacity * Math.max(0, 1 - fade);
      m.visible = nextOp > 0.015;
      const mat = m.material as MeshStandardMaterial;
      if (mat) mat.opacity = nextOp;
    });
  });

  if (maxTier === 0) return null;

  return (
    <>
      {TARGET_NODES.map((nodeName) => {
        const target = isCustomGlb && nodeName === 'Body' ? (nodes.Anchor_Outfit ?? nodes.Body) : nodes[nodeName];
        if (isCustomGlb && nodeName !== 'Body') return null;
        const indexedSpots = BATHROOM_CONFIG.dirtSpots
          .map((spot, spotIdx) => ({ spot, spotIdx }))
          .filter(({ spot }) => spot.node === nodeName && spot.tier <= maxTier);
        if (!target || indexedSpots.length === 0) return null;
        return (
          <Fragment key={nodeName}>
            {createPortal(
              <>
                {indexedSpots.map(({ spot, spotIdx }) => (
                  <SmudgePatch key={`${nodeName}-${spotIdx}`} spot={spot} spotIdx={spotIdx} opacity={opacity} meshRefs={refs} />
                ))}
              </>,
              target
            )}
          </Fragment>
        );
      })}
    </>
  );
}
