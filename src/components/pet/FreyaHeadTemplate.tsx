import { useEffect, useMemo, type RefObject } from 'react';
import type { Group, Mesh } from 'three';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import { createEarGeometry } from '../../utils/freyaGeometry';
import { createFreyaHeadTexture } from '../../utils/freyaHeadTexture';

interface FreyaHeadTemplateProps {
  jawRef?: RefObject<Group>;
  smileRef?: RefObject<Mesh>;
}

/**
 * Expressive 3D head for Freya matching the 4-view turnaround sheet:
 * crown-to-nape white blaze texture, warm iris glossy eyes with catchlights,
 * semi-floppy folded ears (no z-fighting), button nose, articulated lower Jaw & pink Tongue.
 */
export function FreyaHeadTemplate({ jawRef, smileRef }: FreyaHeadTemplateProps) {
  const p = PET_LAYOUT_CONFIG.parts;
  const f = THEME_CONFIG.freya;

  const headTexture = useMemo(() => createFreyaHeadTexture(f.furMain, f.chestCream), [f.furMain, f.chestCream]);
  const earGeoL = useMemo(() => createEarGeometry(-1), []);
  const earGeoR = useMemo(() => createEarGeometry(1), []);
  useEffect(() => () => { headTexture.dispose(); earGeoL.dispose(); earGeoR.dispose(); }, [headTexture, earGeoL, earGeoR]);

  return (
    <group name="Head" position={p.headPivot}>
      {/* Textured skull carries feathered forehead blaze over crown & down nape */}
      <mesh name="HeadMesh" position={p.headMesh.position} scale={p.headMesh.scale}>
        <sphereGeometry args={[1, 36, 28]} />
        <meshStandardMaterial map={headTexture} roughness={0.78} metalness={0.02} />
      </mesh>

      {/* Soft rounded cheek fluffs giving the adorable wide puppy silhouette */}
      {([-1, 1] as const).map((side) => (
        <mesh key={side} position={[side * 0.145, 0.068, 0.075]} scale={[0.115, 0.088, 0.1]}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial color={f.chestCream} roughness={0.86} />
        </mesh>
      ))}

      {/* Upper rounded creamy-white muzzle */}
      <mesh name="Snout" position={p.snout.position} scale={p.snout.scale}>
        <sphereGeometry args={[1, 24, 20]} />
        <meshStandardMaterial color={f.chestCream} roughness={0.84} metalness={0} />
      </mesh>
      {/* Cute muzzle upper-lip smile curves tucked under the nose */}
      <mesh ref={smileRef} position={[0, 0.022, 0.25]} rotation={[0.45, 0, Math.PI]}>
        <torusGeometry args={[0.048, 0.006, 8, 16, Math.PI]} />
        <meshBasicMaterial color={f.mouthInner} />
      </mesh>

      {/* Dark brown sculpted button nose */}
      <group name="Nose" position={p.nose.position}>
        <mesh scale={p.nose.scale}>
          <sphereGeometry args={[1, 20, 16]} />
          <meshStandardMaterial color={f.noseDark} roughness={0.22} metalness={0.14} />
        </mesh>
        <mesh position={[0, 0.014, 0.026]} scale={[0.02, 0.012, 0.01]}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshBasicMaterial color="#FFFFFF" transparent opacity={0.38} />
        </mesh>
      </group>

      {/* Dark cozy mouth roof inside Snout so open Jaw always shows a neat smile */}
      <mesh position={[0, 0.014, 0.195]} scale={[0.072, 0.03, 0.082]}>
        <sphereGeometry args={[1, 14, 10]} />
        <meshStandardMaterial color={f.mouthInner} roughness={0.9} />
      </mesh>

      {/* Articulated lower Jaw holding lower chin, inner dark mouth & lolling pink Tongue */}
      <group ref={jawRef} name="Jaw" position={p.jaw.pivot} rotation={[p.jaw.baseRotationX, 0, 0]}>
        <mesh position={[0, -0.015, 0.105]} scale={[0.086, 0.034, 0.108]}>
          <sphereGeometry args={[1, 18, 14]} />
          <meshStandardMaterial color={f.chestCream} roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.006, 0.095]} scale={[0.068, 0.018, 0.082]}>
          <sphereGeometry args={[1, 14, 10]} />
          <meshStandardMaterial color={f.mouthInner} roughness={0.88} />
        </mesh>
        <group name="Tongue" position={[0, 0.004, 0.158]} rotation={[0.42, 0, 0]}>
          <mesh position={[0, -0.006, 0.036]} scale={[0.038, 0.014, 0.055]}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial color={f.tonguePink} roughness={0.5} metalness={0} />
          </mesh>
          <mesh position={[0, 0.005, 0.025]} scale={[0.005, 0.004, 0.035]}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshStandardMaterial color="#D96B84" roughness={0.6} />
          </mesh>
        </group>
      </group>

      {/* Glossy dark espresso eyes with warm hazel iris ring & bright dual catchlights */}
      {([['Eye_L', p.eyeL], ['Eye_R', p.eyeR]] as const).map(([name, cfg]) => (
        <group key={name} name={name} position={cfg.position}>
          <mesh scale={[cfg.scale[0] * 1.12, cfg.scale[1] * 1.1, cfg.scale[2] * 0.72]}>
            <sphereGeometry args={[1, 20, 16]} />
            <meshStandardMaterial color={f.eyeIris} roughness={0.18} metalness={0.05} />
          </mesh>
          <mesh position={[0, 0, 0.009]} scale={cfg.scale}>
            <sphereGeometry args={[1, 24, 20]} />
            <meshStandardMaterial color={f.eyeDark} roughness={0.06} metalness={0.1} />
          </mesh>
          <mesh position={[0.013, 0.017, 0.036]} rotation={[-0.3, 0.25, 0]} scale={[0.012, 0.013, 0.006]}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshBasicMaterial color={f.eyeHighlight} />
          </mesh>
          <mesh position={[-0.013, -0.015, 0.036]} scale={[0.0055, 0.0055, 0.004]}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshBasicMaterial color={f.eyeHighlight} />
          </mesh>
        </group>
      ))}

      {/* Subtle rosy cheeks */}
      {[p.cheekL, p.cheekR].map((pos, i) => (
        <mesh key={i} position={pos} scale={[0.044, 0.022, 0.016]}>
          <sphereGeometry args={[1, 12, 8]} />
          <meshBasicMaterial color={f.cheekBlush} transparent opacity={0.36} />
        </mesh>
      ))}

      {/* Semi-floppy folded ears matching all 4 views (clean inner-ear Z offset, zero z-fighting) */}
      {([['Ear_L', p.earL, earGeoL, -1], ['Ear_R', p.earR, earGeoR, 1]] as const).map(([name, cfg, geo, side]) => (
        <group key={name} name={name} position={cfg.pivot} rotation={cfg.baseRotation}>
          <mesh geometry={geo}>
            <meshStandardMaterial color={f.furMain} roughness={0.8} metalness={0.02} />
          </mesh>
          <mesh position={[side * 0.095, -0.005, 0.042]} rotation={[0.18, side * 0.25, side * -0.45]} scale={[0.056, 0.072, 0.016]}>
            <sphereGeometry args={[1, 14, 12]} />
            <meshStandardMaterial color={f.earInner} roughness={0.88} metalness={0} />
          </mesh>
          <mesh position={[side * 0.035, 0.032, -0.01]} rotation={[0.1, 0, side * -0.2]} scale={[0.055, 0.042, 0.026]}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshStandardMaterial color={f.furShade} roughness={0.82} />
          </mesh>
        </group>
      ))}

      <group name="Anchor_Hat" position={p.anchorHat} />
      <group name="Anchor_Glasses" position={p.anchorGlasses} />
    </group>
  );
}

