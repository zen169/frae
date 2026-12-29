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
import { FreyaHeadTemplate } from './FreyaHeadTemplate';

export type PawKey = 'FL' | 'FR' | 'BL' | 'BR';

interface FreyaTemplateProps {
  jawRef?: RefObject<Group>;
  smileRef?: RefObject<Mesh>;
  footRefs?: MutableRefObject<Partial<Record<PawKey, Group | null>>>;
}

const CHEST_TUFTS: readonly { pos: [number, number, number]; rot: [number, number, number]; scale: [number, number, number] }[] = [
  { pos: [0, 0.02, 0.075], rot: [0.35, 0, 0], scale: [0.11, 0.145, 0.075] },
  { pos: [-0.078, 0.035, 0.048], rot: [0.25, -0.35, 0.38], scale: [0.072, 0.125, 0.06] },
  { pos: [0.078, 0.035, 0.048], rot: [0.25, 0.35, -0.38], scale: [0.072, 0.125, 0.06] },
  { pos: [0, -0.078, 0.04], rot: [0.72, 0, 0], scale: [0.085, 0.115, 0.062] },
  { pos: [-0.058, -0.06, 0.035], rot: [0.65, -0.25, 0.3], scale: [0.056, 0.095, 0.05] },
  { pos: [0.058, -0.06, 0.035], rot: [0.65, 0.25, -0.3], scale: [0.056, 0.095, 0.05] }
];

/**
 * Stylized articulated 4-legged 3D Freya matched to the 4-view turnaround sheet.
 * Preserves all Blender node names: FreyaRoot, Body, Neck, Head, HeadMesh, Snout, Jaw,
 * Nose, Eye_L/R, Ear_L/R, Tongue, Tail, Leg_FL..BR, Paw_FL..BR, Collar, Anchor_Hat/Glasses/Outfit.
 */
export const FreyaTemplate = forwardRef<Group, FreyaTemplateProps>(function FreyaTemplate(
  { jawRef, smileRef, footRefs },
  ref
) {
  const p = PET_LAYOUT_CONFIG.parts;
  const f = THEME_CONFIG.freya;

  const geos = useMemo(() => ({
    torso: createTorsoGeometry(f.furMain, f.chestCream),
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
        {/* Smooth sculpted horizontal puppy torso (vertex-colored golden back -> cream belly) */}
        <mesh geometry={geos.torso}>
          <meshStandardMaterial vertexColors roughness={0.82} metalness={0.01} />
        </mesh>

        {/* Sculpted multi-tuft creamy-white chest ruff */}
        <group position={p.body.chestRuffPos}>
          {CHEST_TUFTS.map((tuft, idx) => (
            <mesh key={idx} position={tuft.pos} rotation={tuft.rot} scale={tuft.scale}>
              <sphereGeometry args={[1, 16, 14]} />
              <meshStandardMaterial color={f.chestCream} roughness={0.86} />
            </mesh>
          ))}
        </group>

        {/* Wardrobe outfit anchor centered cleanly around the torso */}
        <group name="Anchor_Outfit" position={p.body.anchorOutfit} />

        {/* Articulated Neck carrying Collar & Head */}
        <group name="Neck" position={p.neck.pivot}>
          <mesh geometry={geos.neck}>
            <meshStandardMaterial vertexColors roughness={0.82} metalness={0.01} />
          </mesh>
          {/* Cute neck back-ruff feather tuft */}
          <mesh position={[0, 0.06, -0.095]} rotation={[-0.65, 0, 0]} scale={[0.088, 0.072, 0.048]}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshStandardMaterial color={f.chestCream} roughness={0.86} />
          </mesh>

          <group name="Collar" position={p.collar.position} rotation={p.collar.rotation}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[p.collar.torusRadius, p.collar.torusTube, 16, 36]} />
              <meshStandardMaterial color={f.collarStrap} roughness={0.48} metalness={0.05} />
            </mesh>
            <mesh position={p.collar.tagLoopOffset} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.016, 0.0045, 10, 18]} />
              <meshStandardMaterial color={f.collarTag} roughness={0.28} metalness={0.68} />
            </mesh>
            <mesh position={p.collar.tagOffset} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[p.collar.tagRadius, p.collar.tagRadius, 0.018, 22]} />
              <meshStandardMaterial color={f.collarTag} roughness={0.26} metalness={0.68} />
            </mesh>
          </group>

          <FreyaHeadTemplate jawRef={jawRef} smileRef={smileRef} />
        </group>

        {/* Curved fluffy tapered tail pivoted at rump (golden base -> cream fluffy tip) */}
        <group name="Tail" position={p.tail.pivot} rotation={p.tail.baseRotation}>
          <mesh geometry={geos.tail}>
            <meshStandardMaterial vertexColors roughness={0.84} metalness={0.01} />
          </mesh>
          <mesh position={[0, 0.16, -0.305]} rotation={[0.45, 0, 0]} scale={[0.046, 0.088, 0.045]}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshStandardMaterial color={f.furMain} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.305, -0.295]} rotation={[0.1, 0, 0]} scale={[0.05, 0.084, 0.046]}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshStandardMaterial color={f.chestCream} roughness={0.88} />
          </mesh>
        </group>

        {/* 4 Articulated 2-Segment Legs: Leg_* (shoulder/hip) -> Paw_* (elbow/hock + rounded toes) */}
        {(['FL', 'FR', 'BL', 'BR'] as const).map((key) => {
          const spec = p.legs[key];
          return (
            <group key={key} name={`Leg_${key}`} position={spec.pivot}>
              <mesh geometry={spec.front ? geos.frontUpper : geos.backThigh}>
                <meshStandardMaterial vertexColors roughness={0.82} metalness={0.01} />
              </mesh>
              {/* Soft rear feathering tuft at elbow / back of thigh matching side turnaround */}
              <mesh
                position={spec.front ? [0, -0.18, -0.068] : [0, -0.15, -0.128]}
                rotation={[spec.front ? -0.55 : -0.42, 0, 0]}
                scale={spec.front ? [0.042, 0.068, 0.036] : [0.048, 0.09, 0.042]}
              >
                <sphereGeometry args={[1, 10, 8]} />
                <meshStandardMaterial color={f.chestCream} roughness={0.86} />
              </mesh>

              <group name={`Paw_${key}`} position={spec.pawOffset}>
                <mesh geometry={geos.lowerLeg}>
                  <meshStandardMaterial color={f.chestCream} roughness={0.84} metalness={0.01} />
                </mesh>
                {/* Foot group counter-rotates smoothly during lay/sleep so toe pads stay flat on y = 0 */}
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
