import { Fragment, useRef } from 'react';
import { createPortal } from '@react-three/fiber';
import type { Mesh } from 'three';
import { BATHROOM_CONFIG } from '../../config/bathroomConfig';
import { useBathInteraction, type FoamAttachNode, type FoamBubble } from '../../hooks/useBathInteraction';
import type { ActiveSoapDragRef } from '../../hooks/useBathSession';
import { FOAM_ATTACH_NODES } from '../../utils/bathFoamHelpers';
import type { FreyaNodeMap } from '../../utils/loadCustomGlb';
import { BathHitColliders3D } from './BathHitColliders3D';

interface BathFoam3DProps {
  visible: boolean;
  isCustomGlb: boolean;
  sessionEpoch: number;
  cleanliness: number;
  soundMuted: boolean;
  nodes: FreyaNodeMap;
  soapDragRef: React.MutableRefObject<ActiveSoapDragRef | null>;
  showerXLocalRef: React.MutableRefObject<number>;
  isSprayingRef: React.MutableRefObject<boolean>;
  isBeingSoapedRef: React.MutableRefObject<boolean>;
  scrubWiggleRef: React.MutableRefObject<number>;
  dirtFadeRef: React.MutableRefObject<number[]>;
  dirtMeshRefs: React.MutableRefObject<(Mesh | null)[]>;
  onHasToRinseChange: (has: boolean) => void;
  onCompleteRinse: (soapName: string) => void;
}

/**
 * Mounts invisible bone-parented proxy hit colliders (Bath Mode only) and portals
 * opaque connected multi-sphere cloud-foam clusters onto Freya's live bones.
 */
export function BathFoam3D(props: BathFoam3DProps) {
  const colliderMapRef = useRef<Map<string, Mesh>>(new Map());
  const { bubbles, bubbleGroupRefs } = useBathInteraction({ ...props, colliderMapRef });
  const fm = BATHROOM_CONFIG.foam;

  if (!props.visible) return null;

  const byNode = new Map<FoamAttachNode, FoamBubble[]>();
  for (const b of bubbles) {
    const arr = byNode.get(b.nodeName);
    if (arr) arr.push(b); else byNode.set(b.nodeName, [b]);
  }

  return (
    <>
      <BathHitColliders3D
        visible={props.visible}
        isCustomGlb={props.isCustomGlb}
        nodes={props.nodes}
        colliderMapRef={colliderMapRef}
      />
      {FOAM_ATTACH_NODES.map((nodeName) => {
        const target = props.nodes[nodeName];
        const list = byNode.get(nodeName);
        if (!target || !list || list.length === 0) return null;
        return (
          <Fragment key={nodeName}>
            {createPortal(
              <>
                {list.map((b) => (
                  <group
                    key={b.id}
                    position={b.localPos}
                    scale={0.001}
                    userData={{ ignoreSoapRaycast: true }}
                    ref={(el) => {
                      if (el) bubbleGroupRefs.current.set(b.id, el);
                      else bubbleGroupRefs.current.delete(b.id);
                    }}
                  >
                    {b.lobes.map((lobe, idx) => (
                      <mesh key={idx} position={lobe.pos} userData={{ ignoreSoapRaycast: true }}>
                        <sphereGeometry args={[lobe.r, 12, 10]} />
                        <meshStandardMaterial
                          color={b.color}
                          emissive={b.highlight}
                          emissiveIntensity={0.14}
                          roughness={fm.roughness}
                          metalness={fm.metalness}
                          transparent={false}
                        />
                      </mesh>
                    ))}
                  </group>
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
