import { Fragment, useRef } from 'react';
import { createPortal } from '@react-three/fiber';
import { MeshStandardMaterial, SphereGeometry, type Mesh } from 'three';
import { BATHROOM_CONFIG, type SoapDef } from '../../config/bathroomConfig';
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

// ONE shared low-poly sphere geometry + 4 shared opaque soap materials reused across ALL foam clusters.
const SHARED_FOAM_GEO = new SphereGeometry(1, 10, 8);
const SHARED_FOAM_MATS: Record<SoapDef['id'], MeshStandardMaterial> = Object.fromEntries(
  BATHROOM_CONFIG.soaps.map((s) => [
    s.id,
    new MeshStandardMaterial({
      color: s.color,
      emissive: s.highlight,
      emissiveIntensity: 0.14,
      roughness: BATHROOM_CONFIG.foam.roughness,
      metalness: BATHROOM_CONFIG.foam.metalness,
      transparent: false
    })
  ])
) as Record<SoapDef['id'], MeshStandardMaterial>;

/**
 * Mounts invisible face-only hit colliders (Bath Mode only) and portals opaque puffy
 * multi-sphere cloud-foam clusters onto Freya's live `Head` / `Ear_L` / `Ear_R` bones
 * using 1 shared low-poly sphere geometry and 4 shared materials.
 */
export function BathFoam3D(props: BathFoam3DProps) {
  const colliderMapRef = useRef<Map<string, Mesh>>(new Map());
  const { bubbles, bubbleGroupRefs } = useBathInteraction({ ...props, colliderMapRef });

  if (!props.visible) return null;

  const byNode = new Map<FoamAttachNode, FoamBubble[]>();
  for (let i = 0; i < bubbles.length; i++) {
    const b = bubbles[i];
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
        const matTable = SHARED_FOAM_MATS;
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
                      <mesh
                        key={idx}
                        position={lobe.pos}
                        scale={lobe.r}
                        geometry={SHARED_FOAM_GEO}
                        material={matTable[b.soapId]}
                        userData={{ ignoreSoapRaycast: true }}
                      />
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
