import { useEffect, useMemo } from 'react';
import { createHoodCollarGeometry, createOutfitShellGeometry } from '../../utils/freyaSculptGeometry';

interface OutfitProps {
  id: string;
  color: string;
  accent: string;
}

/**
 * Tailored torso-hugging 3D dog outfits portaled onto `Anchor_Outfit` (falling back to `Body`).
 * Uses a contoured shell matched directly to Freya's ribcage & waist so sweaters, vests, and
 * the green hoodie wrap snugly with zero boxy wing silhouettes or neck clipping.
 */
export function FreyaOutfitMesh({ id, color, accent }: OutfitProps) {
  const isVest = id === 'outfit_vest';
  const isHoodie = id === 'outfit_hoodie';

  const geos = useMemo(() => ({
    shell: createOutfitShellGeometry(isVest ? 0.22 : 0.19, isVest ? 0.77 : 0.78, isVest ? 0.018 : 0.015),
    hoodCollar: createHoodCollarGeometry()
  }), [isVest]);

  useEffect(() => () => { geos.shell.dispose(); geos.hoodCollar.dispose(); }, [geos]);

  return (
    <group name="FreyaOutfit">
      {/* Main contoured jacket shell hugging chest, back & tucked waist smoothly */}
      <mesh geometry={geos.shell}>
        <meshStandardMaterial color={color} roughness={isVest ? 0.52 : 0.88} metalness={0.02} />
      </mesh>

      {/* Snug ribbed front neckline rim nestled right behind the chest ruff */}
      <mesh position={[0, 0.008, 0.205]} rotation={[0.14, 0, 0]} scale={[1.02, 1.0, 1]}>
        <torusGeometry args={[0.168, 0.02, 12, 30]} />
        <meshStandardMaterial color={isHoodie ? color : accent} roughness={0.86} />
      </mesh>

      {/* Snug ribbed waist hem sitting smoothly ahead of hips */}
      <mesh position={[0, 0.018, -0.18]} rotation={[0.04, 0, 0]} scale={[1.01, 0.98, 1]}>
        <torusGeometry args={[0.16, 0.019, 12, 30]} />
        <meshStandardMaterial color={isVest ? color : accent} roughness={0.86} />
      </mesh>

      {/* Cozy Sweater: flush cream stripe + rounded knit heart badge */}
      {!isVest && !isHoodie && (
        <>
          <mesh position={[0, 0.012, 0.0]} scale={[1.02, 1.01, 1]}>
            <torusGeometry args={[0.168, 0.012, 10, 32]} />
            <meshStandardMaterial color={accent} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.175, -0.01]} scale={[0.042, 0.016, 0.042]}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshStandardMaterial color={accent} roughness={0.82} />
          </mesh>
        </>
      )}

      {/* Puffer Vest: snug quilted rib channels, sleek back zipper & flush rounded pocket tabs */}
      {isVest && (
        <>
          {([-0.08, 0.05] as const).map((z, idx) => (
            <mesh key={idx} position={[0, idx === 0 ? 0.018 : 0.006, z]} scale={[1.02, 1.01, 1]}>
              <torusGeometry args={[idx === 0 ? 0.156 : 0.168, 0.016, 10, 30]} />
              <meshStandardMaterial color={color} roughness={0.48} />
            </mesh>
          ))}
          <mesh position={[0, 0.178, 0.01]} scale={[0.012, 0.01, 0.16]}>
            <sphereGeometry args={[1, 12, 8]} />
            <meshStandardMaterial color="#F5C451" metalness={0.58} roughness={0.3} />
          </mesh>
          {([-0.162, 0.162] as const).map((px) => (
            <mesh key={px} position={[px, 0.002, -0.015]} scale={[0.014, 0.036, 0.052]}>
              <sphereGeometry args={[1, 12, 10]} />
              <meshStandardMaterial color={accent} roughness={0.8} />
            </mesh>
          ))}
        </>
      )}

      {/* Starry Hoodie: fitted low-profile collar band (no wing bulge!), curved pocket & flush star */}
      {isHoodie && (
        <>
          <mesh geometry={geos.hoodCollar}>
            <meshStandardMaterial color={color} roughness={0.86} />
          </mesh>
          <mesh position={[0, 0.172, -0.09]} rotation={[-0.08, 0, 0]} scale={[0.072, 0.016, 0.048]}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshStandardMaterial color={color} roughness={0.88} />
          </mesh>
          {([-0.044, 0.044] as const).map((dx) => (
            <mesh key={dx} position={[dx, 0.145, 0.196]} rotation={[0.52, 0, dx > 0 ? -0.18 : 0.18]}>
              <cylinderGeometry args={[0.006, 0.006, 0.07, 8]} />
              <meshStandardMaterial color={accent} roughness={0.82} />
            </mesh>
          ))}
          <mesh position={[0, 0.184, 0.01]} rotation={[Math.PI / 2, 0, Math.PI / 4]}>
            <octahedronGeometry args={[0.032, 0]} />
            <meshStandardMaterial color={accent} metalness={0.35} roughness={0.35} />
          </mesh>
        </>
      )}
    </group>
  );
}
