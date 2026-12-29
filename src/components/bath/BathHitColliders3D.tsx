import { Fragment } from 'react';
import { createPortal } from '@react-three/fiber';
import type { Mesh } from 'three';
import type { FoamAttachNode } from '../../utils/bathFoamHelpers';
import type { FreyaNodeMap } from '../../utils/loadCustomGlb';

interface ColliderShape {
  key: string;
  kind: 'sphere' | 'capsule';
  pos: [number, number, number];
  args: [number, number, number] | [number, number, number, number];
}

interface BathHitColliders3DProps {
  visible: boolean;
  isCustomGlb: boolean;
  nodes: FreyaNodeMap;
  colliderMapRef: React.MutableRefObject<Map<string, Mesh>>;
}

/**
 * Bone-parented proxy hit shapes matched to `public/models/freya.glb`'s live standing skeleton
 * (local +Y runs along each Blender bone from head to tail).
 */
const GLB_COLLIDERS: Partial<Record<FoamAttachNode, readonly ColliderShape[]>> = {
  Head: [
    { key: 'Head-cranium', kind: 'sphere', pos: [0, 0.2, 0], args: [0.24, 12, 10] },
    { key: 'Head-snout', kind: 'sphere', pos: [-0.17, 0.27, 0], args: [0.145, 10, 8] }
  ],
  Ear_L: [{ key: 'Ear_L-0', kind: 'capsule', pos: [0, 0.13, 0], args: [0.085, 0.16, 4, 8] }],
  Ear_R: [{ key: 'Ear_R-0', kind: 'capsule', pos: [0, 0.13, 0], args: [0.085, 0.16, 4, 8] }],
  Neck: [{ key: 'Neck-0', kind: 'capsule', pos: [0, 0.14, 0], args: [0.18, 0.16, 4, 10] }],
  Spine: [{ key: 'Spine-0', kind: 'capsule', pos: [0, 0.12, 0], args: [0.23, 0.2, 4, 10] }],
  Body: [
    { key: 'Body-torso', kind: 'capsule', pos: [0, 0.12, 0], args: [0.23, 0.22, 4, 10] },
    { key: 'Body-rump', kind: 'sphere', pos: [0, -0.06, 0], args: [0.22, 10, 8] }
  ],
  Tail: [{ key: 'Tail-0', kind: 'capsule', pos: [0, 0.12, 0], args: [0.08, 0.18, 4, 8] }],
  Tail_Mid: [{ key: 'Tail_Mid-0', kind: 'capsule', pos: [0, 0.1, 0], args: [0.085, 0.15, 4, 8] }],
  Tail_Tip: [{ key: 'Tail_Tip-0', kind: 'sphere', pos: [0, 0.08, 0], args: [0.09, 8, 8] }],
  Leg_FL: [{ key: 'Leg_FL-0', kind: 'capsule', pos: [0, 0.13, 0], args: [0.095, 0.17, 4, 8] }],
  Leg_FR: [{ key: 'Leg_FR-0', kind: 'capsule', pos: [0, 0.13, 0], args: [0.095, 0.17, 4, 8] }],
  Paw_FL: [{ key: 'Paw_FL-0', kind: 'capsule', pos: [0, 0.12, 0], args: [0.095, 0.15, 4, 8] }],
  Paw_FR: [{ key: 'Paw_FR-0', kind: 'capsule', pos: [0, 0.12, 0], args: [0.095, 0.15, 4, 8] }],
  Leg_BL: [{ key: 'Leg_BL-0', kind: 'capsule', pos: [0, 0.17, 0], args: [0.115, 0.22, 4, 8] }],
  Leg_BR: [{ key: 'Leg_BR-0', kind: 'capsule', pos: [0, 0.17, 0], args: [0.115, 0.22, 4, 8] }],
  Paw_BL: [{ key: 'Paw_BL-0', kind: 'capsule', pos: [0, 0.11, 0], args: [0.095, 0.14, 4, 8] }],
  Paw_BR: [{ key: 'Paw_BR-0', kind: 'capsule', pos: [0, 0.11, 0], args: [0.095, 0.14, 4, 8] }]
};

const TEMPLATE_COLLIDERS: Partial<Record<FoamAttachNode, readonly ColliderShape[]>> = {
  Head: [
    { key: 'Head-cranium', kind: 'sphere', pos: [0, 0.115, 0.02], args: [0.24, 12, 10] },
    { key: 'Head-snout', kind: 'sphere', pos: [0, 0.05, 0.17], args: [0.13, 10, 8] }
  ],
  Body: [{ key: 'Body-torso', kind: 'capsule', pos: [0, 0.02, 0], args: [0.2, 0.34, 4, 10] }],
  Neck: [{ key: 'Neck-0', kind: 'sphere', pos: [0, 0.1, 0.05], args: [0.16, 10, 8] }],
  Leg_FL: [{ key: 'Leg_FL-0', kind: 'capsule', pos: [0, -0.11, 0], args: [0.085, 0.16, 4, 8] }],
  Leg_FR: [{ key: 'Leg_FR-0', kind: 'capsule', pos: [0, -0.11, 0], args: [0.085, 0.16, 4, 8] }],
  Leg_BL: [{ key: 'Leg_BL-0', kind: 'capsule', pos: [0, -0.12, 0], args: [0.095, 0.18, 4, 8] }],
  Leg_BR: [{ key: 'Leg_BR-0', kind: 'capsule', pos: [0, -0.12, 0], args: [0.095, 0.18, 4, 8] }],
  Tail: [{ key: 'Tail-0', kind: 'capsule', pos: [0, 0.12, -0.05], args: [0.075, 0.2, 4, 8] }]
};

const COLLIDER_NODES = Object.keys(GLB_COLLIDERS) as FoamAttachNode[];

/**
 * Invisible bone-parented proxy hit colliders (mounted ONLY in Bath Mode).
 * Uses `transparent opacity={0} depthWrite={false}` (never `visible={false}`) so Three.js raycasting
 * hits Freya's live animated bones reliably instead of bind-pose-only `SkinnedMesh` geometry!
 */
export function BathHitColliders3D({ visible, isCustomGlb, nodes, colliderMapRef }: BathHitColliders3DProps) {
  if (!visible) return null;
  const table = isCustomGlb ? GLB_COLLIDERS : TEMPLATE_COLLIDERS;

  return (
    <>
      {COLLIDER_NODES.map((nodeName) => {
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
                    userData={{ bathAttachNode: nodeName, ignoreSoapRaycast: false }}
                    ref={(el) => {
                      if (el) colliderMapRef.current.set(s.key, el);
                      else colliderMapRef.current.delete(s.key);
                    }}
                  >
                    {s.kind === 'sphere' ? (
                      <sphereGeometry args={s.args as [number, number, number]} />
                    ) : (
                      <capsuleGeometry args={s.args as [number, number, number, number]} />
                    )}
                    <meshBasicMaterial transparent opacity={0} depthWrite={false} />
                  </mesh>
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

