import { useEffect, useMemo, type RefObject } from 'react';
import type { Group, Mesh } from 'three';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import { createEarGeometry } from '../../utils/freyaGeometry';
import { createFreyaHeadTexture } from '../../utils/freyaHeadTexture';
import { createPuppyHeadGeometry } from '../../utils/freyaSculptGeometry';

interface FreyaHeadTemplateProps {
  jawRef?: RefObject<Group>;
  smileRef?: RefObject<Mesh>;
}

/**
 * Alive cartoon 3D head for Freya:
 * seamlessly sculpted golden-tan cheeks (no protruding cheek balls), feathered white blaze,
 * layered chestnut-brown iris eyes w/ cornea sheen & dual catchlights, expressive golden-tan
 * eyebrows (`Eyebrow_L`/`Eyebrow_R`), tucked cute smile, button nose, and folded ears.
 */
export function FreyaHeadTemplate({ jawRef, smileRef }: FreyaHeadTemplateProps) {
  const p = PET_LAYOUT_CONFIG.parts;
  const f = THEME_CONFIG.freya;

  const headTexture = useMemo(() => createFreyaHeadTexture(f.furMain, f.chestCream), [f.furMain, f.chestCream]);
  const headGeo = useMemo(() => createPuppyHeadGeometry(), []);
  const earGeoL = useMemo(() => createEarGeometry(-1), []);
  const earGeoR = useMemo(() => createEarGeometry(1), []);
  useEffect(() => () => { headTexture.dispose(); headGeo.dispose(); earGeoL.dispose(); earGeoR.dispose(); }, [headTexture, headGeo, earGeoL, earGeoR]);

  return (
    <group name="Head" position={p.headPivot}>
      {/* Sculpted wide-cheeked skull carrying seamless forehead blaze texture */}
      <mesh name="HeadMesh" geometry={headGeo} position={p.headMesh.position} scale={p.headMesh.scale}>
        <meshStandardMaterial map={headTexture} roughness={0.78} metalness={0.01} />
      </mesh>

      {/* Soft rounded plump muzzle tucked naturally against cheeks */}
      <mesh name="Snout" position={p.snout.position} scale={p.snout.scale}>
        <sphereGeometry args={[1, 28, 22]} />
        <meshStandardMaterial color={f.chestCream} roughness={0.85} metalness={0} />
      </mesh>
      {/* Cute muzzle upper-lip smile arc tucked cleanly beneath the button nose */}
      <mesh ref={smileRef} position={[0, 0.025, 0.242]} rotation={[0.38, 0, Math.PI]}>
        <torusGeometry args={[0.044, 0.0055, 8, 18, Math.PI]} />
        <meshBasicMaterial color={f.mouthInner} />
      </mesh>

      {/* Sculpted warm dark-brown button nose w/ glossy highlight */}
      <group name="Nose" position={p.nose.position}>
        <mesh scale={p.nose.scale}>
          <sphereGeometry args={[1, 22, 18]} />
          <meshStandardMaterial color={f.noseDark} roughness={0.22} metalness={0.1} />
        </mesh>
        <mesh position={[0, 0.012, 0.024]} scale={[0.019, 0.011, 0.008]}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshBasicMaterial color="#FFFFFF" transparent opacity={0.42} />
        </mesh>
      </group>

      {/* Cozy dark inner-mouth recess tucked behind the smile */}
      <mesh position={[0, 0.018, 0.175]} scale={[0.068, 0.028, 0.072]}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshStandardMaterial color={f.mouthInner} roughness={0.92} />
      </mesh>

      {/* Articulated lower Jaw tucked cleanly (no stiff lip shelf); opens wide for food & happy panting */}
      <group ref={jawRef} name="Jaw" position={p.jaw.pivot} rotation={[p.jaw.baseRotationX, 0, 0]}>
        <mesh position={[0, -0.012, 0.086]} scale={[0.08, 0.028, 0.086]}>
          <sphereGeometry args={[1, 18, 14]} />
          <meshStandardMaterial color={f.chestCream} roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.006, 0.078]} scale={[0.064, 0.016, 0.068]}>
          <sphereGeometry args={[1, 14, 10]} />
          <meshStandardMaterial color={f.mouthInner} roughness={0.9} />
        </mesh>
        <group name="Tongue" position={[0, 0.0, 0.124]} rotation={[0.52, 0, 0]}>
          <mesh position={[0, -0.005, 0.032]} scale={[0.035, 0.011, 0.048]}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial color={f.tonguePink} roughness={0.46} metalness={0} />
          </mesh>
          <mesh position={[0, 0.004, 0.024]} scale={[0.0045, 0.0035, 0.03]}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshStandardMaterial color="#D96B84" roughness={0.58} />
          </mesh>
        </group>
      </group>

      {/* Alive layered cartoon eyes: sclera rim, warm chestnut iris, amber glow, pupil, cornea sheen & dual catchlights */}
      {([['Eye_L', p.eyeL], ['Eye_R', p.eyeR]] as const).map(([name, cfg]) => (
        <group key={name} name={name} position={cfg.position} rotation={cfg.rotation}>
          <mesh position={[0, 0, -0.003]} scale={[cfg.scale[0] * 1.14, cfg.scale[1] * 1.03, cfg.scale[2] * 0.42]}>
            <sphereGeometry args={[1, 20, 16]} />
            <meshStandardMaterial color={f.eyeSclera} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.004]} scale={[cfg.scale[0], cfg.scale[1], cfg.scale[2] * 0.62]}>
            <sphereGeometry args={[1, 24, 20]} />
            <meshStandardMaterial color={f.eyeIris} emissive={f.eyeIris} emissiveIntensity={0.22} roughness={0.24} metalness={0.04} />
          </mesh>
          <mesh position={[0, -cfg.scale[1] * 0.24, 0.013]} scale={[cfg.scale[0] * 0.78, cfg.scale[1] * 0.46, cfg.scale[2] * 0.42]}>
            <sphereGeometry args={[1, 18, 12]} />
            <meshBasicMaterial color={f.eyeIrisGlow} transparent opacity={0.48} />
          </mesh>
          <mesh position={[0, 0, 0.014]} scale={[cfg.scale[0] * 0.63, cfg.scale[1] * 0.63, cfg.scale[2] * 0.56]}>
            <sphereGeometry args={[1, 22, 18]} />
            <meshStandardMaterial color={f.eyeDark} roughness={0.1} metalness={0.08} />
          </mesh>
          <mesh position={[0, 0, 0.011]} scale={[cfg.scale[0] * 1.03, cfg.scale[1] * 1.03, cfg.scale[2] * 0.7]}>
            <sphereGeometry args={[1, 20, 16]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.04} metalness={0.12} transparent opacity={0.14} depthWrite={false} />
          </mesh>
          <mesh position={[0.013, 0.017, 0.032]} rotation={[-0.25, 0.2, 0]} scale={[0.0125, 0.014, 0.005]}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshBasicMaterial color={f.eyeHighlight} />
          </mesh>
          <mesh position={[-0.012, -0.014, 0.031]} scale={[0.0058, 0.0058, 0.004]}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshBasicMaterial color={f.eyeHighlight} />
          </mesh>
        </group>
      ))}

      {/* Cute rounded golden-tan expressive eyebrows */}
      {([['Eyebrow_L', p.eyebrowL], ['Eyebrow_R', p.eyebrowR]] as const).map(([name, cfg]) => (
        <group key={name} name={name} position={cfg.position} rotation={cfg.baseRotation}>
          <mesh scale={[0.028, 0.011, 0.012]}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshStandardMaterial color={f.eyebrowFur} roughness={0.86} />
          </mesh>
        </group>
      ))}

      {/* Subtle warm rosy cheek blush */}
      {[p.cheekL, p.cheekR].map((pos, i) => (
        <mesh key={i} position={pos} scale={[0.04, 0.02, 0.013]}>
          <sphereGeometry args={[1, 12, 8]} />
          <meshBasicMaterial color={f.cheekBlush} transparent opacity={0.32} />
        </mesh>
      ))}

      {/* Semi-floppy folded ears */}
      {([['Ear_L', p.earL, earGeoL, -1], ['Ear_R', p.earR, earGeoR, 1]] as const).map(([name, cfg, geo, side]) => (
        <group key={name} name={name} position={cfg.pivot} rotation={cfg.baseRotation}>
          <mesh geometry={geo}>
            <meshStandardMaterial color={f.furMain} roughness={0.8} metalness={0.01} />
          </mesh>
          <mesh position={[side * 0.095, -0.005, 0.04]} rotation={[0.18, side * 0.25, side * -0.45]} scale={[0.056, 0.072, 0.016]}>
            <sphereGeometry args={[1, 14, 12]} />
            <meshStandardMaterial color={f.earInner} roughness={0.88} metalness={0} />
          </mesh>
          <mesh position={[side * 0.035, 0.032, -0.008]} rotation={[0.1, 0, side * -0.2]} scale={[0.052, 0.04, 0.024]}>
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
