import { useEffect, useMemo } from 'react';
import { createFittedGlbBandGeometry, createFittedGlbRingGeometry, sampleCustomGlbTorso } from '../../utils/freyaCustomOutfitGeo';
import { createHoodCollarGeometry, createOutfitShellGeometry } from '../../utils/freyaSculptGeometry';

interface OutfitProps {
  id: string;
  color: string;
  accent: string;
  isCustomGlb?: boolean;
}

function CustomGlbOutfitMesh({ id, color, accent }: Omit<OutfitProps, 'isCustomGlb'>) {
  const isVest = id === 'outfit_vest';
  const isHoodie = id === 'outfit_hoodie';

  const geos = useMemo(() => ({
    shell: createFittedGlbBandGeometry(-0.118, isVest ? 0.195 : 0.2, isVest ? 0.01 : 0.006, 18, 32),
    frontHem: createFittedGlbRingGeometry(isVest ? 0.19 : 0.196, 0.028, isVest ? 0.012 : 0.01, 32),
    backHem: createFittedGlbRingGeometry(-0.112, 0.026, isVest ? 0.012 : 0.01, 32),
    midStripe: createFittedGlbRingGeometry(0.035, 0.032, 0.011, 32),
    quiltA: createFittedGlbRingGeometry(-0.025, 0.024, 0.015, 32),
    quiltB: createFittedGlbRingGeometry(0.095, 0.024, 0.015, 32)
  }), [isVest]);

  useEffect(() => () => { Object.values(geos).forEach((g) => g.dispose()); }, [geos]);

  const topMid = sampleCustomGlbTorso(0.035);
  const topBack = sampleCustomGlbTorso(-0.04);
  const topFront = sampleCustomGlbTorso(0.185);
  const sidePocket = sampleCustomGlbTorso(0.02);

  return (
    <group name="FreyaOutfit_GLB">
      {/* Main superellipse torso shell fitted directly to freya.glb (0 clipped verts!) */}
      <mesh geometry={geos.shell}>
        <meshStandardMaterial color={color} roughness={isVest ? 0.52 : 0.88} metalness={0.02} />
      </mesh>
      {/* Clean ribbed collar & waist cuffs */}
      <mesh geometry={geos.frontHem}>
        <meshStandardMaterial color={isHoodie ? color : accent} roughness={0.86} />
      </mesh>
      <mesh geometry={geos.backHem}>
        <meshStandardMaterial color={isVest ? color : accent} roughness={0.86} />
      </mesh>

      {/* Cozy Sweater: flush cream stripe + rounded knit heart patch on back */}
      {!isVest && !isHoodie && (
        <>
          <mesh geometry={geos.midStripe}>
            <meshStandardMaterial color={accent} roughness={0.9} />
          </mesh>
          <mesh position={[0, topMid.yc + topMid.ry + 0.012, 0.035]} scale={[0.048, 0.016, 0.048]}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshStandardMaterial color={accent} roughness={0.84} />
          </mesh>
        </>
      )}

      {/* Puffer Vest: quilted rib channels, sleek brass zipper strip & flush rounded side pockets */}
      {isVest && (
        <>
          <mesh geometry={geos.quiltA}><meshStandardMaterial color={color} roughness={0.46} /></mesh>
          <mesh geometry={geos.quiltB}><meshStandardMaterial color={color} roughness={0.46} /></mesh>
          <mesh position={[0, topMid.yc + topMid.ry + 0.012, 0.04]} scale={[0.014, 0.01, 0.145]}>
            <sphereGeometry args={[1, 12, 8]} />
            <meshStandardMaterial color="#F5C451" metalness={0.58} roughness={0.3} />
          </mesh>
          {([-1, 1] as const).map((s) => (
            <mesh key={s} position={[s * (sidePocket.rx + 0.008), sidePocket.yc - 0.01, 0.02]} scale={[0.015, 0.042, 0.056]}>
              <sphereGeometry args={[1, 12, 10]} />
              <meshStandardMaterial color={accent} roughness={0.8} />
            </mesh>
          ))}
        </>
      )}

      {/* Starry Hoodie: sleek resting hood cushion across upper back, drawstrings & golden star emblem */}
      {isHoodie && (
        <>
          <mesh position={[0, topFront.yc + topFront.ry - 0.006, 0.155]} rotation={[0.24, 0, 0]} scale={[0.145, 0.042, 0.088]}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial color={color} roughness={0.88} />
          </mesh>
          <mesh position={[0, topBack.yc + topBack.ry - 0.012, 0.06]} rotation={[-0.1, 0, 0]} scale={[0.115, 0.026, 0.072]}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshStandardMaterial color={color} roughness={0.88} />
          </mesh>
          {([-0.052, 0.052] as const).map((dx) => (
            <mesh key={dx} position={[dx, topFront.yc + topFront.ry - 0.042, 0.214]} rotation={[0.7, 0, dx > 0 ? -0.18 : 0.18]}>
              <cylinderGeometry args={[0.0065, 0.0065, 0.075, 8]} />
              <meshStandardMaterial color={accent} roughness={0.82} />
            </mesh>
          ))}
          <mesh position={[0, topMid.yc + topMid.ry + 0.018, 0.02]} rotation={[Math.PI / 2, 0, Math.PI / 4]}>
            <octahedronGeometry args={[0.038, 0]} />
            <meshStandardMaterial color={accent} metalness={0.35} roughness={0.35} />
          </mesh>
        </>
      )}
    </group>
  );
}

