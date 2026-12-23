import { Fragment } from 'react';
import { createPortal } from '@react-three/fiber';
import { BATHROOM_CONFIG, type DirtSpotDef } from '../../config/bathroomConfig';
import type { FreyaNodeMap } from '../../utils/loadCustomGlb';

interface FreyaDirtSpotsProps {
  nodes: FreyaNodeMap;
  cleanliness: number;
}

const TARGET_NODES = ['Head', 'Body', 'Paw_FL', 'Paw_FR', 'Paw_BL', 'Paw_BR'] as const;

function resolveTier(cleanliness: number): { maxTier: 0 | 1 | 2 | 3; opacity: number } {
  const dt = BATHROOM_CONFIG.dirtTiers;
  if (cleanliness >= dt.cleanThreshold) return { maxTier: 0, opacity: 0 };
  if (cleanliness >= dt.lightThreshold) return { maxTier: 1, opacity: dt.opacityLight };
  if (cleanliness >= dt.noticeableThreshold) return { maxTier: 2, opacity: dt.opacityNoticeable };
  return { maxTier: 3, opacity: dt.opacityHeavy };
}

function SmudgePatch({ spot, opacity }: { spot: DirtSpotDef; opacity: number }) {
  return (
    <mesh position={spot.pos} rotation={spot.rot} scale={spot.scale}>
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
 * so both `FreyaTemplate` and custom Blender `/models/freya.glb` models display dirt cleanly.
 */
export function FreyaDirtSpots({ nodes, cleanliness }: FreyaDirtSpotsProps) {
  const { maxTier, opacity } = resolveTier(cleanliness);
  if (maxTier === 0) return null;

  const activeSpots = BATHROOM_CONFIG.dirtSpots.filter((s) => s.tier <= maxTier);
  return (
    <>
      {TARGET_NODES.map((nodeName) => {
        const target = nodes[nodeName];
        const spots = activeSpots.filter((s) => s.node === nodeName);
        if (!target || spots.length === 0) return null;
        return (
          <Fragment key={nodeName}>
            {createPortal(
              <>
                {spots.map((spot, idx) => (
                  <SmudgePatch key={`${nodeName}-${idx}`} spot={spot} opacity={opacity} />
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
