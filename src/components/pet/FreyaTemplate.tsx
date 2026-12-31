import { forwardRef, useEffect, useMemo, type MutableRefObject, type RefObject } from 'react';
import type { Group, Mesh } from 'three';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import {
  createBackThighGeo,
  createFrontUpperLegGeo,
  createLowerLegGeo,
  createNeckGeometry,
  createTailGeometry,
  createTorsoGeometry
} from '../../utils/freyaGeometry';
import { createChestRuffGeometry } from '../../utils/freyaSculptGeometry';
import { FreyaHeadTemplate } from './FreyaHeadTemplate';

export type PawKey = 'FL' | 'FR' | 'BL' | 'BR';

interface FreyaTemplateProps {
  jawRef?: RefObject<Group>;
  smileRef?: RefObject<Mesh>;
  footRefs?: MutableRefObject<Partial<Record<PawKey, Group | null>>>;
}

/**
 * Stylized articulated 4-legged 3D Freya with seamless shoulder/hip/knee ball joints,
 * sculpted tapered chest bib (no disconnected spheres), smooth tail, and alive cartoon head.
 * Preserves all Blender node names intact.
 */
export const FreyaTemplate = forwardRef<Group, FreyaTemplateProps>(function FreyaTemplate(
  { jawRef, smileRef, footRefs },
  ref
) {
  const p = PET_LAYOUT_CONFIG.parts;
  const f = THEME_CONFIG.freya;

  const geos = useMemo(() => ({
    torso: createTorsoGeometry(f.furMain, f.chestCream),
    chestRuff: createChestRuffGeometry(f.chestCream),
    neck: createNeckGeometry(f.furMain, f.chestCream),
    tail: createTailGeometry(f.furMain, f.chestCream),
    frontUpper: createFrontUpperLegGeo(f.furMain, f.chestCream),
    backThigh: createBackThighGeo(f.furMain, f.chestCream),
    lowerLeg: createLowerLegGeo(f.chestCream)
  }), [f.furMain, f.chestCream]);

  useEffect(() => () => { Object.values(geos).forEach((g) => g.dispose()); }, [geos]);

  return (
    <group ref={ref} name="FreyaRoot">
      <group name="Body" position={p.body.position}>
        {/* Smooth sculpted horizontal puppy torso (golden back -> cream belly) */}
        <mesh geometry={geos.torso}>
          <meshStandardMaterial vertexColors roughness={0.82} metalness={0.01} />
        </mesh>

        {/* Sleek sculpted creamy-white chest bib hugging the front contour (zero lumpy balls) */}
        <mesh geometry={geos.chestRuff}>
          <meshStandardMaterial color={f.chestCream} roughness={0.86} metalness={0} />
        </mesh>

        {/* Wardrobe outfit anchor centered cleanly on torso */}
        <group name="Anchor_Outfit" position={p.body.anchorOutfit} />

        {/* Articulated Neck carrying Collar & Head */}
        <group name="Neck" position={p.neck.pivot}>
          <mesh geometry={geos.neck}>
            <meshStandardMaterial vertexColors roughness={0.82} metalness={0.01} />
          </mesh>
          <mesh position={[0, -0.02, -0.01]} scale={[0.135, 0.125, 0.13]}>
            <sphereGeometry args={[1, 18, 14]} />
            <meshStandardMaterial color={f.furMain} roughness={0.82} />
          </mesh>

          <group name="Collar" position={p.collar.position} rotation={p.collar.rotation}>
            {/* Flat contoured cotton strap band (replaces chunky donut hoop) */}
            <mesh scale={[1.0, 1.0, 1.08]}>
              <cylinderGeometry args={[p.collar.torusRadius + 0.004, p.collar.torusRadius + 0.008, 0.05, 36, 1, true]} />
              <meshStandardMaterial color={f.collarStrap} roughness={0.78} metalness={0.02} side={2} />
            </mesh>
            <mesh position={p.collar.tagLoopOffset} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.014, 0.004, 10, 18]} />
              <meshStandardMaterial color={f.collarTag} roughness={0.28} metalness={0.68} />
            </mesh>
            <mesh position={p.collar.tagOffset} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[p.collar.tagRadius * 0.72, p.collar.tagRadius * 0.72, 0.012, 22]} />
              <meshStandardMaterial color={f.collarTag} roughness={0.26} metalness={0.68} />
            </mesh>
          </group>

          <FreyaHeadTemplate jawRef={jawRef} smileRef={smileRef} />
        </group>

        {/* Seamless smooth fluffy curved tail pivoted at rump */}
        <group name="Tail" position={p.tail.pivot} rotation={p.tail.baseRotation}>
          <mesh geometry={geos.tail}>
            <meshStandardMaterial vertexColors roughness={0.84} metalness={0.01} />
          </mesh>
          <mesh position={[0, 0.006, 0.015]} scale={[0.055, 0.055, 0.06]}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshStandardMaterial color={f.furMain} roughness={0.84} />
          </mesh>
        </group>

        {/* 4 Articulated 2-Segment Legs w/ smooth shoulder/hip/knee ball joints tucked inside torso */}
        {(['FL', 'FR', 'BL', 'BR'] as const).map((key) => {
          const spec = p.legs[key];
          return (
            <group key={key} name={`Leg_${key}`} position={spec.pivot}>
              {/* Smooth rounded shoulder / hip ball joint tucked seamlessly inside torso */}
              <mesh
                position={spec.front ? [0, 0.032, 0] : [0, 0.04, 0.022]}
                scale={spec.front ? [0.092, 0.095, 0.1] : [0.1, 0.118, 0.132]}
              >
                <sphereGeometry args={[1, 18, 14]} />
                <meshStandardMaterial color={f.furMain} roughness={0.82} metalness={0.01} />
              </mesh>

              <mesh geometry={spec.front ? geos.frontUpper : geos.backThigh}>
                <meshStandardMaterial vertexColors roughness={0.82} metalness={0.01} />
              </mesh>

              <group name={`Paw_${key}`} position={spec.pawOffset}>
                {/* Smooth elbow / hock ball joint prevents cracks or flat seams when legs fold */}
                <mesh position={[0, 0.006, 0]} scale={[0.058, 0.058, 0.06]}>
                  <sphereGeometry args={[1, 16, 12]} />
                  <meshStandardMaterial color={f.chestCream} roughness={0.84} />
                </mesh>

                <mesh geometry={geos.lowerLeg}>
                  <meshStandardMaterial color={f.chestCream} roughness={0.84} metalness={0.01} />
                </mesh>

                {/* Foot group counter-rotates smoothly during lay/sleep so toe pads rest flat on y = 0 */}
                <group
                  ref={(el) => { if (footRefs) footRefs.current[key] = el; }}
                  position={p.footLocalOffset}
                >
                  <mesh position={[0, -0.003, 0.005]} scale={[0.056, 0.032, 0.072]}>
                    <sphereGeometry args={[1, 14, 12]} />
                    <meshStandardMaterial color={f.chestCream} roughness={0.84} />
                  </mesh>
                  {([-0.03, 0, 0.03] as const).map((tx, ti) => (
                    <mesh key={ti} position={[tx, -0.009, ti === 1 ? 0.064 : 0.052]} scale={[0.02, 0.02, 0.026]}>
                      <sphereGeometry args={[1, 10, 8]} />
                      <meshStandardMaterial color={f.chestCream} roughness={0.82} />
                    </mesh>
                  ))}
                  <mesh position={[0, -0.03, 0.01]} scale={[0.038, 0.006, 0.042]}>
                    <sphereGeometry args={[1, 10, 8]} />
                    <meshStandardMaterial color={f.pawPad} roughness={0.7} />
                  </mesh>
                </group>
              </group>
            </group>
          );
        })}
      </group>
    </group>
  );
});
