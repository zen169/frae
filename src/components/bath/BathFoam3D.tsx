import { Fragment } from 'react';
import { createPortal } from '@react-three/fiber';
import { MeshStandardMaterial, SphereGeometry, type Mesh } from 'three';
import { BATHROOM_CONFIG, type SoapDef } from '../../config/bathroomConfig';
import { useBathInteraction } from '../../hooks/useBathInteraction';
import type { ActiveSoapDragRef } from '../../hooks/useBathSession';
import { FOAM_ATTACH_NODES, PRECOMPUTED_FOAM_LOBES } from '../../utils/bathFoamHelpers';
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
  isBeingSoapedRef: React.MutableRefObject<boolean>;
  scrubWiggleRef: React.MutableRefObject<number>;
  dirtFadeRef: React.MutableRefObject<number[]>;
  dirtMeshRefs: React.MutableRefObject<(Mesh | null)[]>;
  onHasToRinseChange: (has: boolean) => void;
  onCompleteRinse: (soapName: string) => void;
}

// ONE shared low-poly sphere geometry + 4 shared opaque glossy soap materials reused across ALL 29 slots.
const SHARED_FOAM_GEO = new SphereGeometry(1, 10, 8);
const SHARED_FOAM_MATS: Record<SoapDef['id'], MeshStandardMaterial> = Object.fromEntries(
  BATHROOM_CONFIG.soaps.map((s) => [
    s.id,
    new MeshStandardMaterial({
      color: s.color,
      emissive: s.highlight,
      emissiveIntensity: BATHROOM_CONFIG.foam.emissiveIntensity,
      roughness: BATHROOM_CONFIG.foam.roughness,
      metalness: BATHROOM_CONFIG.foam.metalness,
      transparent: false
    })
  ])
) as Record<SoapDef['id'], MeshStandardMaterial>;

const DEFAULT_MAT = SHARED_FOAM_MATS[BATHROOM_CONFIG.soaps[0].id];

/**
 * Portals the 29 pre-placed face, ear, neck, chest & shoulder cloud foam slots onto Freya's live
 * bones (`Head`, `Ear_L`, `Ear_R`, `Neck`, `Spine`, `Body`). Slots start hidden, pop in once on hover,
 * hold rock-steady with zero flickering, and shrink/slide smoothly to zero under the shower stream.
 */
export function BathFoam3D(props: BathFoam3DProps) {
  const { slotGroupsRef, slotMeshesRef } = useBathInteraction({ ...props, foamMaterials: SHARED_FOAM_MATS });

  if (!props.visible) return null;

  return (
    <>
      {FOAM_ATTACH_NODES.map((nodeName) => {
        const target = props.nodes[nodeName];
        if (!target) return null;
        const indexedSlots = BATHROOM_CONFIG.foamSlots
          .map((slot, slotIdx) => ({ slot, slotIdx }))
          .filter(({ slot }) => slot.node === nodeName);
        if (indexedSlots.length === 0) return null;

        return (
          <Fragment key={nodeName}>
            {createPortal(
              <>
                {indexedSlots.map(({ slot, slotIdx }) => (
                  <group
                    key={slot.id}
                    visible={false}
                    position={slot.localPos}
                    scale={0.001}
                    userData={{ ignoreSoapRaycast: true }}
                    ref={(el) => {
                      slotGroupsRef.current[slotIdx] = el;
                    }}
                  >
                    {PRECOMPUTED_FOAM_LOBES[slotIdx].map((lobe, lobeIdx) => (
                      <mesh
                        key={lobeIdx}
                        position={lobe.pos}
                        scale={lobe.r}
                        geometry={SHARED_FOAM_GEO}
                        material={DEFAULT_MAT}
                        userData={{ ignoreSoapRaycast: true }}
                        ref={(el) => {
                          let arr = slotMeshesRef.current[slotIdx];
                          if (!arr) {
                            arr = [];
                            slotMeshesRef.current[slotIdx] = arr;
                          }
                          arr[lobeIdx] = el;
                        }}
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
