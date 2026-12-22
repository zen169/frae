import { forwardRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import type { Group } from 'three';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { FreyaNodeName, TouchPart } from '../../types/game';

interface FreyaTemplateProps {
  onNodeTap?: (part: TouchPart, pawName: FreyaNodeName | null, e: ThreeEvent<MouseEvent>) => void;
}

/**
 * Stylized, toy-like 3D Freya template with strict Blender-ready node names & pivots:
 *   FreyaRoot -> Body, Collar, Tail, Paw_FL/FR/BL/BR, Head (neck pivot) ->
 *     HeadMesh, Snout, Nose, Eye_L, Eye_R, Ear_L/R (base pivots), Anchor_Hat, Anchor_Glasses
 */
export const FreyaTemplate = forwardRef<Group, FreyaTemplateProps>(function FreyaTemplate(
  { onNodeTap },
  ref
) {
  const p = PET_LAYOUT_CONFIG.parts;
  const f = THEME_CONFIG.freya;

  return (
    <group ref={ref} name="FreyaRoot">
      <group name="Body" position={p.body.position}>
        <mesh scale={p.body.scale}>
          <sphereGeometry args={[1, 28, 22]} />
          <meshStandardMaterial color={f.furMain} roughness={0.78} metalness={0.02} />
        </mesh>
        <mesh position={p.body.chestOffset} scale={p.body.chestScale}>
          <sphereGeometry args={[1, 22, 18]} />
          <meshStandardMaterial color={f.chestCream} roughness={0.85} metalness={0} />
        </mesh>
      </group>

      <group name="Collar" position={p.collar.position} rotation={p.collar.rotation}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[p.collar.torusRadius, p.collar.torusTube, 14, 32]} />
          <meshStandardMaterial color={f.collarStrap} roughness={0.5} metalness={0.05} />
        </mesh>
        <mesh position={p.collar.tagOffset} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[p.collar.tagRadius, p.collar.tagRadius, 0.03, 20]} />
          <meshStandardMaterial color={f.collarTag} roughness={0.28} metalness={0.62} />
        </mesh>
      </group>

      {/* Head group pivoted cleanly at the neck */}
      <group name="Head" position={p.headPivot}>
        <mesh name="HeadMesh" position={p.headMesh.position} scale={p.headMesh.scale}>
          <sphereGeometry args={[1, 30, 24]} />
          <meshStandardMaterial color={f.furMain} roughness={0.76} metalness={0.02} />
        </mesh>
        <mesh name="Snout" position={p.snout.position} scale={p.snout.scale}>
          <sphereGeometry args={[1, 22, 18]} />
          <meshStandardMaterial color={f.chestCream} roughness={0.84} metalness={0} />
        </mesh>
        {/* Subtle smiling mouth curve on lower snout */}
        <mesh position={[0, 0.135, 0.476]} rotation={[0.18, 0, Math.PI]}>
          <torusGeometry args={[0.046, 0.009, 8, 16, Math.PI]} />
          <meshBasicMaterial color={f.noseDark} />
        </mesh>
        <mesh
          name="Nose"
          position={p.nose.position}
          scale={p.nose.scale}
          onClick={(e) => {
            e.stopPropagation();
            onNodeTap?.('nose', null, e);
          }}
        >
          <sphereGeometry args={[1, 18, 14]} />
          <meshStandardMaterial color={f.noseDark} roughness={0.22} metalness={0.12} />
        </mesh>

        {([['Eye_L', p.eyeL], ['Eye_R', p.eyeR]] as const).map(([name, cfg]) => (
          <group key={name} name={name} position={cfg.position}>
            <mesh scale={cfg.scale}>
              <sphereGeometry args={[1, 16, 14]} />
              <meshStandardMaterial color={f.eyeDark} roughness={0.12} metalness={0.08} />
            </mesh>
            <mesh position={[0.02, 0.025, 0.042]} scale={[0.018, 0.018, 0.01]}>
              <sphereGeometry args={[1, 10, 8]} />
              <meshBasicMaterial color={f.eyeHighlight} />
            </mesh>
          </group>
        ))}

        {[p.cheekL, p.cheekR].map((pos, i) => (
          <mesh key={i} position={pos} scale={[0.068, 0.036, 0.025]}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshBasicMaterial color={f.cheekBlush} transparent opacity={0.55} />
          </mesh>
        ))}

        {([['Ear_L', p.earL, -0.04], ['Ear_R', p.earR, 0.04]] as const).map(([name, cfg, innerX]) => (
          <group key={name} name={name} position={cfg.pivot} rotation={cfg.baseRotation}>
            <mesh position={cfg.meshOffset} scale={cfg.meshScale}>
              <sphereGeometry args={[1, 18, 16]} />
              <meshStandardMaterial color={f.furShade} roughness={0.8} metalness={0.02} />
            </mesh>
            <mesh position={[innerX, -0.18, 0.086]} scale={[0.075, 0.16, 0.03]}>
              <sphereGeometry args={[1, 12, 10]} />
              <meshStandardMaterial color={f.earInner} roughness={0.88} metalness={0} />
            </mesh>
          </group>
        ))}

        {/* Empty attachment groups preserved inside GLB for future shop accessories */}
        <group name="Anchor_Hat" position={p.anchorHat} />
        <group name="Anchor_Glasses" position={p.anchorGlasses} />
      </group>

      {/* Tail pivoted at rump base */}
      <group name="Tail" position={p.tail.pivot} rotation={p.tail.baseRotation}>
        <mesh position={p.tail.meshOffset} scale={p.tail.meshScale}>
          <sphereGeometry args={[1, 16, 14]} />
          <meshStandardMaterial color={f.furShade} roughness={0.78} metalness={0.02} />
        </mesh>
        <mesh position={[0, 0.34, -0.02]} scale={[0.068, 0.08, 0.068]}>
          <sphereGeometry args={[1, 12, 10]} />
          <meshStandardMaterial color={f.chestCream} roughness={0.85} metalness={0} />
        </mesh>
      </group>

      {(['FL', 'FR', 'BL', 'BR'] as const).map((key) => {
        const pawName = `Paw_${key}` as FreyaNodeName;
        return (
          <group
            key={key}
            name={pawName}
            position={p.paws[key]}
            onClick={(e) => {
              e.stopPropagation();
              onNodeTap?.('paw', pawName, e);
            }}
          >
            <mesh scale={p.paws.scale}>
              <sphereGeometry args={[1, 16, 14]} />
              <meshStandardMaterial color={f.chestCream} roughness={0.82} metalness={0} />
            </mesh>
            <mesh position={[0, -0.055, 0.065]} scale={[0.058, 0.032, 0.045]}>
              <sphereGeometry args={[1, 10, 8]} />
              <meshStandardMaterial color={f.pawPad} roughness={0.7} metalness={0} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
});
