import { Fragment, useEffect, useMemo, useRef } from 'react';
import { createPortal } from '@react-three/fiber';
import { MeshStandardMaterial, type Mesh } from 'three';
import { BATHROOM_CONFIG } from '../../config/bathroomConfig';
import { useBathInteraction } from '../../hooks/useBathInteraction';
import type { ActiveSoapDragRef } from '../../hooks/useBathSession';
import { FOAM_ATTACH_NODES, PRECOMPUTED_FOAM_LOBES, SHARED_FOAM_GEO } from '../../utils/bathFoamHelpers';
import type { FreyaNodeMap } from '../../utils/loadCustomGlb';
import { BathFloatingBubbles3D, type BubbleBurstFn } from './BathFloatingBubbles3D';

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
  scrubbedCountRef: React.MutableRefObject<number>;
  rinsedFoamRef: React.MutableRefObject<boolean>;
  onHasToRinseChange: (has: boolean) => void;
  onCompleteRinse: (soapName: string) => void;
}

/**
 * Portals 35 pre-placed full-coverage foam slots onto Freya's live bones (`Head`, `Ear_L`, `Ear_R`,
 * `Neck`, `Spine`, `Body`). Each slot owns one lightweight cloned `MeshStandardMaterial` for smooth
 * per-cluster soap color blending + bouncy re-soap puff while sharing `SHARED_FOAM_GEO`.
 */
export function BathFoam3D(props: BathFoam3DProps) {
  const bubbleBurstRef = useRef<BubbleBurstFn | null>(null);
  const slotMaterials = useMemo(() => {
    const def = BATHROOM_CONFIG.soaps[0];
    const fm = BATHROOM_CONFIG.foam;
    return BATHROOM_CONFIG.foamSlots.map(
      () => new MeshStandardMaterial({
        color: def.color,
        emissive: def.highlight,
        emissiveIntensity: fm.emissiveIntensity,
        roughness: fm.roughness,
        metalness: fm.metalness,
        transparent: false
      })
    );
  }, []);

  useEffect(() => () => { slotMaterials.forEach((m) => m.dispose()); }, [slotMaterials]);

  const { slotGroupsRef, activeFoamCountRef, ambientColorRef } = useBathInteraction({
    ...props,
    slotMaterials,
    bubbleBurstRef
  });

  if (!props.visible) return null;

  return (
    <>
      <BathFloatingBubbles3D
        visible={props.visible}
        sessionEpoch={props.sessionEpoch}
        isBeingSoapedRef={props.isBeingSoapedRef}
        soapDragRef={props.soapDragRef}
        activeFoamCountRef={activeFoamCountRef}
        ambientColorRef={ambientColorRef}
        bubbleBurstRef={bubbleBurstRef}
      />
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
                    ref={(el) => { slotGroupsRef.current[slotIdx] = el; }}
                  >
                    {PRECOMPUTED_FOAM_LOBES[slotIdx].map((lobe, lobeIdx) => (
                      <mesh
                        key={lobeIdx}
                        position={lobe.pos}
                        scale={lobe.r}
                        geometry={SHARED_FOAM_GEO}
                        material={slotMaterials[slotIdx]}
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
