import { Fragment } from 'react';
import { createPortal } from '@react-three/fiber';
import type { Mesh } from 'three';
import { useBathInteraction, type FoamAttachNode, type FoamBubble } from '../../hooks/useBathInteraction';
import type { ActiveSoapDragRef } from '../../hooks/useBathSession';
import type { FreyaNodeMap } from '../../utils/loadCustomGlb';

interface BathFoam3DProps {
  visible: boolean;
  sessionEpoch: number;
  cleanliness: number;
  soundMuted: boolean;
  nodes: FreyaNodeMap;
  soapDragRef: React.MutableRefObject<ActiveSoapDragRef | null>;
  showerXLocalRef: React.MutableRefObject<number>;
  isSprayingRef: React.MutableRefObject<boolean>;
  scrubWiggleRef: React.MutableRefObject<number>;
  dirtFadeRef: React.MutableRefObject<number[]>;
  dirtMeshRefs: React.MutableRefObject<(Mesh | null)[]>;
  onHasToRinseChange: (has: boolean) => void;
  onCompleteRinse: (soapName: string) => void;
}

const PORTAL_NODES: readonly FoamAttachNode[] = [
  'Head', 'Neck', 'Body', 'Ear_L', 'Ear_R',
  'Leg_FL', 'Leg_FR', 'Leg_BL', 'Leg_BR',
  'Paw_FL', 'Paw_FR', 'Paw_BL', 'Paw_BR'
];

/** Renders localized multi-color foam bubbles portaled onto Freya's 3D nodes (each keeping its own spawn-time color). */
export function BathFoam3D(props: BathFoam3DProps) {
  const { bubbles, bubbleMeshRefs } = useBathInteraction(props);
  if (!props.visible || bubbles.length === 0) return null;

  const byNode = new Map<FoamAttachNode, FoamBubble[]>();
  for (const b of bubbles) {
    const arr = byNode.get(b.nodeName);
    if (arr) arr.push(b); else byNode.set(b.nodeName, [b]);
  }

  return (
    <>
      {PORTAL_NODES.map((nodeName) => {
        const target = props.nodes[nodeName];
        const list = byNode.get(nodeName);
        if (!target || !list || list.length === 0) return null;
        return (
          <Fragment key={nodeName}>
            {createPortal(
              <>
                {list.map((b) => (
                  <mesh
                    key={b.id}
                    position={b.localPos}
                    scale={b.radius}
                    userData={{ ignoreSoapRaycast: true }}
                    ref={(el) => {
                      if (el) bubbleMeshRefs.current.set(b.id, el);
                      else bubbleMeshRefs.current.delete(b.id);
                    }}
                  >
                    <sphereGeometry args={[1, 12, 10]} />
                    <meshStandardMaterial
                      color={b.color}
                      emissive={b.highlight}
                      emissiveIntensity={0.2}
                      roughness={0.14}
                      metalness={0.08}
                      transparent
                      opacity={0.9}
                    />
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

