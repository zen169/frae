import { Fragment, useEffect, useMemo, useRef } from 'react';
import { createPortal, useFrame } from '@react-three/fiber';
import type { CanvasTexture, Mesh, MeshStandardMaterial, PlaneGeometry } from 'three';
import { BATHROOM_CONFIG, type DirtSpotDef } from '../../config/bathroomConfig';
import type { FreyaNodeMap } from '../../utils/loadCustomGlb';
import { createCurvedSplatGeometry, createMudSplatterTexture } from '../../utils/mudSplatterAssets';

interface FreyaDirtSpotsProps {
  nodes: FreyaNodeMap;
  cleanliness: number;
  dirtFadeRef?: React.MutableRefObject<number[]>;
  dirtMeshRefs?: React.MutableRefObject<(Mesh | null)[]>;
  isCustomGlb?: boolean;
}

const TARGET_NODES = [
  'Head', 'Neck', 'Spine', 'Body', 'Leg_FL', 'Leg_FR', 'Leg_BL', 'Leg_BR', 'Paw_FL', 'Paw_FR', 'Paw_BL', 'Paw_BR'
] as const;

function resolveTier(cleanliness: number): { maxTier: 0 | 1 | 2 | 3; opacity: number } {
  const dt = BATHROOM_CONFIG.dirtTiers;
  if (cleanliness >= dt.cleanThreshold) return { maxTier: 0, opacity: 0 };
  if (cleanliness >= dt.lightThreshold) return { maxTier: 1, opacity: dt.opacityLight };
  if (cleanliness >= dt.noticeableThreshold) return { maxTier: 2, opacity: dt.opacityNoticeable };
  return { maxTier: 3, opacity: dt.opacityHeavy };
}

function SplatterPatch({
  spot, spotIdx, opacity, geo, tex, meshRefs
}: {
  spot: DirtSpotDef;
  spotIdx: number;
  opacity: number;
  geo: PlaneGeometry;
  tex: CanvasTexture;
  meshRefs: React.MutableRefObject<(Mesh | null)[]>;
}) {
  return (
    <group position={spot.pos} rotation={spot.rot}>
      <mesh
        ref={(el) => { meshRefs.current[spotIdx] = el; }}
        geometry={geo}
        rotation={[0, 0, spot.spin]}
        scale={spot.scale}
        userData={{ ignoreSoapRaycast: true }}
      >
        <meshStandardMaterial
          map={tex}
          color={spot.color}
          roughness={0.92}
          metalness={0}
          transparent
          opacity={opacity}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>
    </group>
  );
}

/**
 * Portals 32 organic curved mud-splatter decals directly onto `freya.glb` bones
 * (`Head`, `Neck`, `Spine`, `Body`, `Leg_*`, `Paw_*`), scaling smoothly with `cleanliness`
 * and fading out cleanly per-spot when rinsed beneath the overhead shower.
 */
export function FreyaDirtSpots({ nodes, cleanliness, dirtFadeRef, dirtMeshRefs, isCustomGlb = false }: FreyaDirtSpotsProps) {
  const localMeshRefs = useRef<(Mesh | null)[]>([]);
  const refs = dirtMeshRefs ?? localMeshRefs;
  const { maxTier, opacity } = resolveTier(cleanliness);

  const assets = useMemo(() => ({
    geo: createCurvedSplatGeometry(),
    textures: [
      createMudSplatterTexture(0),
      createMudSplatterTexture(1),
      createMudSplatterTexture(2)
    ] as readonly CanvasTexture[]
  }), []);

  useEffect(() => () => {
    assets.geo.dispose();
    assets.textures.forEach((tx) => tx.dispose());
  }, [assets]);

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
        const target = nodes[nodeName];
        if (!target) return null;
        // Built-in legacy template lacks GLB bone orientations, so only attach torso fallback when not custom GLB.
        if (!isCustomGlb && nodeName !== 'Body') return null;
        const indexedSpots = BATHROOM_CONFIG.dirtSpots
          .map((spot, spotIdx) => ({ spot, spotIdx }))
          .filter(({ spot }) => spot.node === nodeName && spot.tier <= maxTier);
        if (indexedSpots.length === 0) return null;
        return (
          <Fragment key={nodeName}>
            {createPortal(
              <>
                {indexedSpots.map(({ spot, spotIdx }) => (
                  <SplatterPatch
                    key={`${nodeName}-${spotIdx}`}
                    spot={spot}
                    spotIdx={spotIdx}
                    opacity={opacity}
                    geo={assets.geo}
                    tex={assets.textures[spot.variant]}
                    meshRefs={refs}
                  />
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