/**
 * Tailored torso-hugging 3D dog outfits portaled onto `Anchor_Outfit` (falling back to `Body`).
 * Switches cleanly between the Blender-measured `freya.glb` superellipse fit and the template fallback.
 */
export function FreyaOutfitMesh({ id, color, accent, isCustomGlb = false }: OutfitProps) {
  const isVest = id === 'outfit_vest';
  const isHoodie = id === 'outfit_hoodie';

  const geos = useMemo(() => (
    isCustomGlb
      ? null
      : {
          shell: createOutfitShellGeometry(isVest ? 0.22 : 0.19, isVest ? 0.77 : 0.78, isVest ? 0.018 : 0.015),
          hoodCollar: createHoodCollarGeometry()
        }
  ), [isCustomGlb, isVest]);

  useEffect(() => () => { geos?.shell.dispose(); geos?.hoodCollar.dispose(); }, [geos]);

  if (isCustomGlb) return <CustomGlbOutfitMesh id={id} color={color} accent={accent} />;
  if (!geos) return null;

  return (
    <group name="FreyaOutfit_Template">
      <mesh geometry={geos.shell}><meshStandardMaterial color={color} roughness={isVest ? 0.52 : 0.88} metalness={0.02} /></mesh>
      <mesh position={[0, 0.008, 0.205]} rotation={[0.14, 0, 0]} scale={[1.02, 1.0, 1]}>
        <torusGeometry args={[0.168, 0.02, 12, 30]} /><meshStandardMaterial color={isHoodie ? color : accent} roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.018, -0.18]} rotation={[0.04, 0, 0]} scale={[1.01, 0.98, 1]}>
        <torusGeometry args={[0.16, 0.019, 12, 30]} /><meshStandardMaterial color={isVest ? color : accent} roughness={0.86} />
      </mesh>
      {!isVest && !isHoodie && (
        <>
          <mesh position={[0, 0.012, 0]} scale={[1.02, 1.01, 1]}>
            <torusGeometry args={[0.168, 0.012, 10, 32]} /><meshStandardMaterial color={accent} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.175, -0.01]} scale={[0.042, 0.016, 0.042]}>
            <sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial color={accent} roughness={0.82} />
          </mesh>
        </>
      )}
      {isVest && (
        <>
          {([-0.08, 0.05] as const).map((z, idx) => (
            <mesh key={idx} position={[0, idx === 0 ? 0.018 : 0.006, z]} scale={[1.02, 1.01, 1]}>
              <torusGeometry args={[idx === 0 ? 0.156 : 0.168, 0.016, 10, 30]} /><meshStandardMaterial color={color} roughness={0.48} />
            </mesh>
          ))}
          <mesh position={[0, 0.178, 0.01]} scale={[0.012, 0.01, 0.16]}>
            <sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color="#F5C451" metalness={0.58} roughness={0.3} />
          </mesh>
          {([-0.162, 0.162] as const).map((px) => (
            <mesh key={px} position={[px, 0.002, -0.015]} scale={[0.014, 0.036, 0.052]}>
              <sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial color={accent} roughness={0.8} />
            </mesh>
          ))}
        </>
      )}
      {isHoodie && (
        <>
          <mesh geometry={geos.hoodCollar}><meshStandardMaterial color={color} roughness={0.86} /></mesh>
          <mesh position={[0, 0.172, -0.09]} rotation={[-0.08, 0, 0]} scale={[0.072, 0.016, 0.048]}>
            <sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color={color} roughness={0.88} />
          </mesh>
          {([-0.044, 0.044] as const).map((dx) => (
            <mesh key={dx} position={[dx, 0.145, 0.196]} rotation={[0.52, 0, dx > 0 ? -0.18 : 0.18]}>
              <cylinderGeometry args={[0.006, 0.006, 0.07, 8]} /><meshStandardMaterial color={accent} roughness={0.82} />
            </mesh>
          ))}
          <mesh position={[0, 0.184, 0.01]} rotation={[Math.PI / 2, 0, Math.PI / 4]}>
            <octahedronGeometry args={[0.032, 0]} /><meshStandardMaterial color={accent} metalness={0.35} roughness={0.35} />
          </mesh>
        </>
      )}
    </group>
  );
}
