import { Fragment } from 'react';
import { createPortal } from '@react-three/fiber';
import { MeshBasicMaterial, SphereGeometry, type Mesh } from 'three';
import { BATHROOM_CONFIG, type FaceColliderShape } from '../../config/bathroomConfig';
import { FOAM_ATTACH_NODES, type FoamAttachNode } from '../../utils/bathFoamHelpers';
import type { FreyaNodeMap } from '../../utils/loadCustomGlb';

interface BathHitColliders3DProps {
  visible: boolean;
  isCustomGlb: boolean;
  nodes: FreyaNodeMap;
  colliderMapRef: React.MutableRefObject<Map<string, Mesh>>;
}

// Single shared unit sphere geometry & invisible material across all face/ear colliders (zero reallocs).
const SHARED_COLLIDER_GEO = new SphereGeometry(1, 10, 8);
const SHARED_COLLIDER_MAT = new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });

/**
 * Invisible bone-parented FACE-ONLY proxy hit colliders (`Head`, `Ear_L`, `Ear_R`), mounted ONLY in Bath Mode.
 * Sized snugly to `freya.glb`'s actual head/snout/ear geometry with zero body/leg/tail colliders.
 * Uses `transparent opacity={0} depthWrite={false}` (never `visible={false}`) for live-bone raycasting.
 */
export function BathHitColliders3D({ visible, isCustomGlb, nodes, colliderMapRef }: BathHitColliders3DProps) {
  if (!visible) return null;
  const table: Partial<Record<FoamAttachNode, readonly FaceColliderShape[]>> = isCustomGlb
    ? BATHROOM_CONFIG.faceColliders.glb
    : BATHROOM_CONFIG.faceColliders.template;

  return (
    <>
      {FOAM_ATTACH_NODES.map((nodeName) => {
        const target = nodes[nodeName];
        const shapes = table[nodeName];
        if (!target || !shapes) return null;
        return (
          <Fragment key={nodeName}>
            {createPortal(
              <>
                {shapes.map((s) => (
                  <mesh
                    key={s.key}
                    position={s.pos}
                    scale={s.scale}
                    geometry={SHARED_COLLIDER_GEO}
                    material={SHARED_COLLIDER_MAT}
                    userData={{ bathAttachNode: nodeName, ignoreSoapRaycast: false }}
                    ref={(el) => {
                      if (el) colliderMapRef.current.set(s.key, el);
                      else colliderMapRef.current.delete(s.key);
                    }}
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
