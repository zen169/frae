interface OutfitProps {
  id: string;
  color: string;
  accent: string;
}

/**
 * Cozy horizontal 3D dog outfits portaled onto `Anchor_Outfit` (falling back to `Body`)
 * so sweaters, puffer vests, and hoodies wrap snugly over the 4-legged torso and move with her.
 */
export function FreyaOutfitMesh({ id, color, accent }: OutfitProps) {
  const isVest = id === 'outfit_vest';
  const isHoodie = id === 'outfit_hoodie';

  return (
    <group name="FreyaOutfit" position={[0, 0.01, 0.03]}>
      {/* Main fitted jacket shell wrapping chest & ribcage along Z */}
      <mesh scale={[0.184, isVest ? 0.172 : 0.18, 0.245]}>
        <sphereGeometry args={[1, 28, 22]} />
        <meshStandardMaterial color={color} roughness={isVest ? 0.54 : 0.88} metalness={0.02} />
      </mesh>

      {/* Cozy front neck rim nestled cleanly behind the white chest ruff */}
      <mesh position={[0, 0.03, 0.2]} rotation={[0.42, 0, 0]} scale={[1.02, 0.96, 1]}>
        <torusGeometry args={[0.145, 0.026, 12, 28]} />
        <meshStandardMaterial color={isHoodie ? color : accent} roughness={0.86} />
      </mesh>

      {/* Ribbed waist hem tucked neatly ahead of rounded hips */}
      <mesh position={[0, 0.012, -0.175]} rotation={[0.08, 0, 0]} scale={[0.98, 0.94, 1]}>
        <torusGeometry args={[0.158, 0.024, 12, 28]} />
        <meshStandardMaterial color={isVest ? color : accent} roughness={0.86} />
      </mesh>

      {/* Cozy Sweater: cream ribbed mid-stripe + cute back knit heart badge */}
      {!isVest && !isHoodie && (
        <>
          <mesh position={[0, 0.004, 0.0]} scale={[1.015, 1.015, 1]}>
            <torusGeometry args={[0.178, 0.016, 10, 32]} />
            <meshStandardMaterial color={accent} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.186, -0.02]} scale={[0.045, 0.018, 0.045]}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshStandardMaterial color={accent} roughness={0.82} />
          </mesh>
        </>
      )}

      {/* Puffer Vest: quilted rib seams, golden back zipper & cute side pocket tabs */}
      {isVest && (
        <>
          {[-0.08, 0.08].map((z, idx) => (
            <mesh key={idx} position={[0, 0.006, z]} scale={[1.01, 1.01, 1]}>
              <torusGeometry args={[idx === 0 ? 0.166 : 0.174, 0.022, 10, 28]} />
              <meshStandardMaterial color={color} roughness={0.48} />
            </mesh>
          ))}
          <mesh position={[0, 0.176, 0.0]} rotation={[0.03, 0, 0]}>
            <boxGeometry args={[0.024, 0.02, 0.31]} />
            <meshStandardMaterial color="#F5C451" metalness={0.58} roughness={0.3} />
          </mesh>
          {[-0.168, 0.168].map((px) => (
            <mesh key={px} position={[px, -0.015, -0.02]} rotation={[0, px > 0 ? 0.18 : -0.18, 0]}>
              <boxGeometry args={[0.024, 0.068, 0.09]} />
              <meshStandardMaterial color={accent} roughness={0.78} />
            </mesh>
          ))}
        </>
      )}

      {/* Starry Hoodie: folded hood on shoulders, kangaroo back pocket, cords & golden star */}
      {isHoodie && (
        <>
          <mesh position={[0, 0.16, 0.125]} rotation={[-0.35, 0, 0]} scale={[0.145, 0.072, 0.11]}>
            <sphereGeometry args={[1, 18, 12]} />
            <meshStandardMaterial color={color} roughness={0.86} />
          </mesh>
          <mesh position={[0, 0.172, -0.1]} rotation={[-0.08, 0, 0]}>
            <boxGeometry args={[0.165, 0.034, 0.12]} />
            <meshStandardMaterial color={color} roughness={0.88} />
          </mesh>
          {[-0.055, 0.055].map((dx) => (
            <mesh key={dx} position={[dx, 0.12, 0.215]} rotation={[0.85, 0, dx > 0 ? -0.25 : 0.25]}>
              <cylinderGeometry args={[0.008, 0.008, 0.11, 8]} />
              <meshStandardMaterial color={accent} roughness={0.8} />
            </mesh>
          ))}
          <mesh position={[0, 0.19, -0.02]} rotation={[Math.PI / 2, 0, Math.PI / 4]}>
            <octahedronGeometry args={[0.036, 0]} />
            <meshStandardMaterial color={accent} metalness={0.35} roughness={0.35} />
          </mesh>
        </>
      )}
    </group>
  );
}
